"""LLM forwarder — multi-provider support and model router."""
import httpx
from config import settings

TIMEOUT = 10.0


class ModelRouter:
    """Route model name to provider: openai, anthropic, gemini, or mock."""

    @staticmethod
    def get_provider(model: str) -> str:
        m = (model or "").lower()
        if m.startswith("mock"):
            return "mock"
        if m.startswith("claude") or "anthropic" in m:
            return "anthropic"
        if m.startswith("gemini"):
            return "gemini"
        if m.startswith("gpt") or "openai" in m:
            return "openai"
        return "openai"


async def forward_to_llm(
    model: str,
    messages: list[dict],
    temperature: float = 0.7,
    max_tokens: int = 1024,
) -> dict:
    """Forward to the appropriate LLM provider; fallback to mock if no API key."""
    model_id = model or settings.effective_default_model
    provider = ModelRouter.get_provider(model_id)

    if provider == "mock":
        return mock_llm_response(messages, model=model_id)

    if provider == "anthropic":
        if not (settings.anthropic_api_key or "").strip():
            return mock_llm_response(messages, model=model_id)
        return await _forward_anthropic(messages, model_id, temperature, max_tokens)

    if provider == "gemini":
        if not (settings.gemini_api_key or "").strip():
            return mock_llm_response(messages, model=model_id)
        return await _forward_gemini(messages, model_id, temperature, max_tokens)

    if provider == "openai":
        if not (settings.openai_api_key or "").strip():
            return mock_llm_response(messages, model=model_id)
        return await _forward_openai(messages, model_id, temperature, max_tokens)

    return mock_llm_response(messages, model=model_id)


async def _forward_openai(
    messages: list[dict],
    model: str,
    temperature: float,
    max_tokens: int,
) -> dict:
    base_url = (settings.target_llm_base_url or "https://api.openai.com/v1").rstrip("/")
    payload = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": max_tokens,
    }
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            r = await client.post(
                f"{base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.openai_api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            r.raise_for_status()
            return r.json()
    except httpx.TimeoutException:
        return {"error": {"type": "timeout", "message": "Request timed out"}, "choices": []}
    except httpx.HTTPStatusError as e:
        return {"error": {"type": "api_error", "message": str(e), "status_code": e.response.status_code}, "choices": []}
    except Exception as e:
        return {"error": {"type": "error", "message": str(e)}, "choices": []}


def _messages_to_anthropic(messages: list[dict]) -> list[dict]:
    out = []
    for m in messages:
        role = (m.get("role") or "user").lower()
        if role == "assistant":
            role = "assistant"
        elif role == "system":
            role = "user"
        else:
            role = "user"
        content = m.get("content") or ""
        out.append({"role": role, "content": str(content)})
    return out


async def _forward_anthropic(
    messages: list[dict],
    model: str,
    temperature: float,
    max_tokens: int,
) -> dict:
    """Call Anthropic /v1/messages and return OpenAI-format response."""
    body = {
        "model": model,
        "max_tokens": max_tokens,
        "messages": _messages_to_anthropic(messages),
    }
    if temperature is not None:
        body["temperature"] = temperature
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            r = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": settings.anthropic_api_key,
                    "anthropic-version": "2023-06-01",
                    "Content-Type": "application/json",
                },
                json=body,
            )
            r.raise_for_status()
            data = r.json()
            content = ""
            for block in (data.get("content") or []):
                if block.get("type") == "text":
                    content += block.get("text", "")
            usage = data.get("usage") or {}
            return {
                "id": data.get("id", "anthropic-1"),
                "object": "chat.completion",
                "model": data.get("model", model),
                "choices": [{"index": 0, "message": {"role": "assistant", "content": content}, "finish_reason": "stop"}],
                "usage": {
                    "prompt_tokens": usage.get("input_tokens", 0),
                    "completion_tokens": usage.get("output_tokens", 0),
                    "total_tokens": usage.get("input_tokens", 0) + usage.get("output_tokens", 0),
                },
            }
    except httpx.TimeoutException:
        return {"error": {"type": "timeout", "message": "Request timed out"}, "choices": []}
    except httpx.HTTPStatusError as e:
        return {"error": {"type": "api_error", "message": str(e), "status_code": e.response.status_code}, "choices": []}
    except Exception as e:
        return {"error": {"type": "error", "message": str(e)}, "choices": []}


