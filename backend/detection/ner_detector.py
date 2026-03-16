"""NER-based PII detector using Microsoft Presidio."""
import logging

logger = logging.getLogger(__name__)

# Presidio entity type -> our type
TYPE_MAP = {
    "US_SSN": "SSN",
    "EMAIL_ADDRESS": "EMAIL",
    "PHONE_NUMBER": "PHONE",
    "CREDIT_CARD": "CREDIT_CARD",
    "PERSON": "PERSON",
    "LOCATION": "LOCATION",
    "ORGANIZATION": "ORGANIZATION",
    "MEDICAL_LICENSE": "MEDICAL",
    "DATE_TIME": "DATE",
    "NRP": "NRP",
}

_analyzer = None


def _get_analyzer():
    """Singleton AnalyzerEngine."""
    global _analyzer
    if _analyzer is None:
        from presidio_analyzer import AnalyzerEngine
        _analyzer = AnalyzerEngine()
    return _analyzer


def detect_pii_ner(text: str) -> list[dict]:
    """Detect PII using Presidio NER. Returns list of entity dicts."""
    try:
        analyzer = _get_analyzer()
    except ImportError:
        logger.warning("Presidio/spaCy not installed; NER detection disabled.")
        return []
    except Exception as e:
        logger.warning("Presidio AnalyzerEngine init failed: %s", e)
        return []

    entity_types = [
        "PERSON", "LOCATION", "ORGANIZATION", "EMAIL_ADDRESS", "PHONE_NUMBER",
        "CREDIT_CARD", "US_SSN", "MEDICAL_LICENSE", "DATE_TIME", "NRP",
    ]
    min_confidence = 0.4

    try:
        results = analyzer.analyze(
            text=text,
            language="en",
            entities=entity_types,
        )
    except Exception as e:
        logger.warning("Presidio analyze failed: %s", e)
        return []

    out: list[dict] = []
    for r in results:
        score = getattr(r, "score", None) or getattr(r, "confidence", 0.5)
        if score < min_confidence:
            continue
        our_type = TYPE_MAP.get(r.entity_type, r.entity_type)
        if our_type == "DATE_TIME":
            our_type = "DATE"
        out.append({
            "type": our_type,
            "value": text[r.start : r.end],
            "confidence": float(score),
            "detection_method": "NER",
            "start": r.start,
            "end": r.end,
        })
    out.sort(key=lambda x: x["start"])
    return out


if __name__ == "__main__":
    t = "John Smith from Acme Corp contacted support. Email: john@acme.com"
    print("NER test:", detect_pii_ner(t))
