import os
import sys
import time
import json
import socket
import urllib.request
import urllib.error
import subprocess
import webbrowser
import atexit

# Base Configuration
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
FRONTEND_DIR = os.path.join(ROOT_DIR, "frontend")

HOST = "127.0.0.1"
BACKEND_PORT = 8000
FRONTEND_PORT = 5173

BACKEND_URL = f"http://{HOST}:{BACKEND_PORT}"
FRONTEND_URL = f"http://{HOST}:{FRONTEND_PORT}"
OLLAMA_URL = "http://127.0.0.1:11434"

REQUIRED_MODELS = [
    "hf.co/GSMS-B/Indian-Legal-Llama-3.2-3B-GGUF",
    "qwen3:1.7b",
    "qwen2.5:7b",
    "deepseek-r1:8b"
]

processes = []

def cleanup():
    """Cleanly terminates all spawned child process trees."""
    print("\n[LEXORA] Shutting down application services...")
    for p in processes:
        if p and p.poll() is None:
            try:
                if sys.platform == 'win32':
                    subprocess.call(
                        ['taskkill', '/F', '/T', '/PID', str(p.pid)],
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL
                    )
                else:
                    p.terminate()
            except Exception:
                pass
    print("[LEXORA] Shutdown completed.")

atexit.register(cleanup)

def check_environment():
    """Verify Python version and required backend packages."""
    print("[LEXORA] Verifying runtime environment & dependencies...")
    if sys.version_info < (3, 10):
        print(f"  [ERROR] Python 3.10+ required. Current version: {sys.version}")
        return False
    print(f"  [OK] Python {sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro} detected")

    required_modules = [
        ("fastapi", "FastAPI"),
        ("uvicorn", "Uvicorn"),
        ("httpx", "HTTPX"),
        ("pydantic", "Pydantic"),
        ("chromadb", "ChromaDB"),
    ]
    missing = []
    for mod_name, label in required_modules:
        try:
            __import__(mod_name)
        except ImportError:
            missing.append(label)

    if missing:
        print(f"  [ERROR] Missing required Python packages: {', '.join(missing)}")
        print("  Please install with: pip install -r backend/requirements.txt")
        return False
    print("  [OK] Backend Python packages verified")
    return True

def check_ollama():
    """Verify Ollama service reachability and presence of configured models."""
    print("[LEXORA] Verifying Ollama connectivity & legal models...")
    try:
        req = urllib.request.Request(f"{OLLAMA_URL}/api/tags", headers={"User-Agent": "LEXORA-Launcher"})
        with urllib.request.urlopen(req, timeout=5) as response:
            if response.status == 200:
                data = json.loads(response.read().decode())
                models = [m.get('name', '') for m in data.get('models', [])]
                
                missing_models = []
                for req_model in REQUIRED_MODELS:
                    if not any(req_model in m for m in models):
                        missing_models.append(req_model)
                
                if missing_models:
                    print(f"  [WARN] Ollama active, but missing models: {', '.join(missing_models)}")
                    print("         You can pull missing models using: ollama pull <model_name>")
                    print("         LEXORA will start, but model-dependent features may degrade.")
                else:
                    print(f"  [OK] Ollama is active with all {len(REQUIRED_MODELS)} required models ready")
                return True
    except urllib.error.URLError:
        print(f"  [WARN] Ollama service not reachable at {OLLAMA_URL}")
        print("         Ensure Ollama is installed and running (`ollama serve`).")
        print("         LEXORA frontend and backend will start, but local inference will be paused.")
        return True
    except Exception as e:
        print(f"  [WARN] Could not check Ollama models: {e}")
        return True

