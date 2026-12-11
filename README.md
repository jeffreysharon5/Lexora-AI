# LEXORA — Autonomous Multi-Agent Legal Case Intelligence & Workflow System

> **Prototype / Hackathon Notice:** LEXORA is an experimental AI case intelligence and analysis prototype. It is **not** a replacement for a certified lawyer or advocate. Final legal judgments and representations must remain exclusively with qualified human legal counsel.

---

## 🏛️ Overview

LEXORA is a local-first legal case intelligence system designed to ingest legal case descriptions and documents, analyze them autonomously via specialized multi-agent workflows, retrieve verified legal references via local RAG, verify evidence and claims, and synthesize structured, traceable case reports.

All model inference runs **100% locally via Ollama** without cloud API reliance.

---

## 🧠 Local Model Architecture & Routing

| Role | Target Model | Responsibilities | Status |
| :--- | :--- | :--- | :--- |
| **Primary Legal Model** | `hf.co/GSMS-B/Indian-Legal-Llama-3.2-3B-GGUF:latest` | Domain legal queries, statutory interpretation, IPC/BNS provisions | **Active & Verified** |
| **Fast Extraction Model** | `qwen3:1.7b` | Text extraction, entity identification, rapid classification | **Active & Verified** |
| **Strong Reasoning Model**| `qwen2.5:7b` | Complex legal reasoning, argument comparison, contradiction analysis | **Active & Verified** |
| **Deep Reasoning / Critic**| `deepseek-r1:8b` | Rigorous evidence verification, gap detection, critic reviews | **Active & Verified** |

---

## 📁 Project Structure

```
lexora/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   └── system.py            # Health check, model status, test inference endpoints
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   └── ollama_service.py    # Modular Ollama model routing & abstraction layer
│   │   ├── config.py                # Environment & directory configuration
│   │   ├── main.py                  # FastAPI application entrypoint with CORS
│   │   └── __init__.py
│   ├── data/                        # Local SQLite DB, ChromaDB vectors, uploaded docs
│   └── requirements.txt             # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── services/
│   │   │   └── api.ts               # Frontend API client
│   │   ├── App.tsx                  # Dashboard & Local Inference verification UI
│   │   ├── index.css                # Tailwind CSS styles
│   │   └── main.tsx
│   ├── tailwind.config.js
│   ├── vite.config.ts               # Vite configuration with /api backend proxy
│   └── package.json
└── README.md
```

---

## 🚀 Running the Project

### 1. Prerequisites
- [Ollama](https://ollama.ai) installed and running on `http://127.0.0.1:11434`
- Required Ollama models pulled:
  ```bash
  ollama pull hf.co/GSMS-B/Indian-Legal-Llama-3.2-3B-GGUF:latest
  ollama pull qwen3:1.7b
  ollama pull qwen2.5:7b
  ollama pull deepseek-r1:8b
  ```

### 2. Backend (FastAPI)
```bash
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
- API Docs: `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/api/system/health`

### 3. Frontend (React + Vite + Tailwind)
```bash
cd frontend
npm install
npm run dev
```
- Web Application: `http://127.0.0.1:5173`
