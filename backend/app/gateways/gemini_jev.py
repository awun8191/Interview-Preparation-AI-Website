"""Gemini rubric evaluation gateway.

Replaces TypeSafe AI Jev System One as the judgment model. Gemini receives the
session state and the framework's rubric questions, then returns one structured
answer per question using the ``choice``, ``score``, and ``noul`` primitives.
The deterministic scoring engine consumes these findings unchanged.
"""

import json
import logging
import math
import re
from typing import Any

import httpx

from app.core.config import Settings, get_settings
from app.core.errors import AppError, ErrorCode, ProviderUnavailableError
from app.models.evaluation import JevEvaluationState

logger = logging.getLogger(__name__)

JUDGE_SYSTEM_INSTRUCTION = """
You are the rubric judge for an executive communication and interview coaching platform.
You evaluate a single transcript against a fixed set of rubric questions. Each question
has one of three primitive types:

1. "choice": select exactly one criteria key that best describes the transcript.
2. "score": select exactly one criteria key (usually "Level 1" to "Level 5") that best
   describes the transcript.
3. "noul": return a probability between 0 and 1 that the statement is true.

Rules:
- Base every judgment only on the transcript and the provided scenario context.
- Use the exact criteria keys from the question specification. Never invent keys.
- Do not reward confident delivery without evidence in the transcript.
- Apply the prompt instructions exactly. Both quantitative metrics and meaningful
  qualitative or operational outcomes receive full credit where the rubric allows it.
- If the transcript is garbled, empty, or cut off, use the "unable_to_assess" key when
  it exists.
- Return ONLY valid JSON.
"""


