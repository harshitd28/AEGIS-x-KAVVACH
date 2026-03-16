"""Decision receipt generator."""
import hashlib
import uuid
from datetime import datetime, timezone

from detection.hybrid_detector import get_detection_summary


def _mask_preview(value: str) -> str:
    if not value or len(value) <= 3:
        return "***"
    return value[:3] + "***"


class ReceiptGenerator:
    def generate(
        self,
        request_id: str,
        user_info: dict,
        original_prompt: str,
        sanitized_prompt: str | None,
        detected_entities: list[dict],
        matched_policies: list[dict],
        risk_assessment: dict,
        decision: dict,
        redaction_map: dict | None,
        processing_time_ms: int,
        target_model: str,
        forwarded: bool,
        llm_response: str | None,
    ) -> dict:
        """Build full receipt dict."""
        now = datetime.now(timezone.utc)
        ts = now.isoformat()
        rid = f"rcpt_{now.strftime('%Y%m%d%H%M%S')}_{uuid.uuid4().hex[:6]}"
        prompt_hash = hashlib.sha256((original_prompt or "").encode()).hexdigest()
        summary = get_detection_summary(detected_entities or [])

        entity_list = [
            {
                "type": e.get("type", ""),
                "value_preview": _mask_preview(e.get("value", "")),
                "confidence": e.get("confidence", 0),
                "detection_method": e.get("detection_method", ""),
                "severity": e.get("severity", 0),
            }
            for e in (detected_entities or [])
        ]

        policies_checked = 0
        try:
            from policy.engine import PolicyEngine
            pe = PolicyEngine()
            dept = (user_info or {}).get("department", "")
            policies_checked = len(pe.get_policies_by_department(dept))
        except Exception:
            pass

        policy_matched_list = [
            {
                "policy_id": p.get("id", ""),
                "policy_name": p.get("name", ""),
                "department_scope": p.get("department", ""),
                "severity": p.get("severity", ""),
                "recommended_action": p.get("action", ""),
                "description": p.get("description", ""),
            }
            for p in (matched_policies or [])
        ]

        if matched_policies:
            compliance = "VIOLATION_DETECTED" if any(
                (p.get("action") or "").upper() in ("BLOCK", "ESCALATE") for p in matched_policies
            ) else "REVIEW_REQUIRED"
        else:
            compliance = "COMPLIANT"

        redaction_details = None
        if redaction_map:
            redaction_details = {
                "applied": True,
                "entities_redacted": len(redaction_map),
                "redaction_tokens": list(redaction_map.keys()),
                "reversible": True,
            }

        return {
            "receipt_id": rid,
            "request_id": request_id,
            "timestamp": ts,
            "governance_version": "AEGIS v1.0.0",
            "user": user_info or {},
            "prompt_analysis": {
                "original_prompt_hash": prompt_hash,
                "character_count": len(original_prompt or ""),
                "word_count": len((original_prompt or "").split()),
                "detected_entities": entity_list,
                "entity_count": summary.get("total_entities", 0),
                "sensitivity_level": summary.get("sensitivity_level", "NONE"),
            },
            "policy_evaluation": {
                "policies_checked": policies_checked,
                "policies_matched": policy_matched_list,
                "compliance_status": compliance,
            },
            "risk_assessment": risk_assessment,
            "decision": decision,
            "redaction_details": redaction_details,
            "audit_metadata": {
                "processing_time_ms": processing_time_ms,
                "detection_methods_used": summary.get("detection_methods_used", []),
                "policy_engine_version": "1.0.0",
                "target_model": target_model,
                "forwarded": forwarded,
                "response_received": bool(llm_response),
                "aegis_node": "aegis-proxy-01",
            },
        }

    def generate_human_readable(self, receipt: dict) -> str:
        """Plain-text formatted receipt."""
        dec = receipt.get("decision") or {}
        action = dec.get("action", "APPROVE")
        risk = receipt.get("risk_assessment") or {}
        score = risk.get("overall_score", 0)
        level = risk.get("risk_level", "NONE")
        user = receipt.get("user") or {}
        ts = receipt.get("timestamp", "")
        ents = (receipt.get("prompt_analysis") or {}).get("detected_entities") or []
        policies = (receipt.get("policy_evaluation") or {}).get("policies_matched") or []
        redact = receipt.get("redaction_details") or {}
        audit = receipt.get("audit_metadata") or {}
        lines = [
            "═══════════════════════════════════════════════",
            "  AEGIS GOVERNANCE DECISION RECEIPT",
            f"  Receipt: {receipt.get('receipt_id', '')}",
            "═══════════════════════════════════════════════",
            "",
            f"  Decision: {action}",
            f"  Risk Score: {score}/100 ({level})",
            "",
            f"  User: {user.get('name', '')} ({user.get('department', '')} Department)",
            f"  Time: {ts}",
            "",
            "  Detected Entities:",
        ]
        for e in ents:
            lines.append(f"  • {e.get('type', '')} (confidence: {e.get('confidence', 0)}) — \"{e.get('value_preview', '')}\"")
        if not ents:
            lines.append("  (none)")
        lines.extend(["", "  Policies Matched:"])
        for p in policies:
            lines.append(f"  • {p.get('policy_name', '')} ({p.get('severity', '')})")
        if not policies:
            lines.append("  (none)")
        lines.extend([
            "",
            "  Action Taken:",
        ])
        if redact.get("applied"):
            lines.append(f"  {redact.get('entities_redacted', 0)} entities redacted with reversible tokens.")
            lines.append(f"  Sanitized prompt forwarded to {audit.get('target_model', '')}.")
        else:
            lines.append(f"  Forwarded: {audit.get('forwarded', False)}")
        if dec.get("remediation_suggestion"):
            lines.extend(["", "  Remediation:", "  " + dec.get("remediation_suggestion", "").replace("\n", "\n  ")])
        lines.extend([
            "",
            f"  Processing Time: {audit.get('processing_time_ms', 0)}ms",
            "═══════════════════════════════════════════════",
        ])
        return "\n".join(lines)


def get_receipt_generator() -> ReceiptGenerator:
    return ReceiptGenerator()
