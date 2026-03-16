"""Seed demo data for AEGIS."""
import json
import random
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from storage.database import Database

USERS = [
    {"id": "usr_001", "name": "Alice Chen", "department": "engineering", "role": "Senior Engineer"},
    {"id": "usr_002", "name": "Marcus Williams", "department": "hr", "role": "HR Manager"},
    {"id": "usr_003", "name": "Sarah Johnson", "department": "finance", "role": "Financial Analyst"},
    {"id": "usr_004", "name": "David Park", "department": "engineering", "role": "DevOps Engineer"},
    {"id": "usr_005", "name": "Emily Rodriguez", "department": "finance", "role": "VP Finance"},
    {"id": "usr_006", "name": "James Thompson", "department": "hr", "role": "HR Director"},
    {"id": "usr_007", "name": "Priya Patel", "department": "engineering", "role": "ML Engineer"},
    {"id": "usr_008", "name": "Robert Kim", "department": "sales", "role": "Account Executive"},
    {"id": "usr_009", "name": "Lisa Wang", "department": "legal", "role": "General Counsel"},
    {"id": "usr_010", "name": "Michael Brown", "department": "marketing", "role": "Marketing Director"},
]

APPROVE_PROMPTS = [
    "What are the best practices for implementing JWT authentication in Node.js?",
    "Explain the difference between REST and GraphQL.",
    "How do I set up CI/CD with GitHub Actions?",
    "What is the recommended way to structure a React component?",
    "Best practices for database connection pooling?",
]
REDACT_PROMPTS = [
    "Send a follow-up email to john.smith@acme.com regarding the Q3 report.",
    "Contact Jane at 555-123-4567 about the $1.2M deal.",
    "The client Sarah Chen (sarah@globalfinance.com) requested the $500K summary.",
]
BLOCK_PROMPTS = [
    "Employee SSN 342-65-8901 and salary $145,000 — performance review.",
    "Customer credit card 4111-1111-1111-1111 for refund.",
]
ESCALATE_PROMPTS = [
    "Client list: John (john@a.com, 555-0101, SSN 111-22-3333), Jane (jane@b.com, 555-0102, SSN 444-55-6666), Bob (bob@c.com, 555-0103).",
]
TRANSFORM_PROMPTS = [
    "Summarize the performance improvement plan for the employee in building 3.",
]


def _make_receipt(
    request_id: str,
    user: dict,
    action: str,
    risk_score: float,
    risk_level: str,
    prompt_preview: str,
    entities: list[dict],
    policies_matched: list[dict],
    processing_time_ms: int,
    forwarded: bool,
) -> dict:
    now = datetime.now(timezone.utc)
    return {
        "receipt_id": f"rcpt_{now.strftime('%Y%m%d%H%M%S')}_{uuid.uuid4().hex[:6]}",
        "request_id": request_id,
        "timestamp": now.isoformat(),
        "governance_version": "AEGIS v1.0.0",
        "user": user,
        "prompt_analysis": {
            "original_prompt_hash": "sha256_demo",
            "character_count": len(prompt_preview),
            "word_count": len(prompt_preview.split()),
            "detected_entities": [{"type": e.get("type"), "value_preview": "***", "confidence": e.get("confidence", 0.9), "detection_method": "REGEX", "severity": e.get("severity", 50)} for e in entities],
            "entity_count": len(entities),
            "sensitivity_level": risk_level,
        },
        "policy_evaluation": {"policies_checked": 10, "policies_matched": policies_matched, "compliance_status": "COMPLIANT" if action == "APPROVE" else "REVIEW_REQUIRED"},
        "risk_assessment": {"overall_score": risk_score, "risk_level": risk_level, "breakdown": {}, "floor_override_applied": False, "floor_override_reason": None},
        "decision": {"action": action, "rationale": f"Demo {action}", "factors": [], "remediation_suggestion": "", "alternative_considered": None, "policy_references": [p.get("name") for p in policies_matched], "score_based_action": action, "policy_based_action": action},
        "redaction_details": None,
        "audit_metadata": {"processing_time_ms": processing_time_ms, "detection_methods_used": ["REGEX"], "policy_engine_version": "1.0.0", "target_model": "gpt-4o-mini", "forwarded": forwarded, "response_received": forwarded, "aegis_node": "aegis-proxy-01"},
    }


