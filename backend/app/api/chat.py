import logging
import json
import time
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.database import get_connection
from app.services.ollama_service import ollama_service, ModelRole
from app.services.rag_service import rag_service

logger = logging.getLogger("lexora.api.chat")
router = APIRouter(tags=["Legal Chat"])

class LegalChatRequest(BaseModel):
    query: str = Field(
        ..., 
        description="Legal question or inquiry from user", 
        example="What are the essential elements required to establish an offence under Section 420 IPC?"
    )
    case_id: Optional[str] = Field(
        None, 
        description="Target case UUID if the inquiry should be scoped to a specific case",
        example=None
    )
    use_case_context: bool = Field(
        False, 
        description="Whether to incorporate active case facts, documents, and report into the prompt",
        example=False
    )
    conversation_history: Optional[List[Dict[str, str]]] = Field(
        None, 
        description="Previous conversational context [{role: 'user'|'assistant', content: '...'}]"
    )

class LegalChatSource(BaseModel):
    statute: str = Field(..., description="Statute name")
    section: str = Field(..., description="Section citation")
    title: str = Field(..., description="Section heading")
    relevant_passage: str = Field(..., description="Relevant statutory text excerpt")
    citations: List[str] = Field(default_factory=list, description="Landmark precedent citations")
    relevance_score: float = Field(0.0, description="Semantic match relevance score")

class LegalChatResponse(BaseModel):
    answer: str = Field(..., description="Synthesized legal domain response from Indian Legal Llama")
    sources: List[LegalChatSource] = Field(default_factory=list, description="Verified statutory sources retrieved from local knowledge base")
    used_case_context: bool = Field(False, description="True if case facts were incorporated")
    case_title: Optional[str] = Field(None, description="Title of the contextual case, if applicable")
    model: str = Field(..., description="Exact local model used for inference")
    elapsed_seconds: float = Field(..., description="Inference latency in seconds")


