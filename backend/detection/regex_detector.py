"""Regex-based PII detector for structured patterns."""
import re
from typing import Literal

EntityType = Literal[
    "SSN",
    "EMAIL",
    "PHONE",
    "CREDIT_CARD",
    "IP_ADDRESS",
    "DOB",
    "PASSPORT",
    "FINANCIAL",
    "EMPLOYEE_ID",
    "API_KEY",
    "AADHAAR",
    "SECRET",  # password/secret value (e.g. KEY=value)
]


def _luhn_checksum(s: str) -> bool:
    """Basic Luhn check for digit string."""
    s = s.replace(" ", "").replace("-", "")
    if not s.isdigit() or len(s) < 13:
        return False
    total = 0
    for i, c in enumerate(reversed(s)):
        n = int(c)
        if i % 2 == 1:
            n *= 2
            if n > 9:
                n -= 9
        total += n
    return total % 10 == 0


def get_entity_severity(entity_type: str) -> int:
    """Return severity score 0-100 for entity type."""
    m = {
        "SSN": 100,
        "CREDIT_CARD": 95,
        "PASSPORT": 90,
        "DOB": 60,
        "PERSON": 40,
        "EMAIL": 35,
        "PHONE": 35,
        "FINANCIAL": 80,
        "IP_ADDRESS": 25,
        "EMPLOYEE_ID": 50,
        "LOCATION": 30,
        "ORGANIZATION": 25,
        "API_KEY": 95,
        "AADHAAR": 95,
        "SECRET": 98,
    }
    return m.get(entity_type.upper(), 50)