def start_backend():
    """Launch the FastAPI uvicorn server bound to 127.0.0.1:8000."""
    print(f"[LEXORA] Starting FastAPI Backend on {HOST}:{BACKEND_PORT}...")
    cmd = [sys.executable, "-m", "uvicorn", "app.main:app", "--host", HOST, "--port", str(BACKEND_PORT)]
    env = os.environ.copy()

    if sys.platform == 'win32':
        proc = subprocess.Popen(
            cmd,
            cwd=BACKEND_DIR,
            env=env,
            creationflags=subprocess.CREATE_NEW_PROCESS_GROUP
        )
    else:
        proc = subprocess.Popen(
            cmd,
            cwd=BACKEND_DIR,
            env=env,
            preexec_fn=os.setsid
        )
    processes.append(proc)
    return proc

def start_frontend():
    """Launch the Vite development server explicitly bound to 127.0.0.1:5173."""
    print(f"[LEXORA] Starting Vite Frontend on {HOST}:{FRONTEND_PORT}...")
    npm_cmd = "npm.cmd" if sys.platform == "win32" else "npm"
    cmd = [npm_cmd, "run", "dev", "--", "--host", HOST, "--port", str(FRONTEND_PORT)]
    env = os.environ.copy()

    if sys.platform == 'win32':
        proc = subprocess.Popen(
            cmd,
            cwd=FRONTEND_DIR,
            env=env,
            shell=True
        )
    else:
        proc = subprocess.Popen(
            cmd,
            cwd=FRONTEND_DIR,
            env=env,
            preexec_fn=os.setsid
        )
    processes.append(proc)
    return proc

def wait_for_service(host: str, port: int, path: str, name: str, proc: subprocess.Popen, timeout: float = 60.0) -> bool:
    """Robust TCP socket + HTTP readiness check with early crash detection."""
    url = f"http://{host}:{port}{path}"
    print(f"[LEXORA] Waiting for {name} ({url})...")
    start = time.time()
    
    while time.time() - start < timeout:
        # Check if subprocess exited early
        if proc and proc.poll() is not None:
            print(f"\n[ERROR] {name} process exited prematurely with code {proc.returncode}.")
            return False

        # 1. Fast socket connectivity check
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(0.5)
        result = sock.connect_ex((host, port))
        sock.close()
        
        if result == 0:
            # 2. HTTP readiness probe
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "LEXORA-Launcher"})
                with urllib.request.urlopen(req, timeout=1.5) as resp:
                    if resp.status in (200, 204, 301, 302, 304, 404):
                        print(f"  [READY] {name} is listening on http://{host}:{port}")
                        return True
            except urllib.error.HTTPError as e:
                if e.code in (200, 204, 301, 302, 304, 404):
                    print(f"  [READY] {name} is listening on http://{host}:{port}")
                    return True
            except Exception:
                pass
        
        time.sleep(0.5)

    print(f"\n[ERROR] Timed out after {int(timeout)}s waiting for {name} on http://{host}:{port}")
    return False

def main():
    print("=" * 60)
    print("          LEXORA - Autonomous Legal AI Workspace")
    print("=" * 60)
    
    if not check_environment():
        sys.exit(1)
        
    check_ollama()
    
    # Start Backend & Frontend
    backend_proc = start_backend()
    frontend_proc = start_frontend()
    
    # Wait for services to be ready
    backend_ready = wait_for_service(HOST, BACKEND_PORT, "/docs", "FastAPI Backend", backend_proc, timeout=45.0)
    frontend_ready = wait_for_service(HOST, FRONTEND_PORT, "/", "Vite Frontend", frontend_proc, timeout=45.0)
    
    if backend_ready and frontend_ready:
        print("\n" + "=" * 60)
        print("  [SUCCESS] All LEXORA services are operational!")
        print(f"  • Frontend UI : {FRONTEND_URL}")
        print(f"  • Backend API : {BACKEND_URL}/docs")
        print("=" * 60)
        print(f"[LEXORA] Opening {FRONTEND_URL} in default web browser...")
        time.sleep(1.0)
        webbrowser.open(FRONTEND_URL)
        
        print("\n[LEXORA] Platform running. Press Ctrl+C in this terminal to stop.\n")
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            # Cleanup will run via atexit
            sys.exit(0)
    else:
        print("\n[ERROR] Failed to start one or more application services.")
        sys.exit(1)

if __name__ == "__main__":
    main()