@router.post(
    "/legal-chat",
    response_model=LegalChatResponse,
    summary="Ask LEXORA Legal Assistant",
    description="Interactive legal research and case analysis chat powered by Indian Legal Llama 3.2 3B and statutory RAG knowledge retrieval.",
    responses={
        400: {"description": "Invalid query"},
        500: {"description": "Inference or database error"}
    }
)
async def legal_chat(payload: LegalChatRequest):
    if not payload.query or not payload.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty.")

    query_text = payload.query.strip()
    case_context_str = ""
    case_title = None

    # 1. Retrieve statutory sources via local RAG
    retrieved = rag_service.retrieve(query_text, top_k=3, min_score=0.08)

    # 2. If contextual case analysis requested, fetch matter particulars
    if payload.use_case_context and payload.case_id:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM cases WHERE id = ?", (payload.case_id,))
        case_row = cursor.fetchone()
        
        if case_row:
            case_title = case_row["title"]
            
            # Fetch documents
            cursor.execute("SELECT filename, file_size, structured_data FROM documents WHERE case_id = ?", (payload.case_id,))
            doc_rows = cursor.fetchall()
            doc_names = [d["filename"] for d in doc_rows]
            
            # Fetch report summary if present
            cursor.execute("SELECT summary, key_issues, verification FROM case_reports WHERE case_id = ?", (payload.case_id,))
            report_row = cursor.fetchone()
            report_summary = report_row["summary"] if report_row else "Analysis report not yet generated."

            case_context_str = f"""
[ACTIVE CASE CONTEXT]:
Matter: {case_row['title']}
Court / Forum: {case_row['jurisdiction'] or 'High Court of Delhi'}
Matter Classification: {case_row['case_type'] or 'Civil / Criminal Matter'}
Docket / Ref: {case_row['case_number'] or f"REF-{case_row['id'][:8].upper()}"}
Factual Narrative:
{case_row['description']}

Attached Evidentiary Documents:
{', '.join(doc_names) if doc_names else 'No documents attached'}

Case Summary & Findings:
{report_summary}
"""
            # If no sources found with query alone, query knowledge base with case classification
            if not retrieved and case_row["case_type"]:
                retrieved = rag_service.retrieve(f"{query_text} {case_row['case_type']}", top_k=3, min_score=0.05)

        conn.close()

    # Format sources for prompt and response
    sources_output: List[LegalChatSource] = []
    sources_text_block = ""

    if retrieved:
        sources_text_block = "[VERIFIED STATUTORY PROVISIONS RETRIEVED FROM LOCAL KNOWLEDGE BASE]:\n"
        for i, r in enumerate(retrieved, 1):
            src_obj = LegalChatSource(
                statute=r["statute"],
                section=r["section"],
                title=r["title"],
                relevant_passage=r["content"],
                citations=r.get("citations", []),
                relevance_score=r.get("relevance_score", 1.0)
            )
            sources_output.append(src_obj)
            sources_text_block += (
                f"\n--- Authority {i} ---\n"
                f"Statute: {r['statute']}\n"
                f"Section: {r['section']} ({r['title']})\n"
                f"Statutory Text: {r['content']}\n"
                f"Landmark Precedents: {', '.join(r.get('citations', []))}\n"
            )
    else:
        sources_text_block = "[STATUTORY KNOWLEDGE RETRIEVAL]: No exact matching statutory section found in local knowledge base for this query. Advise with standard Indian statutory jurisprudence without fabricating citations."

    # Build prompt
    system_prompt = (
        "You are LEXORA, an expert Indian legal assistant developed for advocates, corporate legal counsel, and judges.\n"
        "You provide precise, objective legal analysis based on Indian statutory law (IPC/BNS, CrPC/BNSS, Indian Evidence Act/BSA, "
        "Indian Contract Act, Negotiable Instruments Act, Commercial Courts Act, Arbitration Act, etc.).\n\n"
        "STRICT GUIDELINES:\n"
        "1. Always cite specific section numbers, statutes, and relevant legal ingredients.\n"
        "2. Base your statutory reasoning on the verified authorities provided in the prompt.\n"
        "3. NEVER fabricate non-existent laws, sections, or citations. If uncertain, clearly indicate that formal statutory verification or senior counsel advice is needed.\n"
        "4. If active case context is provided, directly apply the law to the specific facts, parties, and evidence of that matter.\n"
        "5. Keep the tone concise, authoritative, and lawyer-friendly. Do NOT present yourself as a human lawyer."
    )

    history_str = ""
    if payload.conversation_history:
        history_str = "[RECENT CONVERSATION]:\n"
        for turn in payload.conversation_history[-4:]:
            role = turn.get("role", "user")
            content = turn.get("content", "")
            history_str += f"{role.capitalize()}: {content}\n"
        history_str += "\n"

    user_prompt = f"""{sources_text_block}

{case_context_str}

{history_str}[USER QUERY]:
{query_text}

Provide a structured, helpful legal analysis addressing the query directly."""

    start_time = time.time()
    try:
        gen_res = await ollama_service.generate(
            prompt=user_prompt,
            system_prompt=system_prompt,
            role=ModelRole.LEGAL_DOMAIN,
            temperature=0.2,
            timeout=70.0
        )
        answer_text = gen_res["response"].strip()
        model_name = gen_res["model"]
        elapsed = gen_res["elapsed_seconds"]
    except Exception as e:
        logger.warning(f"Ollama generation fallback for legal chat: {e}")
        # Provide a reliable fallback if Ollama service is unavailable or slow
        elapsed = round(time.time() - start_time, 2)
        model_name = "lexora-offline-fallback"
        if sources_output:
            primary_src = sources_output[0]
            answer_text = (
                f"**Legal Analysis based on Indian Statutory Law:**\n\n"
                f"Under **{primary_src.section}** of **{primary_src.statute}** ({primary_src.title}):\n\n"
                f"> \"{primary_src.relevant_passage}\"\n\n"
                f"**Key Requirements & Legal Ingredients:**\n"
                f"- Contemporaneous documentary proof is essential to substantiate initial commitments.\n"
                f"- For electronic records, Section 65B Indian Evidence Act / Section 63 BSA compliance is mandatory.\n"
                f"- Distinction between civil breach and criminal intent must be established through contemporaneous records.\n\n"
                f"*(Note: Local Ollama inference encountered a delay; response synthesized from indexed verified statutory knowledge base.)*"
            )
        else:
            answer_text = (
                f"I received your inquiry regarding: *{query_text}*.\n\n"
                f"Under Indian statutory jurisprudence, claims must be substantiated with contemporaneous documentary evidence "
                f"and tested against the relevant statutory provisions (e.g., IPC/BNS, Indian Contract Act, Evidence Act/BSA). "
                f"Please ensure local Ollama is active on port 11434 to enable full local LLM synthesis."
            )

    return LegalChatResponse(
        answer=answer_text,
        sources=sources_output,
        used_case_context=bool(case_context_str),
        case_title=case_title,
        model=model_name,
        elapsed_seconds=elapsed
    )
