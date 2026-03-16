"""Hybrid PII detector — combines regex and NER."""
from detection.regex_detector import detect_pii_regex, get_entity_severity
from detection.ner_detector import detect_pii_ner


def _overlaps(a: dict, b: dict, slack: int = 5) -> bool:
    as_, ae = a["start"], a["end"]
    bs, be = b["start"], b["end"]
    return not (ae + slack <= bs or be + slack <= as_)


def detect_pii(text: str) -> list[dict]:
    """Run regex and NER; merge results (prefer higher confidence on overlap); add severity."""
    regex_ents = detect_pii_regex(text)
    ner_ents = detect_pii_ner(text)
    merged: list[dict] = []
    for r in regex_ents:
        merged.append({**r, "severity": get_entity_severity(r.get("type", ""))})
    for n in ner_ents:
        overlap = next(
            (m for m in merged if _overlaps(m, n) and m.get("value") == n.get("value")),
            None,
        )
        if overlap:
            if n["confidence"] > overlap.get("confidence", 0):
                overlap["confidence"] = n["confidence"]
                overlap["detection_method"] = "REGEX+NER"
            continue
        # Check overlap with different text: keep higher confidence
        same_span = next(
            (m for m in merged if _overlaps(m, n)),
            None,
        )
        if same_span:
            # Never let NER overwrite regex-detected credentials
            cred_types = ("API_KEY", "SECRET", "AWS_ACCESS_KEY")
            if same_span.get("type") in cred_types and same_span.get("confidence", 0) >= 0.85:
                continue
            if n["confidence"] <= same_span.get("confidence", 0):
                continue
            merged.remove(same_span)
        merged.append({**n, "severity": get_entity_severity(n.get("type", ""))})
    merged.sort(key=lambda x: x["start"])
    return merged


def get_detection_summary(entities: list[dict]) -> dict:
    """Return summary: total_entities, entity_types, max_severity, methods, sensitivity_level."""
    if not entities:
        return {
            "total_entities": 0,
            "entity_types": {},
            "max_severity": 0,
            "detection_methods_used": [],
            "sensitivity_level": "NONE",
        }
    types: dict[str, int] = {}
    for e in entities:
        t = e.get("type", "UNKNOWN")
        types[t] = types.get(t, 0) + 1
    max_sev = max((e.get("severity", 0) for e in entities), default=0)
    methods = list(set(m for e in entities for m in (e.get("detection_method") or "REGEX").split("+")))
    if max_sev >= 90:
        level = "CRITICAL"
    elif max_sev >= 70:
        level = "HIGH"
    elif max_sev >= 40:
        level = "MEDIUM"
    elif max_sev > 0:
        level = "LOW"
    else:
        level = "NONE"
    return {
        "total_entities": len(entities),
        "entity_types": types,
        "max_severity": max_sev,
        "detection_methods_used": methods,
        "sensitivity_level": level,
    }
