import os
import uuid
import json
import asyncio
import logging
from datetime import datetime
from typing import List, Optional, Dict, Any
from pathlib import Path
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, BackgroundTasks
from pydantic import BaseModel, Field

from app.core.database import get_connection
from app.config import settings
from app.agents.orchestrator import orchestrator
from app.services.document_service import document_service

logger = logging.getLogger("lexora.api.cases")
router = APIRouter()

# ==============================================================================
# PYDANTIC REQUEST & RESPONSE SCHEMAS
# ==============================================================================

class ErrorResponse(BaseModel):
    detail: str = Field(..., description="Human-readable error explanation")
    model_config = {
        "json_schema_extra": {
            "example": {"detail": "Resource with the specified ID was not found."}
        }
    }

class CaseCreateRequest(BaseModel):
    title: str = Field(
        ..., 
        description="Matter caption or parties in dispute",
        example="Apex Capital Ventures vs. Singhania Logistics & Ors."
    )
    description: str = Field(
        ..., 
        description="Factual narrative, transaction history, and allegations",
        example="Allegations of criminal breach of trust regarding advance payments of Rs. 45 Lakhs under a supply agreement."
    )
    jurisdiction: Optional[str] = Field(
        "High Court of Delhi", 
        description="Designated judicial forum or court jurisdiction",
        example="High Court of Delhi"
    )
    case_type: Optional[str] = Field(
        "Criminal Breach of Trust & Cheating", 
        description="Statutory matter classification or cause of action",
        example="Criminal Breach of Trust & Cheating"
    )
    case_number: Optional[str] = Field(
        None, 
        description="Formal court docket or police FIR number",
        example="CRL.M.C. 142/2024"
    )

class CaseItem(BaseModel):
    id: str = Field(..., description="Unique case UUID")
    title: str = Field(..., description="Matter caption or case title")
    description: str = Field(..., description="Factual narrative of the matter")
    jurisdiction: Optional[str] = Field(None, description="Court jurisdiction")
    case_type: Optional[str] = Field(None, description="Matter classification")
    case_number: Optional[str] = Field(None, description="Docket or FIR reference")
    status: str = Field(..., description="Lifecycle status: draft, analyzing, completed, or failed")
    created_at: str = Field(..., description="ISO 8601 creation timestamp")
    updated_at: Optional[str] = Field(None, description="ISO 8601 update timestamp")
    document_count: int = Field(0, description="Count of uploaded evidentiary files")
    has_report: bool = Field(False, description="True if final report has been synthesized")

class CaseStatsResponse(BaseModel):
    total_cases: int = Field(..., description="Total legal matters recorded in the registry", example=5)
    active_cases: int = Field(..., description="Cases currently undergoing multi-agent analysis", example=1)
    total_documents: int = Field(..., description="Total evidentiary documents ingested", example=14)
    analyzed_cases: int = Field(..., description="Completed cases with synthesized intelligence reports", example=4)

class DocumentItem(BaseModel):
    id: str = Field(..., description="Unique document UUID")
    filename: str = Field(..., description="Original filename of the evidentiary document")
    file_size: int = Field(..., description="File size in bytes")
    file_type: str = Field(..., description="File format extension (.pdf, .docx, .txt)")
    uploaded_at: str = Field(..., description="ISO 8601 upload timestamp")
    entities: Optional[Dict[str, Any]] = Field(None, description="Extracted legal entities, dates, clauses, and monetary amounts")

class AgentTaskItem(BaseModel):
    id: str = Field(..., description="Unique agent task UUID")
    agent_name: str = Field(..., description="Specialized agent identifier (e.g. document_agent, argument_agent)")
    status: str = Field(..., description="Task execution status: pending, running, completed, or failed")
    output_data: Optional[Any] = Field(None, description="Structured agent output payload")
    logs: Optional[str] = Field(None, description="Execution logging traces")
    started_at: Optional[str] = Field(None, description="ISO 8601 task start timestamp")
    completed_at: Optional[str] = Field(None, description="ISO 8601 task completion timestamp")

class CaseDetailResponse(BaseModel):
    case: CaseItem = Field(..., description="Core case registry particulars")
    documents: List[DocumentItem] = Field(..., description="Associated evidentiary documents")
    tasks: List[AgentTaskItem] = Field(..., description="Multi-agent workflow execution logs")
    has_report: bool = Field(..., description="Indicates if synthesized report exists")

class DocumentUploadResponse(BaseModel):
    id: str = Field(..., description="Document UUID")
    filename: str = Field(..., description="Original uploaded filename")
    file_size: int = Field(..., description="File size in bytes")
    file_type: str = Field(..., description="File extension")
    status: str = Field(..., description="Upload and ingestion status", example="uploaded")
    char_count: int = Field(..., description="Extracted raw text characters count", example=14200)

