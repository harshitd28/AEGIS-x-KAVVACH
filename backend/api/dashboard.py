"""Dashboard API routes."""
from fastapi import APIRouter, Query

from storage.database import get_database

router = APIRouter(prefix="/api", tags=["dashboard"])
db = get_database()


@router.get("/dashboard/stats")
def get_stats():
    """Overall dashboard statistics."""
    return db.get_dashboard_stats()


@router.get("/dashboard/recent")
def get_recent(limit: int = Query(50, ge=1, le=100)):
    """Recent decisions with prompt preview."""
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


@router.get("/decisions")
def list_decisions(
    department: str | None = None,
    action: str | None = None,
    risk_level: str | None = None,
    limit: int = Query(50, ge=1, le=100),
):
    """Filtered decision list."""
    if department:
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
        user = rec.get("user") or {}
        meta = rec.get("audit_metadata") or {}
        pa = rec.get("prompt_analysis") or {}
        out.append({
            "id": rec.get("request_id"),
            "timestamp": rec.get("timestamp"),
            "user_name": user.get("name"),
            "department": user.get("department"),
            "decision_action": dec,
            "risk_score": (rec.get("risk_assessment") or {}).get("overall_score"),
            "risk_level": risk,
            "entity_count": pa.get("entity_count", 0),
            "processing_time_ms": meta.get("processing_time_ms"),
            "prompt_preview": rec.get("prompt_preview", "")[:80],
        })
    return out[:limit]