class GeminiJevGateway:
    """Gateway calling Gemini to evaluate rubric questions."""

    def __init__(
        self,
        settings: Settings | None = None,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.client = client
        self.api_key = self.settings.GEMINI_API_KEY
        self.model = self.settings.GEMINI_JUDGE_MODEL or "gemini-3.5-flash-lite"
        self.base_url = "https://generativelanguage.googleapis.com/v1beta/models"

    async def evaluate_questions(
        self,
        state: JevEvaluationState | dict[str, Any],
        questions: dict[str, Any],
    ) -> dict[str, Any]:
        """Evaluate all rubric questions against the session state in one call."""
        if not self.api_key:
            raise ProviderUnavailableError(
                message="Gemini API key is not configured for rubric evaluation.",
                code=ErrorCode.PROVIDER_UNAVAILABLE,
            )

        state_payload = state.model_dump() if isinstance(state, JevEvaluationState) else state
        wire_questions = {
            q_id: self._normalize_question_spec(q_spec) for q_id, q_spec in questions.items()
        }

        user_prompt = (
            "Evaluate the transcript with the questions below. Return a JSON object with "
            'one key "answers" that maps each question id to its result.\n\n'
            "Result formats:\n"
            '- choice: {"type": "choice", "choice": "<criteria key>", '
            '"probabilities": {"<criteria key>": <0..1>, ...}}\n'
            '- score: {"type": "score", "level": "<criteria key>", '
            '"choice": "<criteria key>", "probabilities": {"<criteria key>": <0..1>, ...}}\n'
            '- noul: {"type": "noul", "noul": <0..1>}\n\n'
            "Input:\n"
            + json.dumps(
                {"state": state_payload, "questions": wire_questions},
                ensure_ascii=False,
                indent=2,
            )
        )

        payload: dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "systemInstruction": {"parts": [{"text": JUDGE_SYSTEM_INSTRUCTION}]},
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0.0,
            },
        }

        url = f"{self.base_url}/{self.model}:generateContent"
        params = {"key": self.api_key}

        async def _execute(http_client: httpx.AsyncClient) -> dict[str, Any]:
            try:
                response = await http_client.post(
                    url,
                    params=params,
                    json=payload,
                    timeout=20.0,
                )
                if response.status_code == 429:
                    raise AppError(
                        code=ErrorCode.RATE_LIMITED,
                        message="Gemini judge rate limit exceeded. Please retry.",
                        status_code=429,
                        retryable=True,
                    )
                response.raise_for_status()
                data = response.json()
            except httpx.HTTPStatusError as exc:
                status_code = exc.response.status_code
                logger.error("Gemini judge HTTP error %d: %s", status_code, exc.response.text)
                raise ProviderUnavailableError(
                    message=f"Gemini judge returned HTTP {status_code}.",
                    code=ErrorCode.PROVIDER_UNAVAILABLE,
                ) from exc
            except httpx.RequestError as exc:
                logger.error("Gemini judge connection error: %s", exc)
                raise ProviderUnavailableError(
                    message=f"Gemini judge connection failed: {exc}",
                    code=ErrorCode.PROVIDER_UNAVAILABLE,
                ) from exc

            try:
                candidates = data.get("candidates", [])
                if not candidates:
                    raise ValueError("No candidates returned from Gemini.")
                parts = candidates[0]["content"]["parts"]
                part_text = "".join(str(p.get("text", "")) for p in parts).strip()
                if not part_text:
                    raise ValueError("Gemini returned empty text.")
                part_text = self._strip_code_fence(part_text)
                parsed = json.loads(part_text)
            except Exception as exc:
                logger.error("Failed to parse Gemini judge response: %s; Data: %s", exc, data)
                raise ProviderUnavailableError(
                    message="Failed to parse valid rubric response from Gemini.",
                    code=ErrorCode.PROVIDER_UNAVAILABLE,
                ) from exc

            if not isinstance(parsed, dict):
                raise ProviderUnavailableError(
                    message="Gemini judge returned a non-object response.",
                    code=ErrorCode.PROVIDER_UNAVAILABLE,
                )

            answers = parsed.get("answers") if isinstance(parsed.get("answers"), dict) else parsed

            findings: dict[str, Any] = {}
            for q_id, spec in wire_questions.items():
                if q_id not in answers:
                    raise ProviderUnavailableError(
                        message=f"Gemini judge omitted question '{q_id}'.",
                        code=ErrorCode.PROVIDER_UNAVAILABLE,
                    )
                try:
                    findings[q_id] = self._normalize_answer(spec, answers[q_id])
                except ValueError as exc:
                    logger.error(
                        "Invalid Gemini answer for %s: %s; raw=%s", q_id, exc, answers[q_id]
                    )
                    raise ProviderUnavailableError(
                        message=f"Gemini judge returned an invalid answer for '{q_id}': {exc}",
                        code=ErrorCode.PROVIDER_UNAVAILABLE,
                    ) from exc

            return findings

        if self.client:
            return await _execute(self.client)

        async with httpx.AsyncClient() as http_client:
            return await _execute(http_client)

    async def evaluate(
        self,
        state: JevEvaluationState | dict[str, Any],
        questions: dict[str, Any],
    ) -> dict[str, Any]:
        """Convenience alias for evaluate_questions."""
        return await self.evaluate_questions(state, questions)

    @staticmethod
    def _strip_code_fence(text: str) -> str:
        """Remove a surrounding markdown code fence from model JSON output."""
        fenced = re.match(r"^```(?:json)?\s*(.*?)\s*```$", text, flags=re.DOTALL)
        return fenced.group(1).strip() if fenced else text

    @staticmethod
    def _normalize_question_spec(q_spec: Any) -> dict[str, Any]:
        """Normalize rubric specs into type, instructions, and criteria descriptions."""
        if not isinstance(q_spec, dict):
            return {"type": "choice", "instructions": str(q_spec), "criteria": {}}

        raw_criteria = q_spec.get("criteria") or {}
        criteria: dict[str, str] = {}
        if isinstance(raw_criteria, dict):
            for key, value in raw_criteria.items():
                if isinstance(value, dict):
                    criteria[str(key)] = str(value.get("description") or "")
                elif isinstance(value, (list, tuple)) and len(value) == 2:
                    criteria[str(key)] = str(value[1])
                else:
                    criteria[str(key)] = str(value)
        elif isinstance(raw_criteria, (list, tuple)):
            # TypeSafe score payloads sent criteria as an ordered list.
            for idx, value in enumerate(raw_criteria, start=1):
                criteria[f"Level {idx}"] = str(value)

        return {
            "type": str(q_spec.get("type") or "choice"),
            "instructions": str(
                q_spec.get("instructions") or q_spec.get("prompt_instructions") or ""
            ),
            "criteria": criteria,
        }

    @staticmethod
    def _resolve_key(raw_key: Any, keys: list[str]) -> str:
        """Map a model-provided key to an exact criteria key without inventing keys."""
        if raw_key is None:
            raise ValueError("missing choice key")
        candidate = str(raw_key).strip()
        if candidate in keys:
            return candidate

        lowered = {key.lower(): key for key in keys}
        if candidate.lower() in lowered:
            return lowered[candidate.lower()]

        number_match = re.search(r"([1-5])", candidate)
        if number_match:
            level_key = f"Level {number_match.group(1)}"
            if level_key in keys:
                return level_key
            if level_key.lower() in lowered:
                return lowered[level_key.lower()]
        for key in keys:
            if key.lower() == candidate.lower().replace("_", " "):
                return key
        raise ValueError(f"unknown criteria key '{candidate}'")

    @classmethod
    def _normalize_probabilities(
        cls,
        raw: Any,
        keys: list[str],
        chosen_key: str,
    ) -> dict[str, float]:
        probabilities: dict[str, float] = {}
        if isinstance(raw, dict):
            for key, value in raw.items():
                if not isinstance(value, (int, float)) or isinstance(value, bool):
                    continue
                if math.isnan(value) or math.isinf(value):
                    continue
                try:
                    resolved = cls._resolve_key(key, keys)
                except ValueError:
                    continue
                probabilities[resolved] = max(0.0, float(value))
            total = sum(probabilities.values())
            if total > 0:
                probabilities = {k: round(v / total, 3) for k, v in probabilities.items()}
        if not probabilities:
            return {chosen_key: 1.0}
        return probabilities

    @classmethod
    def _normalize_answer(cls, spec: dict[str, Any], raw: Any) -> dict[str, Any]:
        """Validate and reshape one Gemini answer into the scoring engine envelope."""
        if not isinstance(raw, dict):
            raise ValueError("answer must be a JSON object")

        q_type = spec.get("type", "choice")
        criteria = spec.get("criteria") or {}
        keys = list(criteria.keys())

        if q_type == "noul":
            value = raw.get("noul", raw.get("value", raw.get("score")))
            if not isinstance(value, (int, float)) or isinstance(value, bool):
                raise ValueError("noul value must be numeric")
            if math.isnan(value) or math.isinf(value):
                raise ValueError("noul value must be finite")
            return {"type": "noul", "noul": max(0.0, min(1.0, float(value)))}

        if q_type == "score":
            raw_key = raw.get("level") or raw.get("choice") or raw.get("value")
            chosen_key = cls._resolve_key(raw_key, keys)
            return {
                "type": "score",
                "level": chosen_key,
                "choice": chosen_key,
                "probabilities": cls._normalize_probabilities(
                    raw.get("probabilities"), keys, chosen_key
                ),
            }

        raw_key = raw.get("choice") or raw.get("value") or raw.get("selected")
        chosen_key = cls._resolve_key(raw_key, keys)
        return {
            "type": "choice",
            "choice": chosen_key,
            "probabilities": cls._normalize_probabilities(
                raw.get("probabilities"), keys, chosen_key
            ),
        }