class CaseDeleteResponse(BaseModel):
    status: str = Field(..., description="Operation result", example="deleted")
    case_id: str = Field(..., description="UUID of the deleted case")

class DocumentDeleteResponse(BaseModel):
    status: str = Field(..., description="Operation result", example="deleted")
    doc_id: str = Field(..., description="UUID of the removed document")

class AnalysisTriggerResponse(BaseModel):
    status: str = Field(..., description="Workflow status", example="analysis_started")
    case_id: str = Field(..., description="Target case UUID")
    message: str = Field(..., description="Explanation of orchestrator workflow dispatch")

class CaseStatusResponse(BaseModel):
    case_status: str = Field(..., description="Overall case status: draft, analyzing, completed, or failed")
    agents: Dict[str, Any] = Field(..., description="Live status, outputs, and timestamps for each specialized agent")
    has_report: bool = Field(..., description="True if synthesized report is available")

class LegalSourceItem(BaseModel):
    statute: str = Field(..., description="Statute name", example="Bharatiya Nyaya Sanhita, 2023 / IPC")
    section: str = Field(..., description="Section citation", example="Section 405 IPC (Criminal Breach of Trust)")
    title: str = Field(..., description="Section title or provision heading", example="Criminal breach of trust")
    relevant_passage: str = Field(..., description="Key statutory text retrieved from local knowledge base")
    citations: List[str] = Field(default_factory=list, description="Landmark precedents and citations")
    verified: bool = Field(..., description="True if statutory provision is verified in RAG corpus")
    relevance_score: float = Field(..., description="Semantic RAG relevance score", example=0.89)

class TimelineEventItem(BaseModel):
    date: str = Field(..., description="Date of allegation or transaction", example="2024-01-12")
    event: str = Field(..., description="Factual occurrence description")
    source_document: str = Field(..., description="Source document or statement")

class StructuredArgumentItem(BaseModel):
    claim_title: str = Field(..., description="Concise lawyer-friendly argument title")
    what_happened: Optional[str] = Field(None, description="Plain-language factual summary")
    fact: str = Field(..., description="Primary factual allegation")
    legal_source: str = Field(..., description="Applicable statutory provision")
    statute: Optional[str] = Field(None, description="Statute name")
    citations: Optional[List[str]] = Field(default_factory=list, description="Precedent citations")
    why_relevant: Optional[str] = Field(None, description="Explanation of statutory relevance")
    reasoning: str = Field(..., description="Deductive legal reasoning")
    potential_argument: str = Field(..., description="Formulated legal argument contention")
    perspective: str = Field(..., description="Analytical perspective: Claimant, Respondent, Prosecution, or Defense")
    supporting_evidence: Optional[List[Dict[str, str]]] = Field(default_factory=list, description="Linked supporting evidence items")
    contradicting_evidence: Optional[List[Dict[str, str]]] = Field(default_factory=list, description="Linked contradicting evidence items")
    verification_status: Optional[str] = Field(None, description="Verification state: Verified, Partially Supported, Needs Review")
    counterargument: Optional[Dict[str, Any]] = Field(None, description="Structured counterargument analysis")
    uncertainty_level: str = Field(..., description="Assessed uncertainty level: Low, Medium, High")
    uncertainty_note: Optional[str] = Field(None, description="Specific evidentiary caution")

class VerifierAuditItem(BaseModel):
    verification_state: str = Field(..., description="Overall verification outcome: Verified, Partially Supported, Needs Review")
    audit_checks: List[Dict[str, str]] = Field(default_factory=list, description="Itemized audit checks and findings")
    uncertainties: List[str] = Field(default_factory=list, description="Evidentiary and statutory uncertainties")

class CaseReportResponse(BaseModel):
    report_id: str = Field(..., description="Report UUID")
    case_id: str = Field(..., description="Case UUID")
    case_meta: Dict[str, Any] = Field(..., description="Case docket and classification metadata")
    summary: str = Field(..., description="Executive case summary synthesized by report agent")
    key_issues: List[str] = Field(..., description="Framed legal issues for judicial determination")
    legal_sources: List[LegalSourceItem] = Field(..., description="Verified statutory provisions retrieved via RAG")
    timeline: List[TimelineEventItem] = Field(..., description="Chronological evidence events")
    evidence_gaps: List[Any] = Field(..., description="Missing documents or structured evidence gap items")
    arguments: List[StructuredArgumentItem] = Field(..., description="Structured legal arguments and counterarguments")
    verification: VerifierAuditItem = Field(..., description="Formal verification audit results")
    uncertainties: List[str] = Field(..., description="Key uncertainties and evidentiary cautions")
    created_at: str = Field(..., description="ISO 8601 report creation timestamp")


