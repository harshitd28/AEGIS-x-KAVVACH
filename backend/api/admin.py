"""Admin and test-prompt API routes."""
import json
import uuid
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

from detection.hybrid_detector import detect_pii
from policy.engine import PolicyEngine
from scoring.risk_scorer import RiskScorer
from decision.engine import DecisionEngine
from decision.redactor import Redactor
from receipt.generator import ReceiptGenerator
from proxy.forwarder import get_available_models

router = APIRouter(prefix="/api/admin", tags=["admin"])
_policy_engine = PolicyEngine()
_risk_scorer = RiskScorer()
_decision_engine = DecisionEngine()
_redactor = Redactor()
_receipt_generator = ReceiptGenerator()

DEPARTMENTS = [
    {"id": "hr", "name": "Human Resources", "risk_level": "HIGH"},
    {"id": "finance", "name": "Finance", "risk_level": "HIGH"},
    {"id": "engineering", "name": "Engineering", "risk_level": "MEDIUM"},
    {"id": "sales", "name": "Sales", "risk_level": "LOW"},
    {"id": "legal", "name": "Legal", "risk_level": "MEDIUM"},
    {"id": "marketing", "name": "Marketing", "risk_level": "LOW"},
]


class TestPromptBody(BaseModel):
    prompt: str
    department: str = "engineering"
    user_name: str = "Demo User"


class PolicyCreateBody(BaseModel):
    id: str | None = None
    name: str
    department: str = "*"
    description: str = ""
    rules: list[dict] = Field(default_factory=list)
    action: str = "APPROVE"
    severity: str = "MEDIUM"
    active: bool = True


@router.get("/policies")
def list_policies():
    """All governance policies."""
    db_policies = _get_db_policies()
    if db_policies:
        return db_policies
    path = Path(__file__).resolve().parent.parent / "policy" / "policies.json"
    if path.exists():
        with open(path, encoding="utf-8") as f:
            return json.load(f).get("policies", [])
    return []


def _get_db_policies():
    try:
        from storage.database import get_database
        return get_database().get_all_policies()
    except Exception:
        return []


@router.get("/policies/{policy_id}")
def get_policy(policy_id: str):
    """Single policy detail."""
    for p in list_policies():
        if p.get("id") == policy_id:
            return p
    raise HTTPException(status_code=404, detail="Policy not found")


@router.post("/policies")
def create_or_update_policy(body: PolicyCreateBody):
    """Create or update a policy. If id is provided and exists, update; else create."""
    try:
        from storage.database import get_database
        db = get_database()
        policy_id = body.id or f"pol_{uuid.uuid4().hex[:12]}"
        policy = {
            "id": policy_id,
            "name": body.name,
            "department": body.department or "*",
            "description": body.description or "",
            "rules": body.rules or [],
            "severity": (body.severity or "MEDIUM").upper(),
            "action": (body.action or "APPROVE").upper(),
            "active": body.active,
        }
        db.store_policy(policy)
        return policy
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/policies/{policy_id}")
def delete_policy(policy_id: str):
    """Remove a policy by id."""
    try:
        from storage.database import get_database
        ok = get_database().delete_policy(policy_id)
        if not ok:
            raise HTTPException(status_code=404, detail="Policy not found")
        return {"ok": True, "id": policy_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/policies/upload")
async def upload_policies(file: UploadFile = File(...)):
    """Upload a JSON file with a 'policies' array to add/replace policies. Each policy must have id, name, department, description, rules, action, severity, active."""
    if not file.filename or not file.filename.lower().endswith(".json"):
        raise HTTPException(status_code=400, detail="File must be a .json file")
    try:
        content = await file.read()
        data = json.loads(content.decode("utf-8"))
        policies = data.get("policies") if isinstance(data, dict) else (data if isinstance(data, list) else [])
        if not policies:
            raise HTTPException(status_code=400, detail="JSON must contain a 'policies' array with at least one policy")
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=400, detail=f"Invalid JSON: {e}")
    try:
        from storage.database import get_database
        db = get_database()
        for p in policies:
            if not isinstance(p, dict):
                continue
            pid = p.get("id") or f"pol_upload_{uuid.uuid4().hex[:8]}"
            db.store_policy({
                "id": pid,
                "name": p.get("name", "Unnamed"),
                "department": p.get("department", "*"),
                "description": p.get("description", ""),
                "rules": p.get("rules", []),
                "severity": p.get("severity", "MEDIUM"),
                "action": p.get("action", "APPROVE"),
                "active": p.get("active", True),
            })
        return {"ok": True, "count": len(policies)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/departments-list")
def list_departments_options():
    """Simple list of department ids for policy form."""
    return [d["id"] for d in DEPARTMENTS] + ["*"]


@router.post("/test-prompt")
def test_prompt(body: TestPromptBody):
    """Run full governance pipeline without forwarding or storing."""
    prompt = body.prompt or ""
    department = body.department or "engineering"
    user_info = {"id": "test", "name": body.user_name, "department": department, "role": "User"}
    request_id = str(uuid.uuid4())

    detected_entities = detect_pii(prompt)
    matched_policies = _policy_engine.evaluate(prompt, department, detected_entities)
    risk_assessment = _risk_scorer.calculate(detected_entities, matched_policies, department, prompt)
    decision = _decision_engine.decide(risk_assessment, matched_policies, detected_entities, department)
    action = (decision.get("action") or "APPROVE").upper()
    sanitized_prompt = None
    redaction_map = None
    if action in ("REDACT", "TRANSFORM"):
        sanitized_prompt, redaction_map = _redactor.redact(prompt, detected_entities)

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
        processing_time_ms=0,
        target_model="gpt-4o-mini",
        forwarded=False,
        llm_response=None,
    )
    return {
        "request_id": request_id,
        "receipt": receipt,
        "decision": decision,
        "risk_assessment": risk_assessment,
        "detected_entities": detected_entities,
        "matched_policies": matched_policies,
        "sanitized_prompt": sanitized_prompt,
    }


@router.get("/models")
def list_models():
    """Available LLM models and provider availability."""
    return get_available_models()


@router.get("/departments")
def list_departments():
    """Departments with risk profiles."""
    try:
        from storage.database import get_database
        stats = get_database().get_dashboard_stats()
        dept_stats = stats.get("department_stats") or {}
    except Exception:
        dept_stats = {}
    out = []
    for d in DEPARTMENTS:
        ds = dept_stats.get(d["id"], {})
        out.append({
            **d,
            "policy_count": len(_policy_engine.get_policies_by_department(d["id"])),
            "total_decisions": ds.get("total", 0),
        })
    return out
