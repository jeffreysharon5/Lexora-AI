import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.api.system import router as system_router
from app.api.cases import router as cases_router
from app.api.knowledge import router as knowledge_router
from app.api.chat import router as chat_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("lexora")

# OpenAPI tags metadata for professional Swagger and ReDoc documentation
OPENAPI_TAGS = [
    {
        "name": "Cases",
        "description": "Create, retrieve, query, and manage legal case records, client particulars, and matter files.",
    },
    {
        "name": "Documents",
        "description": "Upload, extract, parse, and remove documentary case evidence (PDF, DOCX, TXT).",
    },
    {
        "name": "Analysis",
        "description": "Trigger autonomous multi-agent analysis workflows and monitor real-time agent execution status.",
    },
    {
        "name": "Reports",
        "description": "Access synthesized legal intelligence case reports, statutory citations, timelines, and audit checks.",
    },
    {
        "name": "Legal Chat",
        "description": "Interactive legal AI assistant powered by Indian Legal Llama 3.2 3B and statutory RAG knowledge retrieval.",
    },
    {
        "name": "Knowledge Base",
        "description": "Search and explore the Indian statutory knowledge base and vector RAG indices.",
    },
    {
        "name": "System",
        "description": "Inspect local Ollama connectivity, model routing health, and direct model inference testing.",
    },
]

app = FastAPI(
    title="LEXORA API",
    description="Local multi-agent legal case intelligence and workflow API.",
    version="1.0.0",
    openapi_tags=OPENAPI_TAGS,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# Enable CORS for frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(system_router, prefix=settings.API_V1_STR)
app.include_router(cases_router, prefix=settings.API_V1_STR)
app.include_router(knowledge_router, prefix=settings.API_V1_STR)
app.include_router(chat_router, prefix=settings.API_V1_STR)

@app.get("/", tags=["System"], summary="API Root", description="Verify API reachability and access interactive documentation links.")
async def root():
    return {
        "message": "Welcome to LEXORA Legal Case Intelligence API",
        "docs_url": "/docs",
        "redoc_url": "/redoc",
        "openapi_url": "/openapi.json",
        "health_check": f"{settings.API_V1_STR}/system/health"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