# ==============================================================================
# ROUTE HANDLERS
# ==============================================================================

# --- CASES GROUP ---

@router.get(
    "/cases",
    response_model=List[CaseItem],
    tags=["Cases"],
    summary="List Legal Cases",
    description="Retrieve all recorded legal matters from the local database, ordered by latest creation date.",
    responses={500: {"model": ErrorResponse, "description": "Internal database error"}}
)
async def list_cases():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT c.*, 
           COUNT(DISTINCT d.id) as document_count,
           CASE WHEN r.id IS NOT NULL THEN 1 ELSE 0 END as has_report
    FROM cases c
    LEFT JOIN documents d ON c.id = d.case_id
    LEFT JOIN case_reports r ON c.id = r.case_id
    GROUP BY c.id
    ORDER BY c.created_at DESC
    """)
    rows = cursor.fetchall()
    conn.close()

    result = []
    for r in rows:
        result.append(CaseItem(
            id=r["id"],
            title=r["title"],
            description=r["description"],
            jurisdiction=r["jurisdiction"],
            case_type=r["case_type"],
            case_number=r["case_number"],
            status=r["status"],
            created_at=r["created_at"] or "",
            updated_at=r["updated_at"],
            document_count=r["document_count"],
            has_report=bool(r["has_report"])
        ))
    return result


@router.get(
    "/cases/stats",
    response_model=CaseStatsResponse,
    tags=["Cases"],
    summary="Get Case Statistics",
    description="Retrieve verified counts for total cases, active analyses, ingested documents, and completed reports for the dashboard.",
    responses={500: {"model": ErrorResponse, "description": "Database query error"}}
)
async def get_dashboard_stats():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM cases")
    total_cases = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM cases WHERE status = 'analyzing'")
    active_cases = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM documents")
    total_documents = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM cases WHERE status = 'completed'")
    analyzed_cases = cursor.fetchone()[0]
    
    conn.close()
    return CaseStatsResponse(
        total_cases=total_cases,
        active_cases=active_cases,
        total_documents=total_documents,
        analyzed_cases=analyzed_cases
    )


@router.post(
    "/cases",
    response_model=CaseItem,
    status_code=201,
    tags=["Cases"],
    summary="Create Legal Case",
    description="Record a new legal matter particulars into the registry in 'draft' status.",
    responses={
        400: {"model": ErrorResponse, "description": "Invalid case input"},
        500: {"model": ErrorResponse, "description": "Database insertion failure"}
    }
)
async def create_case(payload: CaseCreateRequest):
    if not payload.title.strip() or not payload.description.strip():
        raise HTTPException(status_code=400, detail="Title and description cannot be empty.")

    case_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()
    
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO cases (id, title, description, jurisdiction, case_type, case_number, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?)
    """, (case_id, payload.title.strip(), payload.description.strip(), payload.jurisdiction, payload.case_type, payload.case_number, now, now))
    conn.commit()
    conn.close()

    return CaseItem(
        id=case_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        jurisdiction=payload.jurisdiction,
        case_type=payload.case_type,
        case_number=payload.case_number,
        status="draft",
        created_at=now,
        updated_at=now,
        document_count=0,
        has_report=False
    )


