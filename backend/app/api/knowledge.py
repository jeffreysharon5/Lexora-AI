from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from app.services.rag_service import rag_service

router = APIRouter(prefix="/knowledge", tags=["Knowledge Base"])

class ErrorResponse(BaseModel):
    detail: str = Field(..., description="Error message explanation")

class KnowledgeProvisionItem(BaseModel):
    id: str = Field(..., description="Provision unique identifier", example="ipc_405")
    statute: str = Field(..., description="Statute name", example="Bharatiya Nyaya Sanhita, 2023 / IPC")
    section: str = Field(..., description="Section citation", example="Section 405 IPC (Criminal Breach of Trust)")
    title: str = Field(..., description="Provision title", example="Criminal breach of trust")
    content: str = Field(..., description="Full text or official summary of the legal provision")
    citations: List[str] = Field(default_factory=list, description="Landmark citations and precedent cases")
    keywords: List[str] = Field(default_factory=list, description="Associated legal search keywords")

class QueryRequest(BaseModel):
    query: str = Field(..., description="Legal query or factual phrase to search against the statutory corpus", example="dishonest misappropriation of property entrusted")
    top_k: int = Field(5, ge=1, le=20, description="Maximum number of relevant statutory provisions to retrieve", example=3)

class KnowledgeSearchResponse(BaseModel):
    query: str = Field(..., description="Searched legal query")
    count: int = Field(..., description="Total provisions retrieved")
    results: List[Dict[str, Any]] = Field(..., description="Retrieved statutory provisions sorted by semantic similarity")

@router.get(
    "/provisions",
    response_model=List[KnowledgeProvisionItem],
    summary="List Indexed Statutory Provisions",
    description="Retrieve all indexed statutory provisions currently stored in LEXORA's local legal knowledge base.",
    responses={500: {"model": ErrorResponse, "description": "Internal error retrieving knowledge base"}}
)
async def list_provisions():
    return rag_service.get_all_provisions()

@router.post(
    "/search",
    response_model=KnowledgeSearchResponse,
    summary="Search Legal Knowledge Base",
    description="Perform local semantic and keyword retrieval against indexed Indian criminal, civil, and commercial statutory authorities.",
    responses={
        400: {"model": ErrorResponse, "description": "Invalid search query"},
        500: {"model": ErrorResponse, "description": "Retrieval error"}
    }
)
async def search_knowledge_base(payload: QueryRequest):
    if not payload.query.strip():
        raise HTTPException(status_code=400, detail="Search query cannot be empty.")

    results = rag_service.retrieve(payload.query, top_k=payload.top_k)
    return KnowledgeSearchResponse(
        query=payload.query,
        count=len(results),
        results=results
    )
