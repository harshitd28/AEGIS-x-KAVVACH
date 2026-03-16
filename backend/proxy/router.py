"""Proxy router — routes LLM requests through the governance pipeline."""
import time
import uuid
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

from config import settings
from detection.hybrid_detector import detect_pii
from policy.engine import PolicyEngine
from scoring.risk_scorer import RiskScorer
from decision.engine import DecisionEngine
from decision.redactor import Redactor
from receipt.generator import ReceiptGenerator
from storage.database import Database
from proxy.forwarder import forward_to_llm, mock_llm_response

router = APIRouter()

# Singletons (stub implementations until later phases)
_policy_engine = PolicyEngine()
_risk_scorer = RiskScorer()
_decision_engine = DecisionEngine()
_redactor = Redactor()
_receipt_generator = ReceiptGenerator()
_db = Database()


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatCompletionRequest(BaseModel):
    model: str = Field(default="gpt-4o-mini")
    messages: list[ChatMessage]
    temperature: float = Field(default=0.7, ge=0, le=2)
    max_tokens: int = Field(default=1024, ge=1, le=128000)
    user: str | None = None


class GovernanceMetadata(BaseModel):
    request_id: str
    decision: str
    risk_score: float
    risk_level: str
    entities_detected: int
    processing_time_ms: int
    receipt_id: str | None = None


class AegisResponse(BaseModel):
    llm_response: dict = Field(description="OpenAI-format response or block message")
    governance_metadata: GovernanceMetadata
    receipt: dict | None = None


def _extract_prompt(messages: list[dict]) -> str:
    for m in reversed(messages):
        if isinstance(m.get("content"), str) and (m.get("role") or "").lower() == "user":
            return m["content"]
    return ""


def _build_block_response(message: str, model: str) -> dict:
    return {
        "id": f"aegis-block-{uuid.uuid4().hex[:12]}",
        "object": "chat.completion",
        "model": model,
        "choices": [
            {
                "index": 0,
                "message": {
                    "role": "assistant",
                    "content": f"[AEGIS Blocked] {message}",
                },
                "finish_reason": "stop",
            }
        ],
        "usage": {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0},
    }


def _build_escalate_response(message: str, model: str) -> dict:
    return {
        "id": f"aegis-escalate-{uuid.uuid4().hex[:12]}",
        "object": "chat.completion",
        "model": model,
        "choices": [
            {
                "index": 0,
                "message": {
                    "role": "assistant",
                    "content": f"[AEGIS Escalation Pending] {message}",
                },
                "finish_reason": "stop",
            }
        ],
        "usage": {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0},
    }


def _llm_response_text(llm_response: dict) -> str | None:
    try:
        choices = llm_response.get("choices") or []
        if choices and isinstance(choices[0].get("message"), dict):
            return choices[0]["message"].get("content")
    except (IndexError, KeyError, TypeError):
        pass
    return None