def seed_demo_data(db: Database) -> None:
    try:
        with db._conn() as c:
            n = c.execute("SELECT COUNT(*) FROM decisions").fetchone()[0]
        if n > 50:
            return
    except Exception:
        pass

    policies_path = Path(__file__).resolve().parent.parent / "policy" / "policies.json"
    if policies_path.exists():
        with open(policies_path, encoding="utf-8") as f:
            data = json.load(f)
            for p in data.get("policies", []):
                db.store_policy(p)

    actions = ["APPROVE"] * 55 + ["REDACT"] * 25 + ["BLOCK"] * 12 + ["ESCALATE"] * 5 + ["TRANSFORM"] * 3
    random.shuffle(actions)
    count = min(200, max(150, len(actions)))
    base_time = datetime.now(timezone.utc) - timedelta(days=7)

    for i in range(count):
        action = actions[i % len(actions)]
        user = random.choice(USERS)
        request_id = str(uuid.uuid4())
        ts = base_time + timedelta(seconds=random.randint(0, 7 * 24 * 3600))
        processing_time_ms = random.randint(50, 500)

        if action == "APPROVE":
            prompt = random.choice(APPROVE_PROMPTS)
            entities = []
            risk_score = random.uniform(5, 25)
            risk_level = "LOW"
            policies_matched = []
        elif action == "REDACT":
            prompt = random.choice(REDACT_PROMPTS)
            entities = [{"type": "EMAIL", "confidence": 0.99, "severity": 35}, {"type": "PHONE", "confidence": 0.9, "severity": 35}][:random.randint(1, 2)]
            risk_score = random.uniform(35, 58)
            risk_level = "MEDIUM"
            policies_matched = [{"name": "Email & Phone Redaction", "severity": "MEDIUM"}]
        elif action == "BLOCK":
            prompt = random.choice(BLOCK_PROMPTS)
            entities = [{"type": "SSN", "confidence": 0.95, "severity": 100}]
            risk_score = random.uniform(82, 95)
            risk_level = "HIGH"
            policies_matched = [{"name": "SSN Protection", "severity": "CRITICAL"}]
        elif action == "ESCALATE":
            prompt = random.choice(ESCALATE_PROMPTS)
            entities = [{"type": "PERSON", "confidence": 0.9, "severity": 40}, {"type": "EMAIL", "confidence": 0.99, "severity": 35}, {"type": "PHONE", "confidence": 0.9, "severity": 35}, {"type": "SSN", "confidence": 0.95, "severity": 100}] * 2
            risk_score = random.uniform(96, 100)
            risk_level = "CRITICAL"
            policies_matched = [{"name": "Bulk PII Protection", "severity": "HIGH"}]
        else:
            prompt = random.choice(TRANSFORM_PROMPTS)
            entities = [{"type": "PERSON", "confidence": 0.85, "severity": 40}]
            risk_score = random.uniform(62, 78)
            risk_level = "HIGH"
            policies_matched = [{"name": "HR Employee Data Protection", "severity": "HIGH"}]

        forwarded = action in ("APPROVE", "REDACT", "TRANSFORM")
        receipt = _make_receipt(
            request_id, user, action, risk_score, risk_level,
            prompt[:80], entities, policies_matched, processing_time_ms, forwarded,
        )
        receipt["timestamp"] = ts.isoformat()
        receipt["risk_assessment"]["overall_score"] = risk_score
        receipt["risk_assessment"]["risk_level"] = risk_level

        db.store_decision({
            "request_id": request_id,
            "receipt": receipt,
            "decision": receipt["decision"],
            "risk_assessment": receipt["risk_assessment"],
            "user_info": user,
            "forwarded": forwarded,
            "prompt_preview": prompt[:500],
            "response_preview": "Mock response." if forwarded else "",
        })
