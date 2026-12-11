import httpx
import time
import logging
from enum import Enum
from typing import Optional, Dict, Any, List
from app.config import settings

logger = logging.getLogger("lexora.ollama")

class ModelRole(str, Enum):
    LEGAL_DOMAIN = "legal_domain"          # Indian Legal Llama
    EXTRACTION_FAST = "extraction_fast"    # Qwen 3 1.7B
    REASONING_STRONG = "reasoning_strong"  # Qwen 2.5 7B
    DEEP_REASONING = "deep_reasoning"      # DeepSeek R1 8B

ROLE_MODEL_MAPPING = {
    ModelRole.LEGAL_DOMAIN: settings.MODEL_PRIMARY_LEGAL,
    ModelRole.EXTRACTION_FAST: settings.MODEL_FAST,
    ModelRole.REASONING_STRONG: settings.MODEL_REASONING_QWEN,
    ModelRole.DEEP_REASONING: settings.MODEL_REASONING_DEEPSEEK,
}

class OllamaService:
    """Modular local model abstraction interface.
    Allows routing tasks to appropriate local models without touching agent logic.
    """
    def __init__(self, base_url: str = settings.OLLAMA_BASE_URL):
        self.base_url = base_url.rstrip("/")
        self.timeout = 180.0  # reasonable timeout for local 7b/8b models

    def resolve_model(self, role_or_name: str | ModelRole) -> str:
        if isinstance(role_or_name, ModelRole):
            return ROLE_MODEL_MAPPING.get(role_or_name, settings.MODEL_PRIMARY_LEGAL)
        if role_or_name in ROLE_MODEL_MAPPING:
            return ROLE_MODEL_MAPPING[role_or_name]
        return role_or_name

    async def list_available_models(self) -> List[str]:
        """Fetch list of models currently installed in local Ollama."""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(f"{self.base_url}/api/tags")
                if resp.status_code == 200:
                    data = resp.json()
                    return [m.get("name") for m in data.get("models", [])]
        except Exception as e:
            logger.error(f"Failed to fetch models from Ollama: {e}")
        return []

    async def check_health(self) -> Dict[str, Any]:
        """Check Ollama service status and verify configured models."""
        available_models = await self.list_available_models()
        is_connected = len(available_models) > 0
        
        configured = {
            "legal_primary": {
                "role": ModelRole.LEGAL_DOMAIN,
                "model": settings.MODEL_PRIMARY_LEGAL,
                "available": any(settings.MODEL_PRIMARY_LEGAL in m for m in available_models)
            },
            "extraction_fast": {
                "role": ModelRole.EXTRACTION_FAST,
                "model": settings.MODEL_FAST,
                "available": any(settings.MODEL_FAST in m for m in available_models)
            },
            "reasoning_strong": {
                "role": ModelRole.REASONING_STRONG,
                "model": settings.MODEL_REASONING_QWEN,
                "available": any(settings.MODEL_REASONING_QWEN in m for m in available_models)
            },
            "deep_reasoning": {
                "role": ModelRole.DEEP_REASONING,
                "model": settings.MODEL_REASONING_DEEPSEEK,
                "available": any(settings.MODEL_REASONING_DEEPSEEK in m for m in available_models)
            }
        }
        
        all_ready = all(item["available"] for item in configured.values())
        
        return {
            "status": "healthy" if (is_connected and all_ready) else "degraded" if is_connected else "down",
            "ollama_connected": is_connected,
            "models_ready": all_ready,
            "configured_models": configured,
            "installed_models_count": len(available_models)
        }

    async def generate(
        self,
        prompt: str,
        role: ModelRole | str = ModelRole.LEGAL_DOMAIN,
        system_prompt: Optional[str] = None,
        temperature: float = 0.2,
        format_json: bool = False,
        timeout: Optional[float] = None
    ) -> Dict[str, Any]:
        """Send prompt to local model via Ollama generate API.
        
        Returns a dict with 'response', 'model', 'elapsed_seconds', 'total_duration'.
        """
        model_name = self.resolve_model(role)
        payload: Dict[str, Any] = {
            "model": model_name,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": temperature
            }
        }
        if system_prompt:
            payload["system"] = system_prompt
        if format_json:
            payload["format"] = "json"

        start_time = time.time()
        logger.info(f"Generating with [{model_name}] (role: {role})...")
        
        try:
            async with httpx.AsyncClient(timeout=timeout or self.timeout) as client:
                response = await client.post(f"{self.base_url}/api/generate", json=payload)
                response.raise_for_status()
                data = response.json()
                
                elapsed = time.time() - start_time
                output_text = data.get("response", "").strip()
                logger.info(f"Generated with [{model_name}] in {elapsed:.2f}s ({len(output_text)} chars)")
                
                return {
                    "response": output_text,
                    "model": model_name,
                    "role": str(role),
                    "elapsed_seconds": round(elapsed, 2),
                    "done": data.get("done", True),
                    "prompt_eval_count": data.get("prompt_eval_count", 0),
                    "eval_count": data.get("eval_count", 0)
                }
        except httpx.ConnectError:
            logger.error("Failed to connect to local Ollama server at " + self.base_url)
            raise ConnectionError(f"Cannot reach Ollama at {self.base_url}. Is the service running?")
        except httpx.TimeoutException:
            logger.error(f"Inference timed out for model {model_name}")
            raise TimeoutError(f"Model {model_name} timed out after {timeout or self.timeout} seconds.")
        except Exception as e:
            logger.error(f"Ollama generation error: {e}")
            raise

    async def chat(
        self,
        messages: List[Dict[str, str]],
        role: ModelRole | str = ModelRole.LEGAL_DOMAIN,
        temperature: float = 0.2,
        format_json: bool = False,
        timeout: Optional[float] = None
    ) -> Dict[str, Any]:
        """Send chat messages to local model via Ollama chat API."""
        model_name = self.resolve_model(role)
        payload: Dict[str, Any] = {
            "model": model_name,
            "messages": messages,
            "stream": False,
            "options": {
                "temperature": temperature
            }
        }
        if format_json:
            payload["format"] = "json"

        start_time = time.time()
        try:
            async with httpx.AsyncClient(timeout=timeout or self.timeout) as client:
                response = await client.post(f"{self.base_url}/api/chat", json=payload)
                response.raise_for_status()
                data = response.json()
                elapsed = time.time() - start_time
                content = data.get("message", {}).get("content", "").strip()
                
                return {
                    "response": content,
                    "model": model_name,
                    "role": str(role),
                    "elapsed_seconds": round(elapsed, 2)
                }
        except Exception as e:
            logger.error(f"Ollama chat error: {e}")
            raise

# Singleton instance
ollama_service = OllamaService()
