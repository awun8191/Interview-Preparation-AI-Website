"""Unit tests for the Gemini rubric evaluation gateway."""

import json
from collections.abc import Mapping

import httpx
import pytest

from app.core.config import Settings
from app.core.errors import AppError, ErrorCode, ProviderUnavailableError
from app.gateways.dependencies import get_jev_gateway
from app.gateways.gemini_jev import GeminiJevGateway
from app.models.evaluation import JevEvaluationState


def _settings() -> Settings:
    return Settings(
        _env_file=None,
        GEMINI_API_KEY="test-gemini-key",
        GEMINI_JUDGE_MODEL="gemini-3.5-flash-lite",
        USE_SYNTHETIC_GATEWAYS=False,
    )


def _state() -> JevEvaluationState:
    return JevEvaluationState(
        scenario_prompt="Tell me about a time you fixed a critical outage.",
        target_framework="STAR",
        transcript="During the checkout outage I led the rollback and restored service.",
        speaker_role="Backend Engineer",
    )


def _questions() -> dict[str, object]:
    return {
        "star_situation_grounding": {
            "type": "choice",
            "instructions": "Evaluate situation grounding.",
            "criteria": {
                "well_grounded": "Concrete past scenario.",
                "absent": "No situational context.",
            },
        },
        "star_action_ownership_and_depth": {
            "type": "score",
            "instructions": "Evaluate ownership.",
            "criteria": {
                "Level 1": "No agency.",
                "Level 4": "Strong ownership.",
            },
        },
        "clarity_of_response": {
            "type": "noul",
            "instructions": "Probability that the answer is clear.",
            "criteria": {},
        },
    }


def _mock_client(body: dict[str, object], status_code: int = 200) -> httpx.AsyncClient:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path.endswith(":generateContent")
        return httpx.Response(status_code, json=body)

    return httpx.AsyncClient(transport=httpx.MockTransport(handler))


def _gemini_body(answers: Mapping[str, object]) -> dict[str, object]:
    return {
        "candidates": [
            {
                "content": {
                    "parts": [
                        {"text": json.dumps({"answers": answers})},
                    ]
                }
            }
        ]
    }


@pytest.mark.asyncio
async def test_evaluate_questions_returns_validated_findings() -> None:
    answers = {
        "star_situation_grounding": {
            "type": "choice",
            "choice": "well_grounded",
            "probabilities": {"well_grounded": 0.9, "absent": 0.1},
        },
        "star_action_ownership_and_depth": {
            "type": "score",
            "level": "Level 4",
            "probabilities": {"Level 1": 0.05, "Level 4": 0.95},
        },
        "clarity_of_response": {"type": "noul", "noul": 0.81},
    }
    gateway = GeminiJevGateway(settings=_settings(), client=_mock_client(_gemini_body(answers)))

    findings = await gateway.evaluate_questions(_state(), _questions())

    assert findings["star_situation_grounding"]["choice"] == "well_grounded"
    assert findings["star_action_ownership_and_depth"]["level"] == "Level 4"
    assert findings["star_action_ownership_and_depth"]["choice"] == "Level 4"
    assert findings["clarity_of_response"] == {"type": "noul", "noul": 0.81}


@pytest.mark.asyncio
async def test_evaluate_questions_rejects_unknown_criteria_key() -> None:
    answers = {
        "star_situation_grounding": {"type": "choice", "choice": "invented_key"},
        "star_action_ownership_and_depth": {"type": "score", "level": "Level 4"},
        "clarity_of_response": {"type": "noul", "noul": 0.5},
    }
    gateway = GeminiJevGateway(settings=_settings(), client=_mock_client(_gemini_body(answers)))

    with pytest.raises(ProviderUnavailableError) as exc_info:
        await gateway.evaluate_questions(_state(), _questions())

    assert "invalid answer" in exc_info.value.message
    assert exc_info.value.code == ErrorCode.PROVIDER_UNAVAILABLE.value


@pytest.mark.asyncio
async def test_evaluate_questions_rejects_missing_question() -> None:
    answers = {
        "star_situation_grounding": {"type": "choice", "choice": "well_grounded"},
        "clarity_of_response": {"type": "noul", "noul": 0.5},
    }
    gateway = GeminiJevGateway(settings=_settings(), client=_mock_client(_gemini_body(answers)))

    with pytest.raises(ProviderUnavailableError) as exc_info:
        await gateway.evaluate_questions(_state(), _questions())

    assert "omitted question" in exc_info.value.message


@pytest.mark.asyncio
async def test_evaluate_questions_maps_rate_limit() -> None:
    gateway = GeminiJevGateway(settings=_settings(), client=_mock_client({}, status_code=429))

    with pytest.raises(AppError) as exc_info:
        await gateway.evaluate_questions(_state(), _questions())

    assert exc_info.value.code == ErrorCode.RATE_LIMITED.value
    assert exc_info.value.status_code == 429


def test_get_jev_gateway_returns_gemini_gateway_when_configured() -> None:
    gateway = get_jev_gateway(settings=_settings())
    assert isinstance(gateway, GeminiJevGateway)
    assert gateway.model == "gemini-3.5-flash-lite"