async def _forward_gemini(
    messages: list[dict],
    model: str,
    temperature: float,
    max_tokens: int,
) -> dict:
    """Call Gemini generateContent and return OpenAI-format response."""
    body = {
        "contents": [
            {
                "role": (m.get("role") or "user"),
                "parts": [{"text": str(m.get("content") or "")}],
            }
            for m in messages
        ],
        "generationConfig": {
            "temperature": temperature,
            "maxOutputTokens": max_tokens,
        },
    }
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            r = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                params={"key": settings.gemini_api_key},
                json=body,
            )
            r.raise_for_status()
            data = r.json()
            text = ""
            for cand in data.get("candidates") or []:
                content = cand.get("content") or {}
                for part in content.get("parts") or []:
                    text += part.get("text", "")
            return {
                "id": data.get("id", "gemini-1"),
                "object": "chat.completion",
                "model": model,
                "choices": [
                    {
                        "index": 0,
                        "message": {"role": "assistant", "content": text},
                        "finish_reason": "stop",
                    }
                ],
                "usage": {},
            }
    except httpx.TimeoutException:
        return {"error": {"type": "timeout", "message": "Request timed out"}, "choices": []}
    except httpx.HTTPStatusError as e:
        return {
            "error": {
                "type": "api_error",
                "message": str(e),
                "status_code": e.response.status_code,
            },
            "choices": [],
        }
    except Exception as e:
        return {"error": {"type": "error", "message": str(e)}, "choices": []}


def mock_llm_response(messages: list[dict], model: str = "gpt-4o-mini") -> dict:
    """Contextual mock response for demo."""
    last_content = ""
    if messages:
        for m in reversed(messages):
            if isinstance(m.get("content"), str):
                last_content = m["content"]
                break

    lower = last_content.lower()
    if "email" in lower or "draft" in lower:
        content = "Here's a concise draft you can use:\n\nSubject: Follow-up\n\nHi,\n\n[Your message here.]\n\nBest regards"
    elif "code" in lower or "function" in lower or "implement" in lower:
        content = "```python\ndef example():\n    return 'Hello, World'\n```"
    elif "summarize" in lower or "summary" in lower:
        content = "Summary: This text covers the main points discussed. Key takeaways include [point 1], [point 2], and [point 3]."
    elif "explain" in lower or " how " in lower:
        content = "Explanation: The concept works by [step 1], then [step 2], and finally [step 3]. This approach is commonly used because it's reliable and clear."
    else:
        content = "Here's a concise response based on your question. If you share more details, I can be more specific."

    content = "[AEGIS Demo Mode - Mock LLM Response]\n\n" + content
    n_in = max(1, len(last_content) // 4)
    n_out = max(1, len(content) // 4)

    return {
        "id": "mock-chatcmpl-001",
        "object": "chat.completion",
        "model": model or "gpt-4o-mini",
        "choices": [{"index": 0, "message": {"role": "assistant", "content": content}, "finish_reason": "stop"}],
        "usage": {"prompt_tokens": n_in, "completion_tokens": n_out, "total_tokens": n_in + n_out},
    }


def get_available_models() -> list[dict]:
    """Return available models and provider availability."""
    has_openai = bool((settings.openai_api_key or "").strip())
    has_anthropic = bool((settings.anthropic_api_key or "").strip())
    has_gemini = bool((settings.gemini_api_key or "").strip())
    return [
        {"id": "gpt-4o-mini", "provider": "openai", "available": has_openai},
        {"id": "gpt-4o", "provider": "openai", "available": has_openai},
        {"id": "claude-3-haiku-20240307", "provider": "anthropic", "available": has_anthropic},
        {"id": "claude-3-sonnet-20240229", "provider": "anthropic", "available": has_anthropic},
        {"id": "claude-3-opus-20240229", "provider": "anthropic", "available": has_anthropic},
        {"id": "gemini-flash-latest", "provider": "gemini", "available": has_gemini},
        {"id": "mock-model", "provider": "mock", "available": True},
    ]
