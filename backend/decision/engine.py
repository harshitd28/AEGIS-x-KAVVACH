"""Decision engine — decides APPROVE / REDACT / BLOCK / ESCALATE.

- APPROVE: No sensitive data; prompt forwarded as-is.
- REDACT: PII detected; sensitive data masked, sanitized prompt forwarded.
- BLOCK: Policy or risk prohibits; prompt not forwarded.
- ESCALATE: High volume/severity; held for human review, not forwarded.
(TRANSFORM is treated as REDACT: mask and forward.)
"""
from policy.engine import PolicyEngine

_policy_engine = PolicyEngine()
ACTION_ORDER = {"APPROVE": 0, "REDACT": 1, "BLOCK": 2, "ESCALATE": 3}


class DecisionEngine:
    def decide(
        self,
        risk_score: dict,
        matched_policies: list[dict],
        detected_entities: list[dict],
        department: str,
    ) -> dict:
        """Return decision with action, rationale, factors, remediation."""
        policy_action = _policy_engine.get_recommended_action(matched_policies)
        score_val = risk_score.get("overall_score", 0) or 0
        if score_val <= 30:
            score_based = "APPROVE"
        elif score_val <= 60:
            score_based = "REDACT"
        elif score_val <= 95:
            score_based = "BLOCK"
        else:
            score_based = "ESCALATE"
        # Normalize legacy TRANSFORM from policy to REDACT
        if policy_action == "TRANSFORM":
            policy_action = "REDACT"

        # Never send raw PII to the LLM: if we detected any entity, minimum action is REDACT
        final = max(
            [score_based, policy_action],
            key=lambda a: ACTION_ORDER.get(a, 0),
        )
        if final == "TRANSFORM":
            final = "REDACT"
        if (detected_entities or []) and final == "APPROVE":
            final = "REDACT"

        entities = detected_entities or []
        types_str = ", ".join(sorted(set(e.get("type", "") for e in entities))) or "—"
        n = len(entities)
        policy_names = [p.get("name", "") for p in (matched_policies or [])]
        first_policy = policy_names[0] if policy_names else ""

        factors = []
        if n:
            factors.append(f"{n} PII entities detected ({types_str})")
        for p in matched_policies or []:
            factors.append(f"{p.get('name', '')} policy matched ({p.get('severity', '')} severity)")
        factors.append(f"Risk score: {score_val}/100 ({risk_score.get('risk_level', 'NONE')})")

        conf = 1.0
        if entities:
            conf = sum(e.get("confidence", 0.5) for e in entities) / len(entities)

        rationale = self._rationale(final, department, n, types_str, first_policy)
        remediation = self._remediation(final, policy_names)
        alt = "REDACT" if final == "BLOCK" else ("APPROVE" if final == "REDACT" else None)
        if final == "ESCALATE":
            alt = "BLOCK"

        return {
            "action": final,
            "confidence": round(conf, 2),
            "rationale": rationale,
            "factors": factors,
            "alternative_considered": alt,
            "remediation_suggestion": remediation,
            "policy_references": policy_names,
            "score_based_action": score_based,
            "policy_based_action": policy_action,
        }

    def _rationale(self, action: str, department: str, n: int, types_str: str, policy_name: str) -> str:
        if action == "APPROVE":
            return f"No sensitive data detected. Prompt complies with all applicable policies for the {department} department."
        if action == "REDACT":
            return f"Detected {n} PII entities ({types_str}). {policy_name or 'Policy'} requires redaction. Sensitive data will be replaced with tokens before forwarding to the AI model."
        if action == "BLOCK":
            return f"Critical PII detected ({types_str}). {policy_name or 'Policy'} prohibits this data in AI prompts. Prompt was not forwarded to protect sensitive information."
        if action == "ESCALATE":
            return f"Bulk PII detected ({n} entities). This volume of sensitive data requires human review before processing."
        return "Governance decision applied."

    def _remediation(self, action: str, policy_names: list) -> str:
        if action == "BLOCK":
            if any("SSN" in str(p) for p in policy_names):
                return "Remove Social Security Numbers from your prompt. Refer to employees by role or anonymous identifier instead."
            if any("HR" in str(p) or "Employee" in str(p) for p in policy_names):
                return "Do not include employee names with salary or review information. Ask general HR policy questions instead."
            return "Remove sensitive identifiers and try again."
        if action == "REDACT":
            return "To avoid automatic redaction, rephrase without specific names, email addresses, or financial figures. Use generic references."
        return ""


def get_decision_engine() -> DecisionEngine:
    return DecisionEngine()
