from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from app.services.ollama_service import ollama_service, ModelRole

router = APIRouter(prefix="/system", tags=["System"])

class ErrorResponse(BaseModel):
    detail: str = Field(..., description="Error message explanation")

class InferenceTestRequest(BaseModel):
    prompt: str = Field(
        "Summarize the essential ingredients of Section 420 IPC (Cheating) in 2 concise points.",
        description="Prompt to send to the local model",
        example="Summarize the essential ingredients of Section 420 IPC (Cheating) in 2 concise points."
    )
    role: str = Field(
        "legal_domain",
        description="Model role: legal_domain, extraction_fast, reasoning_strong, or deep_reasoning",
        example="legal_domain"
    )
    temperature: float = Field(
        0.2,
        ge=0.0,
        le=1.0,
        description="Sampling temperature for local inference",
        example=0.2
    )

class InferenceTestResponse(BaseModel):
    status: str = Field(..., description="Inference outcome status", example="success")
    prompt: str = Field(..., description="Original prompt executed")
    model: str = Field(..., description="Exact local Ollama model utilized", example="hf.co/GSMS-B/Indian-Legal-Llama-3.2-3B-GGUF:latest")
    role: str = Field(..., description="Model role used", example="legal_domain")
    response: str = Field(..., description="Generated completion text from local model")
    elapsed_seconds: float = Field(..., description="Inference latency in seconds", example=4.32)

class SystemHealthResponse(BaseModel):
    status: str = Field(..., description="Overall service status (ok)", example="ok")
    service: str = Field(..., description="API identifier", example="LEXORA Backend API")
    ollama: Dict[str, Any] = Field(..., description="Ollama connectivity and configured model readiness")

@router.get(
    "/health",
    response_model=SystemHealthResponse,
    summary="System Health & Ollama Status",
    description="Check backend operational status and verify connectivity to the local Ollama inference service and required models.",
    responses={500: {"model": ErrorResponse, "description": "System check failure"}}
)
async def health_check():
    ollama_health = await ollama_service.check_health()
    return SystemHealthResponse(
        status="ok",
        service="LEXORA Backend API",
        ollama=ollama_health
    )

@router.get(
    "/models",
    summary="List Active Model Routing & Status",
    description="Retrieve configured model roles, active model names, and their availability status in local Ollama.",
    responses={500: {"model": ErrorResponse, "description": "Ollama query failure"}}
)
async def list_models():
    return await ollama_service.check_health()

@router.post(
    "/test-inference",
    response_model=InferenceTestResponse,
    summary="Test Local Model Inference",
    description="Execute a test prompt directly against the local Ollama runtime through LEXORA's model abstraction router.",
    responses={
        400: {"model": ErrorResponse, "description": "Invalid inference request"},
        500: {"model": ErrorResponse, "description": "Inference engine error"}
    }
)
async def test_inference(payload: InferenceTestRequest):
    try:
        result = await ollama_service.generate(
            prompt=payload.prompt,
            role=payload.role,
            temperature=payload.temperature
        )
        return InferenceTestResponse(
            status="success",
            prompt=payload.prompt,
            model=result["model"],
            role=result["role"],
            response=result["response"],
            elapsed_seconds=result["elapsed_seconds"]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Local inference error: {str(e)}")
