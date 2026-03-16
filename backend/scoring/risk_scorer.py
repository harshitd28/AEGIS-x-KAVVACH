"""Risk scoring engine."""
from detection.regex_detector import get_entity_severity

SEVERITY_MAP = {
    "SSN": 100, "CREDIT_CARD": 95, "PASSPORT": 90, "FINANCIAL": 80,
    "DOB": 60, "EMPLOYEE_ID": 50, "PERSON": 40, "EMAIL": 35, "PHONE": 35,
    "LOCATION": 30, "ORGANIZATION": 25, "IP_ADDRESS": 25,
}
POLICY_SEVERITY = {"LOW": 30, "MEDIUM": 60, "HIGH": 80, "CRITICAL": 100}
DEPT_RISK = {"hr": 70, "finance": 65, "legal": 60, "sales": 45, "engineering": 40, "marketing": 30}
MODEL_RISK = {"local": 10, "ollama": 10, "claude": 40, "anthropic": 40, "gpt": 50, "openai": 50}


class RiskScorer:
    def calculate(
        self,
        detected_entities: list[dict],
        matched_policies: list[dict],
        department: str,
        prompt: str,
        target_model: str = "gpt-4o",
    ) -> dict:
        """Compute overall risk score and breakdown."""
        entities = detected_entities or []
        policies = matched_policies or []
        model_lower = (target_model or "").lower()

        # 1. PII Severity (35%)
        if not entities:
            pii_raw = 0
        else:
            severities = [e.get("severity") or SEVERITY_MAP.get(e.get("type"), 50) for e in entities]
            max_sev = max(severities)
            pii_raw = min(100, max_sev + 5 * (len(entities) - 1))
        pii_weighted = pii_raw * 0.35

        # 2. Policy Violation (25%)
        if not policies:
            pol_raw = 0
        else:
            scores = [POLICY_SEVERITY.get((p.get("severity") or "LOW").upper(), 30) for p in policies]
            pol_raw = min(100, sum(scores) / len(scores) + 10 * (len(policies) - 1))
        pol_weighted = pol_raw * 0.25

        # 3. Context Risk (15%)
        ctx_raw = 0
        if len(prompt or "") > 500:
            ctx_raw += 15
        if "," in (prompt or "") and "\n" in (prompt or ""):
            ctx_raw += 20
        if "```" in (prompt or "") or (prompt or "").count("    ") > 3:
            ctx_raw += 10
        if len(set(e.get("type") for e in entities)) > 2:
            ctx_raw += 15
        if any(c in (prompt or "") for c in ["1.", "2.", "- ", "•"]):
            ctx_raw += 10
        ctx_raw = min(100, ctx_raw)
        ctx_weighted = ctx_raw * 0.15

        # 4. Department Risk (10%)
        dept_raw = DEPT_RISK.get(department.lower(), 35)
        dept_weighted = dept_raw * 0.10

        # 5. Volume Risk (10%)
        n = len(entities)
        if n == 0:
            vol_raw = 0
        elif n == 1:
            vol_raw = 10
        elif n <= 3:
            vol_raw = 30
        elif n <= 6:
            vol_raw = 60
        else:
            vol_raw = 90
        vol_weighted = vol_raw * 0.10

        # 6. Model Risk (5%)
        mod_raw = 70
        for k, v in MODEL_RISK.items():
            if k in model_lower:
                mod_raw = v
                break
        mod_weighted = mod_raw * 0.05

        overall = round(
            pii_weighted + pol_weighted + ctx_weighted + dept_weighted + vol_weighted + mod_weighted,
            1,
        )
        floor_override = False
        floor_reason = None
        if any(e.get("type") == "SSN" for e in entities):
            overall = max(overall, 90)
            floor_override = True
            floor_reason = "SSN detected"
        if any(e.get("type") == "CREDIT_CARD" for e in entities):
            overall = max(overall, 85)
            floor_override = True
            floor_reason = floor_reason or "Credit card detected"
        if any((e.get("type") or "").upper() in ("SECRET", "API_KEY") for e in entities):
            overall = max(overall, 85)
            floor_override = True
            floor_reason = floor_reason or "Credentials detected"
        if any((e.get("type") or "").upper() == "EMAIL" for e in entities) and overall < 40:
            overall = max(overall, 40)
            floor_override = True
            floor_reason = floor_reason or "Email detected"
        if len(entities) > 5:
            overall = max(overall, 80)
            floor_override = True
            floor_reason = floor_reason or "Entity count > 5"

        if overall <= 20:
            risk_level = "NONE"
        elif overall <= 40:
            risk_level = "LOW"
        elif overall <= 60:
            risk_level = "MEDIUM"
        elif overall <= 80:
            risk_level = "HIGH"
        else:
            risk_level = "CRITICAL"

        return {
            "overall_score": overall,
            "risk_level": risk_level,
            "breakdown": {
                "pii_severity": {"raw": pii_raw, "weighted": round(pii_weighted, 2)},
                "policy_violation": {"raw": pol_raw, "weighted": round(pol_weighted, 2)},
                "context_risk": {"raw": ctx_raw, "weighted": round(ctx_weighted, 2)},
                "department_risk": {"raw": dept_raw, "weighted": round(dept_weighted, 2)},
                "volume_risk": {"raw": vol_raw, "weighted": round(vol_weighted, 2)},
                "model_risk": {"raw": mod_raw, "weighted": round(mod_weighted, 2)},
            },
            "floor_override_applied": floor_override,
            "floor_override_reason": floor_reason,
        }


def get_risk_scorer() -> RiskScorer:
    return RiskScorer()


if __name__ == "__main__":
    rs = RiskScorer()
    print("LOW:", rs.calculate([], [], "engineering", "What is 2+2?"))
    print("MEDIUM:", rs.calculate(
        [{"type": "EMAIL", "severity": 35}],
        [{"severity": "MEDIUM"}],
        "sales",
        "Send email to user@example.com",
    ))
    print("CRITICAL:", rs.calculate(
        [{"type": "SSN", "severity": 100}],
        [{"severity": "CRITICAL"}],
        "hr",
        "Employee SSN 123-45-6789",
    ))
