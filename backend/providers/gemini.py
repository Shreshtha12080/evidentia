import json
import os
from typing import Any

import httpx


def configured_api_key() -> str:
    value = os.getenv("GEMINI_API_KEY", "").strip()
    if value.casefold() in {"", "add_your_key_here", "your_gemini_api_key_here"}:
        return ""
    return value


class GeminiConfigurationError(RuntimeError):
    pass


class GeminiProvider:
    def __init__(self) -> None:
        self.api_key = configured_api_key()
        self.model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
        if not self.api_key:
            raise GeminiConfigurationError(
                "Gemini is not configured. Open backend/.env, replace add_your_key_here with your GEMINI_API_KEY, and restart the backend."
            )

    async def generate_json(self, prompt: str) -> dict[str, Any]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
        payload = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0.1,
            },
        }
        async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
            response = await client.post(url, params={"key": self.api_key}, json=payload)
        if response.is_error:
            raise RuntimeError(f"Gemini returned HTTP {response.status_code}. Check the backend key, model, and API access.")
        try:
            body = response.json()
            text = body["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text)
        except (KeyError, IndexError, TypeError, json.JSONDecodeError) as error:
            raise RuntimeError("Gemini returned a response that was not valid JSON.") from error
