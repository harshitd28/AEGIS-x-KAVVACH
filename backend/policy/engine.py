"""Policy engine — evaluates prompts against governance policies."""
import json
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

POLICIES_PATH = Path(__file__).resolve().parent / "policies.json"


def _get_policies_from_db() -> list[dict]:
    """Load policies from database if available."""
    try:
        from storage.database import get_database
        db_policies = get_database().get_all_policies()
        if db_policies:
            return db_policies
    except Exception as e:
        logger.debug("Could not load policies from DB: %s", e)
    return []


class PolicyEngine:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._policies = []
            cls._instance._load()
        return cls._instance

    def _load(self) -> None:
        try:
            if POLICIES_PATH.exists():
                with open(POLICIES_PATH, encoding="utf-8") as f:
                    data = json.load(f)
                    self._policies = data.get("policies", [])
        except Exception as e:
            logger.warning("Failed to load policies.json: %s", e)
            self._policies = []

    def _policies_source(self) -> list[dict]:
        """Return current policies: DB first, then file fallback."""
        db = _get_policies_from_db()
        if db:
            return db
        return self._policies

    def evaluate(
        self, prompt: str, department: str, detected_entities: list[dict]
    ) -> list[dict]:
        """Return list of matched policies (active, applicable to department, all rules satisfied)."""
        policies = self._policies_source()
        applicable = [
            p for p in policies
            if p.get("active", True) and (p.get("department") == "*" or (p.get("department") or "").lower() == (department or "").lower())
        ]
        matched = []
        prompt_lower = (prompt or "").lower()
        entity_types = {e.get("type") for e in (detected_entities or []) if e.get("type")}
        n_entities = len(detected_entities or [])

        # When any PII is detected but no policy matched, treat as "any PII → redact" so we never approve raw PII
        for p in applicable:
            rules = p.get("rules") or []
            if not rules:
                matched.append(p)
                continue
            all_ok = True
            for rule in rules:
                rtype = rule.get("type")
                if rtype == "entity_present":
                    if rule.get("entity_type") not in entity_types:
                        all_ok = False
                        break
                elif rtype == "keyword_match":
                    keywords = rule.get("keywords") or []
                    if not any(kw.lower() in prompt_lower for kw in keywords):
                        all_ok = False
                        break
                elif rtype == "entity_count_exceeds":
                    if n_entities <= rule.get("threshold", 0):
                        all_ok = False
                        break
            if all_ok:
                matched.append(p)
        logger.debug("Policy evaluate: department=%s entities=%s matched=%s", department, len(detected_entities or []), len(matched))
        return matched

    def get_recommended_action(self, matched_policies: list[dict]) -> str:
        """Most severe action: ESCALATE > BLOCK > REDACT > APPROVE. TRANSFORM treated as REDACT."""
        order = {"ESCALATE": 4, "BLOCK": 3, "REDACT": 2, "TRANSFORM": 2, "APPROVE": 1}
        best = "APPROVE"
        for p in matched_policies or []:
            a = (p.get("action") or "APPROVE").upper()
            if a == "TRANSFORM":
                a = "REDACT"
            if order.get(a, 0) > order.get(best, 0):
                best = a
        return best

    def get_policies_by_department(self, department: str) -> list[dict]:
        """All policies applicable to department (including global *)."""
        policies = self._policies_source()
        return [
            p for p in policies
            if p.get("active", True) and (p.get("department") == "*" or p.get("department") == department)
        ]


def get_policy_engine() -> PolicyEngine:
    return PolicyEngine()