def detect_pii_regex(text: str) -> list[dict]:
    """Detect PII using regex patterns. Returns list of entity dicts sorted by start."""
    results: list[dict] = []
    seen_spans: set[tuple[int, int]] = set()

    # SSN: XXX-XX-XXXX
    for m in re.finditer(r"\b\d{3}-\d{2}-\d{4}\b", text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "SSN",
            "value": m.group(),
            "confidence": 0.95,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # Email
    email_pat = r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b"
    for m in re.finditer(email_pat, text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "EMAIL",
            "value": m.group(),
            "confidence": 0.99,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # Phone: XXX-XXX-XXXX, (XXX) XXX-XXXX, +1XXXXXXXXXX, Indian 10-digit
    phone_pats = [
        (r"\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b", 0.90),
        (r"\(\d{3}\)\s*\d{3}[-.\s]?\d{4}\b", 0.90),
        (r"\+1\s*\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b", 0.90),
        (r"\b[6-9]\d{9}\b", 0.85),  # Indian 10-digit mobile
    ]
    for pat, conf in phone_pats:
        for m in re.finditer(pat, text):
            s, e = m.start(), m.end()
            if (s, e) in seen_spans:
                continue
            seen_spans.add((s, e))
            results.append({
                "type": "PHONE",
                "value": m.group(),
                "confidence": conf,
                "detection_method": "REGEX",
                "start": s,
                "end": e,
            })

    # Credit card: 13-19 digits, optional spaces/dashes; Luhn if possible
    for m in re.finditer(r"\b([4-5]\d{3}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}|\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4})\b", text):
        raw = m.group().replace(" ", "").replace("-", "")
        if len(raw) < 13 or len(raw) > 19:
            continue
        conf = 0.92 if _luhn_checksum(raw) else 0.75
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "CREDIT_CARD",
            "value": m.group(),
            "confidence": conf,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })
    for m in re.finditer(r"\b3[47]\d{2}[-\s]?\d{6}[-\s]?\d{5}\b", text):
        raw = m.group().replace(" ", "").replace("-", "")
        conf = 0.92 if _luhn_checksum(raw) else 0.75
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "CREDIT_CARD",
            "value": m.group(),
            "confidence": conf,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # IPv4
    ip_pat = r"\b(?:(?:25[0-5]|2[0-4]\d|1?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|1?\d\d?)\b"
    for m in re.finditer(ip_pat, text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "IP_ADDRESS",
            "value": m.group(),
            "confidence": 0.85,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # DOB: MM/DD/YYYY, YYYY-MM-DD, Month DD, YYYY
    dob_pats = [
        (r"\b(?:0?[1-9]|1[0-2])/(?:0?[1-9]|[12]\d|3[01])/\d{4}\b", 0.70),
        (r"\b\d{4}-(?:0?[1-9]|1[0-2])-(?:0?[1-9]|[12]\d|3[01])\b", 0.70),
        (r"\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b", 0.70),
    ]
    for pat, conf in dob_pats:
        for m in re.finditer(pat, text, re.IGNORECASE):
            s, e = m.start(), m.end()
            if (s, e) in seen_spans:
                continue
            seen_spans.add((s, e))
            results.append({
                "type": "DOB",
                "value": m.group(),
                "confidence": conf,
                "detection_method": "REGEX",
                "start": s,
                "end": e,
            })

    # US Passport: 9 digits
    for m in re.finditer(r"\b\d{9}\b", text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "PASSPORT",
            "value": m.group(),
            "confidence": 0.60,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # Financial: $X,XXX.XX, $XM, $XB
    for m in re.finditer(r"\$\d{1,3}(?:,\d{3})*(?:\.\d{2})?\s*(?:M|B|K)?\b", text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "FINANCIAL",
            "value": m.group(),
            "confidence": 0.80,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })
    for m in re.finditer(r"\$\d+(?:\.\d{2})?\b", text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "FINANCIAL",
            "value": m.group(),
            "confidence": 0.80,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # Indian Rupee amounts: ₹18,40,000 (lakh format) or ₹1840000
    for m in re.finditer(r"₹[\d,]+(?:\.\d{2})?\b", text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "FINANCIAL",
            "value": m.group(),
            "confidence": 0.85,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # Aadhaar (Indian ID): 12 digits, optional spaces e.g. 7845 6123 9034
    for m in re.finditer(r"\b\d{4}\s?\d{4}\s?\d{4}\b", text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "AADHAAR",
            "value": m.group(),
            "confidence": 0.90,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # Employee ID: EMP-XXXX or EMP_XXXX
    for m in re.finditer(r"\bEMP[-_][A-Za-z0-9]+\b", text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "EMPLOYEE_ID",
            "value": m.group(),
            "confidence": 0.85,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # AWS Access Key ID (AKIA + 16 alphanumeric)
    for m in re.finditer(r"\bAKIA[A-Z0-9]{16}\b", text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "API_KEY",
            "value": m.group(),
            "confidence": 0.99,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # GitHub token (ghp_ + 10+ chars)
    for m in re.finditer(r"\bghp_[A-Za-z0-9]{10,}\b", text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "API_KEY",
            "value": m.group(),
            "confidence": 0.99,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # Env-style credentials: KEY=value — redact the value only
    _cred_key_pattern = re.compile(
        r"(?i)\b(PASSWORD|DB_PASSWORD|SECRET|API_TOKEN|API_SECRET|AWS_SECRET_ACCESS_KEY|AWS_ACCESS_KEY_ID)\s*=\s*([^\s\n]+)",
        re.IGNORECASE,
    )
    for m in _cred_key_pattern.finditer(text):
        val_start, val_end = m.start(2), m.end(2)
        if (val_start, val_end) in seen_spans:
            continue
        seen_spans.add((val_start, val_end))
        results.append({
            "type": "SECRET",
            "value": m.group(2),
            "confidence": 0.95,
            "detection_method": "REGEX",
            "start": val_start,
            "end": val_end,
        })

    # Password / secret in natural language: "password is x", "password: x", "passwd = x"
    _pwd_natural = re.compile(
        r"(?i)\b(?:password|passwd|pwd|secret|api[_-]?key)\s*(?::\s*|=\s*|is\s+)([^\s\n,;]+)",
        re.IGNORECASE,
    )
    for m in _pwd_natural.finditer(text):
        val_start, val_end = m.start(1), m.end(1)
        if (val_start, val_end) in seen_spans:
            continue
        seen_spans.add((val_start, val_end))
        results.append({
            "type": "SECRET",
            "value": m.group(1),
            "confidence": 0.90,
            "detection_method": "REGEX",
            "start": val_start,
            "end": val_end,
        })

    # API keys (simplified patterns)
    # Google-style key (e.g. Gemini): AIzaSy...
    for m in re.finditer(r"\bAIza[0-9A-Za-z_\-]{30,}\b", text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "API_KEY",
            "value": m.group(),
            "confidence": 0.99,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # Generic secret-looking tokens as a fallback
    for m in re.finditer(r"\b(?:sk-[A-Za-z0-9]{20,}|[A-Za-z0-9_\-]{32,})\b", text):
        s, e = m.start(), m.end()
        if (s, e) in seen_spans:
            continue
        seen_spans.add((s, e))
        results.append({
            "type": "API_KEY",
            "value": m.group(),
            "confidence": 0.9,
            "detection_method": "REGEX",
            "start": s,
            "end": e,
        })

    # Deduplicate overlapping: keep higher confidence
    results.sort(key=lambda x: x["start"])
    merged: list[dict] = []
    for r in results:
        s, e = r["start"], r["end"]
        overlapping = [m for m in merged if not (e <= m["start"] or m["end"] <= s)]
        if any(m["confidence"] >= r["confidence"] for m in overlapping):
            continue
        for m in overlapping:
            merged.remove(m)
        merged.append(r)
    merged.sort(key=lambda x: x["start"])
    return merged


if __name__ == "__main__":
    t1 = "Contact John at john@acme.com or 555-123-4567."
    print("Test 1:", detect_pii_regex(t1))
    t2 = "SSN: 342-65-8901 and card 4111-1111-1111-1111"
    print("Test 2:", detect_pii_regex(t2))
    t3 = "Employee EMP-4521 earned $145,000. DOB: 01/15/1985"
    print("Test 3:", detect_pii_regex(t3))
    print("Severity SSN:", get_entity_severity("SSN"))