@router.get(
    "/cases/{case_id}",
    response_model=CaseDetailResponse,
    tags=["Cases"],
    summary="Get Case Details",
    description="Retrieve comprehensive case particulars including attached documents, agent execution tasks, and report availability.",
    responses={
        404: {"model": ErrorResponse, "description": "Case not found"},
        500: {"model": ErrorResponse, "description": "Database query failure"}
    }
)
async def get_case(case_id: str):
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM cases WHERE id = ?", (case_id,))
    case_row = cursor.fetchone()
    if not case_row:
        conn.close()
        raise HTTPException(status_code=404, detail="Case not found")

    cursor.execute("SELECT id, filename, file_size, file_type, uploaded_at, structured_data FROM documents WHERE case_id = ?", (case_id,))
    doc_rows = cursor.fetchall()
    documents = []
    for d in doc_rows:
        st_data = {}
        if d["structured_data"]:
            try:
                st_data = json.loads(d["structured_data"])
            except Exception:
                pass
        documents.append(DocumentItem(
            id=d["id"],
            filename=d["filename"],
            file_size=d["file_size"],
            file_type=d["file_type"],
            uploaded_at=d["uploaded_at"],
            entities=st_data
        ))

    cursor.execute("SELECT * FROM agent_tasks WHERE case_id = ? ORDER BY started_at ASC", (case_id,))
    task_rows = cursor.fetchall()
    tasks = []
    for t in task_rows:
        out = None
        if t["output_data"]:
            try:
                out = json.loads(t["output_data"])
            except Exception:
                pass
        tasks.append(AgentTaskItem(
            id=t["id"],
            agent_name=t["agent_name"],
            status=t["status"],
            output_data=out,
            logs=t["logs"],
            started_at=t["started_at"],
            completed_at=t["completed_at"]
        ))

    cursor.execute("SELECT id FROM case_reports WHERE case_id = ?", (case_id,))
    report_row = cursor.fetchone()
    has_report = report_row is not None

    conn.close()
    return CaseDetailResponse(
        case=CaseItem(
            id=case_row["id"],
            title=case_row["title"],
            description=case_row["description"],
            jurisdiction=case_row["jurisdiction"],
            case_type=case_row["case_type"],
            case_number=case_row["case_number"],
            status=case_row["status"],
            created_at=case_row["created_at"] or "",
            updated_at=case_row["updated_at"],
            document_count=len(documents),
            has_report=has_report
        ),
        documents=documents,
        tasks=tasks,
        has_report=has_report
    )


@router.delete(
    "/cases/{case_id}",
    response_model=CaseDeleteResponse,
    tags=["Cases"],
    summary="Delete Legal Case",
    description="Remove a legal case record, all attached documents, and synthesized reports from the system.",
    responses={
        404: {"model": ErrorResponse, "description": "Case not found"},
        500: {"model": ErrorResponse, "description": "Deletion failure"}
    }
)
async def delete_case(case_id: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM cases WHERE id = ?", (case_id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Case not found")

    cursor.execute("DELETE FROM cases WHERE id = ?", (case_id,))
    cursor.execute("DELETE FROM documents WHERE id = ?", (case_id,))
    cursor.execute("DELETE FROM agent_tasks WHERE case_id = ?", (case_id,))
    cursor.execute("DELETE FROM case_reports WHERE case_id = ?", (case_id,))
    conn.commit()
    conn.close()
    return CaseDeleteResponse(status="deleted", case_id=case_id)


# --- DOCUMENTS GROUP ---

@router.post(
    "/cases/{case_id}/documents",
    response_model=DocumentUploadResponse,
    status_code=201,
    tags=["Documents"],
    summary="Upload Case Document",
    description="Upload an evidentiary file (PDF, TXT, DOCX), extract full text, and store in the case evidence repository.",
    responses={
        404: {"model": ErrorResponse, "description": "Case not found"},
        400: {"model": ErrorResponse, "description": "Invalid file upload"},
        500: {"model": ErrorResponse, "description": "File extraction or storage failure"}
    }
)
async def upload_document(case_id: str, file: UploadFile = File(...)):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM cases WHERE id = ?", (case_id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Case not found")

    doc_id = str(uuid.uuid4())
    safe_filename = f"{doc_id}_{file.filename}"
    file_dest = settings.UPLOADS_DIR / safe_filename

    contents = await file.read()
    with open(file_dest, "wb") as f:
        f.write(contents)

    file_size = len(contents)
    file_type = Path(file.filename).suffix.lower()

    extracted_text = ""
    try:
        ext_result = document_service.extract_text(file_dest, file_type)
        extracted_text = ext_result.get("full_text", "")
    except Exception as e:
        logger.warning(f"Could not immediately extract text from {file.filename}: {e}")

    now = datetime.utcnow().isoformat()
    cursor.execute("""
    INSERT INTO documents (id, case_id, filename, file_path, file_size, file_type, extracted_text, structured_data, uploaded_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)
    """, (doc_id, case_id, file.filename, str(file_dest), file_size, file_type, extracted_text, now))
    
    conn.commit()
    conn.close()

    return DocumentUploadResponse(
        id=doc_id,
        filename=file.filename,
        file_size=file_size,
        file_type=file_type,
        status="uploaded",
        char_count=len(extracted_text)
    )


