"""Dashboard API routes."""
from fastapi import APIRouter, Query, Body
from pydantic import BaseModel

from storage.database import get_database

router = APIRouter(prefix="/api", tags=["dashboard"])
db = get_database()


class OverrideBody(BaseModel):
    action: str  # APPROVE | BLOCK
    reason: str | None = None


@router.get("/dashboard/stats")
def get_stats():
    """Overall dashboard statistics."""
    return db.get_dashboard_stats()


@router.get("/dashboard/recent")
def get_recent(limit: int = Query(50, ge=1, le=100)):
    """Recent decisions with prompt preview and rationale."""
    receipts = db.get_recent_decisions(limit=limit)
    out = []
    for r in receipts:
        rec = r if isinstance(r, dict) else {}
        meta = rec.get("audit_metadata") or {}
        risk = rec.get("risk_assessment") or {}
        dec = rec.get("decision") or {}
        user = rec.get("user") or {}
        pa = rec.get("prompt_analysis") or {}
        out.append({
            "id": rec.get("request_id"),
            "timestamp": rec.get("timestamp"),
            "user_name": user.get("name"),
            "department": user.get("department"),
            "decision_action": dec.get("action"),
            "rationale": dec.get("rationale"),
            "override_reason": rec.get("override_reason"),
            "risk_score": risk.get("overall_score"),
            "risk_level": risk.get("risk_level"),
            "entity_count": pa.get("entity_count", 0),
            "processing_time_ms": meta.get("processing_time_ms"),
            "prompt_preview": rec.get("prompt_preview", (rec.get("prompt_analysis") or {}).get("original_prompt_hash", ""))[:80],
        })
    return out


@router.get("/dashboard/heatmap")
def get_heatmap():
    """Department × risk category heatmap data."""
    return db.get_heatmap_data()


@router.get("/dashboard/timeline")
def get_timeline(days: int = Query(7, ge=1, le=30)):
    """Daily aggregated stats for trend chart."""
    stats = db.get_dashboard_stats()
    trend = (stats.get("recent_trend") or [])[-days:]
    return trend


@router.get("/decisions/{request_id}")
def get_decision(request_id: str):
    """Full decision detail including receipt."""
    rec = db.get_decision(request_id)
    if not rec:
        return {"error": "Not found"}
    return rec


@router.patch("/decisions/{request_id}")
def override_decision(request_id: str, body: OverrideBody = Body(...)):
    """Human override: set decision to APPROVE or BLOCK."""
    from fastapi import HTTPException
    if body.action not in ("APPROVE", "BLOCK"):
        raise HTTPException(status_code=400, detail="action must be APPROVE or BLOCK")
    ok = db.update_decision_override(request_id, body.action, body.reason)
    if not ok:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True, "action": body.action}


@router.get("/decisions")
def list_decisions(
    department: str | None = None,
    action: str | None = None,
    risk_level: str | None = None,
    entity_type: str | None = None,
    limit: int = Query(50, ge=1, le=100),
):
    """Filtered decision list. Use entity_type with department for heatmap drill-down."""
    if department and entity_type:
        receipts = db.get_decisions_by_department_and_entity_type(department, entity_type, limit=limit)
    elif department:
        receipts = db.get_decisions_by_department(department, limit=limit)
    else:
        receipts = db.get_recent_decisions(limit=limit)
    out = []
    for rec in receipts:
        dec = (rec.get("decision") or {}).get("action")
        risk = (rec.get("risk_assessment") or {}).get("risk_level")
        if action and dec != action:
            continue
        if risk_level and risk != risk_level:
            continue
        if entity_type and not department:
            ents = (rec.get("prompt_analysis") or {}).get("detected_entities") or []
            if not any((e.get("type") or "").upper() == (entity_type or "").upper() for e in ents):
                continue
        user = rec.get("user") or {}
        meta = rec.get("audit_metadata") or {}
        pa = rec.get("prompt_analysis") or {}
        out.append({
            "id": rec.get("request_id"),
            "timestamp": rec.get("timestamp"),
            "user_name": user.get("name"),
            "department": user.get("department"),
            "decision_action": dec,
            "rationale": (rec.get("decision") or {}).get("rationale"),
            "risk_score": (rec.get("risk_assessment") or {}).get("overall_score"),
            "risk_level": risk,
            "entity_count": pa.get("entity_count", 0),
            "processing_time_ms": meta.get("processing_time_ms"),
            "prompt_preview": rec.get("prompt_preview", "")[:80],
        })
    return out[:limit]


# ─── SSE + Heatmap endpoints ─────────────────────────────────────

@router.get("/dashboard/heatmap")
def get_heatmap():
    """Department x risk category heatmap data."""
    try:
        return db.get_heatmap_data()
    except Exception:
        return []


import asyncio
import json
from fastapi.responses import StreamingResponse


@router.get("/events/decisions")
async def stream_decisions():
    """Server-Sent Events stream for real-time decision updates."""
    async def generator():
        last_count = 0
        while True:
            try:
                stats = db.get_dashboard_stats()
                current_count = stats.get("total_requests", 0)
                if current_count != last_count:
                    recent = db.get_recent_decisions(limit=1)
                    if recent:
                        rec = recent[0]
                        user = (rec.get("user") or {})
                        event_data = {
                            "id": rec.get("request_id"),
                            "action": (rec.get("decision") or {}).get("action"),
                            "department": user.get("department"),
                            "risk_score": (rec.get("risk_assessment") or {}).get("overall_score"),
                            "timestamp": rec.get("timestamp"),
                        }
                        yield f"data: {json.dumps(event_data)}\n\n"
                    last_count = current_count
                yield ": ping\n\n"
            except Exception:
                yield ": error\n\n"
            await asyncio.sleep(2)

    return StreamingResponse(
        generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/api/policies")
def get_policies():
    """Return all configured policies."""
    try:
        import os, json as _json
        policy_path = os.path.join(os.path.dirname(__file__), "..", "policy", "policies.json")
        with open(policy_path) as f:
            return _json.load(f)
    except Exception:
        return []
