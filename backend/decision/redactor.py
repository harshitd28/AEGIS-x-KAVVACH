"""Smart redaction engine — replace PII with typed tokens."""
from collections import defaultdict


class Redactor:
    def redact(self, text: str, entities: list[dict]) -> tuple[str, dict]:
        """Return (sanitized_text, redaction_map). Map keys are tokens; values have original_type only."""
        if not entities:
            return text, {}
        sorted_ents = sorted(entities, key=lambda e: e.get("start", 0), reverse=True)
        counters: dict[str, int] = defaultdict(int)
        redaction_map: dict = {}
        result = text
        for e in sorted_ents:
            etype = (e.get("type") or "REDACTED").upper()
            start = e.get("start", 0)
            end = e.get("end", 0)
            if start >= end:
                continue
            if etype == "PERSON":
                counters["PERSON"] += 1
                token = f"[PERSON_{counters['PERSON']}]"
            elif etype == "EMAIL":
                counters["EMAIL"] += 1
                token = f"[EMAIL_{counters['EMAIL']}]"
            elif etype == "PHONE":
                counters["PHONE"] += 1
                token = f"[PHONE_{counters['PHONE']}]"
            elif etype == "SSN":
                counters["SSN"] += 1
                token = f"[REDACTED_SSN_{counters['SSN']}]"
            elif etype == "CREDIT_CARD":
                counters["CREDIT_CARD"] += 1
                token = f"[REDACTED_CC_{counters['CREDIT_CARD']}]"
            elif etype == "FINANCIAL":
                counters["FINANCIAL"] += 1
                token = f"[AMOUNT_{counters['FINANCIAL']}]"
            elif etype == "LOCATION":
                counters["LOCATION"] += 1
                token = f"[LOCATION_{counters['LOCATION']}]"
            elif etype == "ORGANIZATION":
                counters["ORG"] += 1
                token = f"[ORG_{counters['ORG']}]"
            elif etype in ("DATE", "DOB"):
                counters["DATE"] += 1
                token = f"[DATE_{counters['DATE']}]"
            elif etype == "AADHAAR":
                counters["AADHAAR"] += 1
                token = f"[REDACTED_AADHAAR_{counters['AADHAAR']}]"
            elif etype == "API_KEY":
                counters["API_KEY"] += 1
                token = f"[REDACTED_API_KEY_{counters['API_KEY']}]"
            elif etype == "SECRET":
                counters["SECRET"] += 1
                token = f"[REDACTED_SECRET_{counters['SECRET']}]"
            elif etype == "EMPLOYEE_ID":
                counters["EMPLOYEE_ID"] += 1
                token = f"[EMPLOYEE_ID_{counters['EMPLOYEE_ID']}]"
            else:
                counters["REDACTED"] += 1
                token = f"[REDACTED_{counters['REDACTED']}]"
            redaction_map[token] = {"original_type": etype, "entity_index": len(redaction_map)}
            result = result[:start] + token + result[end:]
        return result, redaction_map

    def reconstruct(
        self,
        response_text: str,
        original_text: str,
        entities: list[dict],
        redaction_map: dict,
    ) -> str:
        """Replace tokens in response with originals from text. Simplified: token -> type only, no value stored."""
        out = response_text
        for token, info in (redaction_map or {}).items():
            if token in out and entities and info.get("entity_index") is not None:
                idx = info["entity_index"]
                if 0 <= idx < len(entities):
                    out = out.replace(token, entities[idx].get("value", token), 1)
        return out

    def get_redaction_summary(self, entities: list[dict], redaction_map: dict) -> dict:
        """Return summary of redaction."""
        if not redaction_map:
            return {
                "entities_redacted": 0,
                "entity_types_redacted": [],
                "redaction_tokens": [],
                "sample_before": "",
                "sample_after": "",
            }
        types = list(set(v.get("original_type", "") for v in redaction_map.values() if v))
        return {
            "entities_redacted": len(redaction_map),
            "entity_types_redacted": types,
            "redaction_tokens": list(redaction_map.keys()),
            "sample_before": "",
            "sample_after": "",
        }


def get_redactor() -> Redactor:
    return Redactor()