@router.delete(
    "/cases/{case_id}/documents/{doc_id}",
    response_model=DocumentDeleteResponse,
    tags=["Documents"],
    summary="Delete Case Document",
    description="Remove an uploaded evidentiary file and its extracted text from a case matter.",
    responses={
        404: {"model": ErrorResponse, "description": "Document not found"},
        500: {"model": ErrorResponse, "description": "File deletion error"}
    }
)
async def delete_document(case_id: str, doc_id: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT file_path FROM documents WHERE id = ? AND case_id = ?", (doc_id, case_id))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Document not found")

    if row["file_path"] and os.path.exists(row["file_path"]):
        try:
            os.remove(row["file_path"])
        except Exception:
            pass

    cursor.execute("DELETE FROM documents WHERE id = ? AND case_id = ?", (doc_id, case_id))
    conn.commit()
    conn.close()
    return DocumentDeleteResponse(status="deleted", doc_id=doc_id)


# --- ANALYSIS GROUP ---

@router.post(
    "/cases/{case_id}/analyze",
    response_model=AnalysisTriggerResponse,
    tags=["Analysis"],
    summary="Trigger Multi-Agent Analysis",
    description="Initiate the autonomous multi-agent legal intelligence pipeline (Document, Evidence, Research, Argument, Verifier, and Report agents) as a background task.",
    responses={
        404: {"model": ErrorResponse, "description": "Case not found"},
        500: {"model": ErrorResponse, "description": "Orchestrator scheduling failure"}
    }
)
async def trigger_analysis(case_id: str, background_tasks: BackgroundTasks):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM cases WHERE id = ?", (case_id,))
    case_row = cursor.fetchone()
    conn.close()
    
    if not case_row:
        raise HTTPException(status_code=404, detail="Case not found")

    # Schedule background task to run agent workflow
    background_tasks.add_task(orchestrator.run_workflow, case_id)

    return AnalysisTriggerResponse(
        status="analysis_started",
        case_id=case_id,
        message="Orchestrator workflow triggered across all specialized agents"
    )


@router.get(
    "/cases/{case_id}/status",
    response_model=CaseStatusResponse,
    tags=["Analysis"],
    summary="Get Live Agent Workflow Status",
    description="Poll real-time execution states, logs, and outputs for all specialized agents in the case pipeline.",
    responses={
        404: {"model": ErrorResponse, "description": "Case not found"},
        500: {"model": ErrorResponse, "description": "Database query error"}
    }
)
async def get_case_status(case_id: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT status FROM cases WHERE id = ?", (case_id,))
    case_row = cursor.fetchone()
    if not case_row:
        conn.close()
        raise HTTPException(status_code=404, detail="Case not found")

    cursor.execute("SELECT agent_name, status, output_data, logs, started_at, completed_at FROM agent_tasks WHERE case_id = ?", (case_id,))
    task_rows = cursor.fetchall()
    
    cursor.execute("SELECT id FROM case_reports WHERE case_id = ?", (case_id,))
    has_report = cursor.fetchone() is not None
    conn.close()

    tasks_dict = {}
    for t in task_rows:
        out = None
        if t["output_data"]:
            try:
                out = json.loads(t["output_data"])
            except Exception:
                pass
        tasks_dict[t["agent_name"]] = {
            "status": t["status"],
            "output": out,
            "logs": t["logs"],
            "started_at": t["started_at"],
            "completed_at": t["completed_at"]
        }

    return CaseStatusResponse(
        case_status=case_row["status"],
        agents=tasks_dict,
        has_report=has_report
    )


# --- REPORTS GROUP ---

@router.get(
    "/cases/{case_id}/report",
    response_model=CaseReportResponse,
    tags=["Reports"],
    summary="Get Synthesized Case Intelligence Report",
    description="Retrieve the synthesized legal intelligence report, including statutory citations, chronological timeline, evidence mapping, structured arguments, and verifier audit.",
    responses={
        404: {"model": ErrorResponse, "description": "Report not generated yet for this case"},
        500: {"model": ErrorResponse, "description": "Database query error"}
    }
)
async def get_case_report(case_id: str):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM case_reports WHERE case_id = ?", (case_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Report not generated yet for this case")

    cursor.execute("SELECT title, description, jurisdiction, case_type, case_number FROM cases WHERE id = ?", (case_id,))
    case_row = cursor.fetchone()
    conn.close()

    return CaseReportResponse(
        report_id=row["id"],
        case_id=case_id,
        case_meta=dict(case_row) if case_row else {},
        summary=row["summary"],
        key_issues=json.loads(row["key_issues"] or "[]"),
        legal_sources=json.loads(row["legal_sources"] or "[]"),
        timeline=json.loads(row["timeline"] or "[]"),
        evidence_gaps=json.loads(row["evidence_gaps"] or "[]"),
        arguments=json.loads(row["arguments"] or "[]"),
        verification=json.loads(row["verification"] or "{}"),
        uncertainties=json.loads(row["uncertainties"] or "[]"),
        created_at=row["created_at"]
    )
