"""SQLite database layer for decisions and policies."""
import json
import logging
import sqlite3
from pathlib import Path

logger = logging.getLogger(__name__)
DB_PATH = Path(__file__).resolve().parent.parent / "aegis.db"


class Database:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._init_db()
        return cls._instance

    def _conn(self) -> sqlite3.Connection:
        return sqlite3.connect(DB_PATH)

    def _init_db(self) -> None:
        try:
            with self._conn() as c:
                c.executescript("""
                    CREATE TABLE IF NOT EXISTS decisions (
                        id TEXT PRIMARY KEY,
                        request_id TEXT UNIQUE NOT NULL,
                        timestamp TEXT NOT NULL,
                        user_id TEXT NOT NULL,
                        user_name TEXT NOT NULL,
                        department TEXT NOT NULL,
                        target_model TEXT,
                        original_prompt TEXT,
                        sanitized_prompt TEXT,
                        detected_entities TEXT,
                        policies_matched TEXT,
                        risk_score REAL,
                        risk_level TEXT,
                        risk_breakdown TEXT,
                        decision_action TEXT NOT NULL,
                        decision_rationale TEXT,
                        confidence REAL,
                        receipt TEXT,
                        response_preview TEXT,
                        processing_time_ms INTEGER,
                        forwarded INTEGER DEFAULT 0
                    );
                    CREATE TABLE IF NOT EXISTS policies (
                        id TEXT PRIMARY KEY,
                        name TEXT NOT NULL,
                        department TEXT NOT NULL,
                        description TEXT,
                        rules TEXT,
                        severity TEXT,
                        action TEXT,
                        active INTEGER DEFAULT 1,
                        created_at TEXT DEFAULT CURRENT_TIMESTAMP
                    );
                    CREATE TABLE IF NOT EXISTS dashboard_stats (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        date TEXT NOT NULL,
                        total_requests INTEGER DEFAULT 0,
                        approved INTEGER DEFAULT 0,
                        redacted INTEGER DEFAULT 0,
                        blocked INTEGER DEFAULT 0,
                        escalated INTEGER DEFAULT 0,
                        transformed INTEGER DEFAULT 0,
                        avg_risk_score REAL DEFAULT 0,
                        top_entity_type TEXT,
                        department TEXT
                    );
                """)
                for col, typ in [
                    ("override_action", "TEXT"),
                    ("override_reason", "TEXT"),
                    ("override_at", "TEXT"),
                ]:
                    try:
                        c.execute(f"ALTER TABLE decisions ADD COLUMN {col} {typ}")
                    except sqlite3.OperationalError:
                        pass
        except Exception as e:
            logger.warning("DB init: %s", e)

    def store_decision(self, decision_data: dict) -> None:
        try:
            receipt = decision_data.get("receipt") or {}
            user = receipt.get("user") or decision_data.get("user_info") or {}
            decision = decision_data.get("decision") or {}
            risk = decision_data.get("risk_assessment") or {}
            id_ = receipt.get("request_id") or decision_data.get("request_id") or ""
            if not id_:
                return
            prompt_preview = (decision_data.get("prompt_preview") or "")[:500]
            response_preview = (decision_data.get("response_preview") or "")[:200]
            with self._conn() as c:
                c.execute(
                    """
                    INSERT OR REPLACE INTO decisions (
                        id, request_id, timestamp, user_id, user_name, department,
                        target_model, original_prompt, sanitized_prompt,
                        detected_entities, policies_matched, risk_score, risk_level,
                        risk_breakdown, decision_action, decision_rationale,
                        confidence, receipt, response_preview, processing_time_ms, forwarded
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        id_,
                        id_,
                        receipt.get("timestamp", ""),
                        user.get("id", ""),
                        user.get("name", ""),
                        user.get("department", ""),
                        (receipt.get("audit_metadata") or {}).get("target_model"),
                        prompt_preview,
                        None,
                        json.dumps(receipt.get("prompt_analysis") or {}),
                        json.dumps(receipt.get("policy_evaluation") or {}),
                        risk.get("overall_score"),
                        risk.get("risk_level"),
                        json.dumps(risk.get("breakdown") or {}),
                        decision.get("action", ""),
                        decision.get("rationale"),
                        decision.get("confidence"),
                        json.dumps(receipt),
                        response_preview,
                        (receipt.get("audit_metadata") or {}).get("processing_time_ms"),
                        1 if decision_data.get("forwarded") else 0,
                    ),
                )
        except Exception as e:
            logger.warning("store_decision: %s", e)

    def update_decision_override(self, request_id: str, action: str, reason: str | None = None) -> bool:
        """Set human override for a decision. action must be APPROVE or BLOCK. Returns True if updated."""
        if action not in ("APPROVE", "BLOCK"):
            return False
        try:
            from datetime import datetime, timezone
            with self._conn() as c:
                cur = c.execute(
                    "UPDATE decisions SET override_action = ?, override_reason = ?, override_at = ? WHERE request_id = ?",
                    (action, reason or "", datetime.now(timezone.utc).isoformat(), request_id),
                )
                return cur.rowcount > 0
        except Exception as e:
            logger.warning("update_decision_override: %s", e)
        return False

    def get_decision(self, request_id: str) -> dict | None:
        try:
            with self._conn() as c:
                row = c.execute(
                    "SELECT receipt, original_prompt, override_action, override_reason, override_at FROM decisions WHERE request_id = ?",
                    (request_id,),
                ).fetchone()
                if row:
                    rec = json.loads(row[0])
                    if row[2]:  # override_action
                        if "decision" not in rec:
                            rec["decision"] = {}
                        rec["decision"] = {**(rec.get("decision") or {}), "action": row[2], "override_reason": row[3], "override_at": row[4]}
                    rec["original_prompt"] = row[1] or ""
                    return rec
        except Exception as e:
            logger.warning("get_decision: %s", e)
        return None

    def get_recent_decisions(self, limit: int = 50) -> list[dict]:
        try:
            with self._conn() as c:
                rows = c.execute(
                    """SELECT receipt, original_prompt, override_action, override_reason FROM decisions
                       ORDER BY timestamp DESC LIMIT ?""",
                    (limit,),
                ).fetchall()
                out = []
                for row in rows:
                    r = json.loads(row[0])
                    r["prompt_preview"] = (row[1] or "")[:80] if row[1] else ""
                    if row[2]:
                        r["override_action"] = row[2]
                        r["override_reason"] = row[3]
                        if "decision" not in r:
                            r["decision"] = {}
                        r["decision"] = {**(r.get("decision") or {}), "action": row[2]}
                    out.append(r)
                return out
        except Exception as e:
            logger.warning("get_recent_decisions: %s", e)
        return []

    def get_decisions_by_department(self, department: str, limit: int = 50) -> list[dict]:
        try:
            with self._conn() as c:
                rows = c.execute(
                    """SELECT receipt, original_prompt, override_action, override_reason FROM decisions WHERE department = ?
                       ORDER BY timestamp DESC LIMIT ?""",
                    (department, limit),
                ).fetchall()
                out = []
                for row in rows:
                    r = json.loads(row[0])
                    r["prompt_preview"] = (row[1] or "")[:80] if row[1] else ""
                    if row[2]:
                        r["override_action"] = row[2]
                        r["override_reason"] = row[3]
                        if "decision" not in r:
                            r["decision"] = {}
                        r["decision"] = {**(r.get("decision") or {}), "action": row[2]}
                    out.append(r)
                return out
        except Exception as e:
            logger.warning("get_decisions_by_department: %s", e)
        return []

    def get_decisions_by_department_and_entity_type(
        self, department: str, entity_type: str, limit: int = 50
    ) -> list[dict]:
        """Decisions for department where at least one detected entity has type entity_type."""
        try:
            with self._conn() as c:
                rows = c.execute(
                    """SELECT receipt, original_prompt, override_action, override_reason FROM decisions WHERE department = ?
                       ORDER BY timestamp DESC LIMIT ?""",
                    (department, min(limit * 3, 300)),
                ).fetchall()
                out = []
                for row in rows:
                    r = json.loads(row[0])
                    ents = (r.get("prompt_analysis") or {}).get("detected_entities") or []
                    if not any((e.get("type") or "").upper() == (entity_type or "").upper() for e in ents):
                        continue
                    r["prompt_preview"] = (row[1] or "")[:80] if row[1] else ""
                    if row[2]:
                        r["override_action"] = row[2]
                        r["override_reason"] = row[3]
                        if "decision" not in r:
                            r["decision"] = {}
                        r["decision"] = {**(r.get("decision") or {}), "action": row[2]}
                    out.append(r)
                    if len(out) >= limit:
                        break
                return out
        except Exception as e:
            logger.warning("get_decisions_by_department_and_entity_type: %s", e)
        return []

    def get_dashboard_stats(self) -> dict:
        try:
            with self._conn() as c:
                total = c.execute("SELECT COUNT(*) FROM decisions").fetchone()[0]
                rows = c.execute(
                    "SELECT decision_action, risk_score, department, receipt FROM decisions"
                ).fetchall()
                dist = {"APPROVE": 0, "REDACT": 0, "BLOCK": 0, "ESCALATE": 0, "TRANSFORM": 0}
                risk_dist = {"NONE": 0, "LOW": 0, "MEDIUM": 0, "HIGH": 0, "CRITICAL": 0}
                dept_stats: dict = {}
                entity_dist: dict = {}
                for row in rows:
                    action = (row[0] or "APPROVE").upper()
                    dist[action] = dist.get(action, 0) + 1
                    rec = json.loads(row[3]) if row[3] else {}
                    rl = (rec.get("risk_assessment") or {}).get("risk_level", "NONE")
                    risk_dist[rl] = risk_dist.get(rl, 0) + 1
                    dept = row[2] or "other"
                    if dept not in dept_stats:
                        dept_stats[dept] = {"total": 0, "avg_risk": 0, "blocked": 0}
                    dept_stats[dept]["total"] += 1
                    dept_stats[dept]["avg_risk"] = (dept_stats[dept]["avg_risk"] * (dept_stats[dept]["total"] - 1) + (row[1] or 0)) / dept_stats[dept]["total"]
                    if action == "BLOCK":
                        dept_stats[dept]["blocked"] = dept_stats[dept].get("blocked", 0) + 1
                    for e in (rec.get("prompt_analysis") or {}).get("detected_entities") or []:
                        t = e.get("type", "UNKNOWN")
                        entity_dist[t] = entity_dist.get(t, 0) + 1
                avg_score = (sum(r[1] or 0 for r in rows) / total) if total else 0
                recent = []
                if rows:
                    from datetime import datetime, timedelta, timezone
                    for i in range(7):
                        d = (datetime.now(timezone.utc) - timedelta(days=i)).strftime("%Y-%m-%d")
                        count = c.execute("SELECT COUNT(*) FROM decisions WHERE date(timestamp) = ?", (d,)).fetchone()[0]
                        avg = c.execute("SELECT AVG(risk_score) FROM decisions WHERE date(timestamp) = ?", (d,)).fetchone()[0] or 0
                        recent.append({"date": d, "count": count, "avg_risk": round(avg, 1)})
                return {
                    "total_requests": total,
                    "decision_distribution": dist,
                    "avg_risk_score": round(avg_score, 1),
                    "department_stats": dept_stats,
                    "entity_type_distribution": entity_dist,
                    "risk_level_distribution": risk_dist,
                    "recent_trend": list(reversed(recent[-7:])),
                }
        except Exception as e:
            logger.warning("get_dashboard_stats: %s", e)
        return {
            "total_requests": 0,
            "decision_distribution": {},
            "avg_risk_score": 0,
            "department_stats": {},
            "entity_type_distribution": {},
            "risk_level_distribution": {},
            "recent_trend": [],
        }

    def get_heatmap_data(self) -> list[dict]:
        try:
            with self._conn() as c:
                rows = c.execute("SELECT department, receipt FROM decisions").fetchall()
                out: list[dict] = []
                for row in rows:
                    rec = json.loads(row[1]) if row[1] else {}
                    dept = row[0] or ""
                    ents = (rec.get("prompt_analysis") or {}).get("detected_entities") or []
                    for e in ents:
                        t = e.get("type", "PII")
                        out.append({"department": dept, "risk_category": t, "count": 1, "avg_severity": e.get("severity", 50)})
                # Aggregate
                agg: dict[tuple, list] = {}
                for o in out:
                    k = (o["department"], o["risk_category"])
                    if k not in agg:
                        agg[k] = []
                    agg[k].append(o["avg_severity"])
                return [
                    {"department": k[0], "risk_category": k[1], "count": len(v), "avg_severity": round(sum(v) / len(v), 1)}
                    for k, v in agg.items()
                ]
        except Exception as e:
            logger.warning("get_heatmap_data: %s", e)
        return []

    def store_policy(self, policy: dict) -> None:
        try:
            with self._conn() as c:
                c.execute(
                    """INSERT OR REPLACE INTO policies (id, name, department, description, rules, severity, action, active)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                    (
                        policy.get("id"),
                        policy.get("name"),
                        policy.get("department"),
                        policy.get("description"),
                        json.dumps(policy.get("rules") or []),
                        policy.get("severity"),
                        policy.get("action"),
                        1 if policy.get("active", True) else 0,
                    ),
                )
        except Exception as e:
            logger.warning("store_policy: %s", e)

    def get_all_policies(self) -> list[dict]:
        try:
            with self._conn() as c:
                rows = c.execute("SELECT id, name, department, description, rules, severity, action, active FROM policies").fetchall()
                return [
                    {
                        "id": r[0], "name": r[1], "department": r[2], "description": r[3],
                        "rules": json.loads(r[4]) if r[4] else [], "severity": r[5], "action": r[6], "active": bool(r[7]),
                    }
                    for r in rows
                ]
        except Exception as e:
            logger.warning("get_all_policies: %s", e)
        return []

    def delete_policy(self, policy_id: str) -> bool:
        """Remove a policy by id. Returns True if deleted."""
        try:
            with self._conn() as c:
                cur = c.execute("DELETE FROM policies WHERE id = ?", (policy_id,))
                return cur.rowcount > 0
        except Exception as e:
            logger.warning("delete_policy: %s", e)
        return False


def get_database() -> Database:
    return Database()