@router.post("/v1/chat/completions", response_model=AegisResponse)
async def chat_completions(
    body: ChatCompletionRequest,
    x_aegis_user_id: str = Header(default="user_001", alias="X-Aegis-User-Id"),
    x_aegis_user_name: str = Header(default="Demo User", alias="X-Aegis-User-Name"),
    x_aegis_department: str = Header(default="engineering", alias="X-Aegis-Department"),
):
    """Route LLM request through governance pipeline; return response + receipt."""
    request_id = str(uuid.uuid4())
    start_ns = time.perf_counter_ns()
    model = body.model or settings.effective_default_model
    messages = [m.model_dump() for m in body.messages]
    prompt = _extract_prompt(messages)
    user_info = {
        "id": x_aegis_user_id,
        "name": x_aegis_user_name,
        "department": x_aegis_department,
        "role": "User",
    }

    try:
        # a) PII Detection
        detected_entities = detect_pii(prompt)

        # b) Policy Evaluation
        matched_policies = _policy_engine.evaluate(
            prompt, x_aegis_department, detected_entities
        )

        # c) Risk Scoring
        risk_assessment = _risk_scorer.calculate(
            detected_entities,
            matched_policies,
            x_aegis_department,
            prompt,
            target_model=model,
        )

        # d) Decision
        decision = _decision_engine.decide(
            risk_assessment,
            matched_policies,
            detected_entities,
            x_aegis_department,
        )

        action = (decision.get("action") or "APPROVE").upper()
        sanitized_prompt: str | None = None
        redaction_map: dict | None = None
        llm_response: dict
        forwarded = False

        if action == "APPROVE":
            llm_response = await forward_to_llm(
                model=model,
                messages=messages,
                temperature=body.temperature,
                max_tokens=body.max_tokens,
            )
            if llm_response.get("error") and not llm_response.get("choices"):
                llm_response = mock_llm_response(messages, model=model)
            forwarded = True
        elif action == "REDACT":
            sanitized_prompt, redaction_map = _redactor.redact(
                prompt, detected_entities
            )
            modified = list(messages)
            for i in range(len(modified) - 1, -1, -1):
                if (modified[i].get("role") or "").lower() == "user":
                    modified[i] = {**modified[i], "content": sanitized_prompt}
                    break
            llm_response = await forward_to_llm(
                model=model,
                messages=modified,
                temperature=body.temperature,
                max_tokens=body.max_tokens,
            )
            if llm_response.get("error") and not llm_response.get("choices"):
                llm_response = mock_llm_response(modified, model=model)
            forwarded = True
        elif action == "TRANSFORM":
            # Same as REDACT for now
            sanitized_prompt, redaction_map = _redactor.redact(
                prompt, detected_entities
            )
            modified = list(messages)
            for i in range(len(modified) - 1, -1, -1):
                if (modified[i].get("role") or "").lower() == "user":
                    modified[i] = {**modified[i], "content": sanitized_prompt}
                    break
            llm_response = await forward_to_llm(
                model=model,
                messages=modified,
                temperature=body.temperature,
                max_tokens=body.max_tokens,
            )
            if llm_response.get("error") and not llm_response.get("choices"):
                llm_response = mock_llm_response(modified, model=model)
            forwarded = True
        elif action == "BLOCK":
            llm_response = _build_block_response(
                decision.get("rationale") or "Request blocked by policy.",
                model,
            )
        elif action == "ESCALATE":
            llm_response = _build_escalate_response(
                decision.get("rationale") or "Request escalated for review.",
                model,
            )
        else:
            llm_response = await forward_to_llm(
                model=model,
                messages=messages,
                temperature=body.temperature,
                max_tokens=body.max_tokens,
            )
            if llm_response.get("error") and not llm_response.get("choices"):
                llm_response = mock_llm_response(messages, model=model)
            forwarded = True

        processing_time_ms = (time.perf_counter_ns() - start_ns) // 1_000_000
        response_text = _llm_response_text(llm_response)

        # Generate receipt
        receipt = _receipt_generator.generate(
            request_id=request_id,
            user_info=user_info,
            original_prompt=prompt,
            sanitized_prompt=sanitized_prompt,
            detected_entities=detected_entities,
            matched_policies=matched_policies,
            risk_assessment=risk_assessment,
            decision=decision,
            redaction_map=redaction_map,
            processing_time_ms=processing_time_ms,
            target_model=model,
            forwarded=forwarded,
            llm_response=response_text,
        )

        # Store in database
        _db.store_decision(
            {
                "request_id": request_id,
                "receipt": receipt,
                "decision": decision,
                "risk_assessment": risk_assessment,
                "user_info": user_info,
                "forwarded": forwarded,
                "prompt_preview": prompt[:500] if prompt else "",
                "response_preview": response_text or "",
            }
        )

        return AegisResponse(
            llm_response=llm_response,
            governance_metadata=GovernanceMetadata(
                request_id=request_id,
                decision=action,
                risk_score=risk_assessment.get("overall_score", 0),
                risk_level=risk_assessment.get("risk_level", "NONE"),
                entities_detected=len(detected_entities),
                processing_time_ms=processing_time_ms,
                receipt_id=receipt.get("receipt_id"),
            ),
            receipt=receipt,
        )
    except HTTPException:
        raise
    except Exception as e:
        processing_time_ms = (time.perf_counter_ns() - start_ns) // 1_000_000
        return AegisResponse(
            llm_response=_build_block_response(
                f"Governance pipeline error: {e!s}", model
            ),
            governance_metadata=GovernanceMetadata(
                request_id=request_id,
                decision="BLOCK",
                risk_score=0,
                risk_level="NONE",
                entities_detected=0,
                processing_time_ms=processing_time_ms,
                receipt_id=None,
            ),
            receipt=None,
        )
