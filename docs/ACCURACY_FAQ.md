# How accurate is AEGIS? How did you calculate that?

Use this when judges or investors ask about accuracy and methodology.

---

## 1. What “accuracy” means in AEGIS

Accuracy can mean different things:

| Aspect | What it is | How it’s determined today |
|--------|------------|----------------------------|
| **PII detection** | Correctly identifying PII (SSN, email, name, etc.) and not flagging non-PII | Rule-based (regex + NER). No single “X%” number unless you run an evaluation (see below). |
| **Policy / decision** | Making the right governance action (approve / redact / block) per your policies | Deterministic: policies are rules; the engine applies them. “Accuracy” = policy logic + correct detection input. |
| **Risk score** | How well the 0–100 score reflects actual risk | Heuristic formula (entity severity, policy match, department, context). Not validated against a labeled “true risk” dataset unless you do that. |

So: **there is no one “AEGIS is X% accurate” number in the codebase.** You can still answer clearly by separating detection, decisions, and risk.

---

## 2. How you can say it (short answers)

**“How accurate is AEGIS?”**

- **Option A (honest, one sentence):**  
  *“We don’t report a single accuracy number. For PII we use a hybrid of regex and NER (Presidio); for decisions we use rule-based policies, so once detection is right, the decision is deterministic. To give you a number we’d run an evaluation on a labeled PII dataset and report precision and recall.”*

- **Option B (slightly more product-y):**  
  *“Accuracy has two parts: detection and decisions. Detection uses regex for structured PII like SSN and credit cards—those are very precise—plus NER (Presidio) for names and context. Decisions are rule-based from your policies, so they’re consistent. We expose confidence per finding and full receipts so you can audit. For a formal number we’d run an eval on labeled data and share precision/recall.”*

**“How did you calculate that?”**

- **If they think you claimed a percentage:**  
  *“We haven’t run a formal benchmark yet. To calculate it we’d take a labeled dataset of prompts with known PII, run AEGIS detection, and compute precision (how many flagged spans are actually PII) and recall (how many real PII spans we catch). We’d report both and the methodology.”*

- **If they’re asking how the system works:**  
  *“Detection is regex + NER; each entity has a confidence score. The risk score is a weighted formula: PII severity, policy match, department, and context. Decisions come from the policy engine: which rules matched and what action they require. So ‘accuracy’ of decisions is really correctness of the policy logic plus quality of detection.”*

---

## 3. How you *could* calculate accuracy (if they push)

**PII detection accuracy**

1. **Labeled dataset:** Prompts with ground-truth PII spans (type + start/end), e.g. from internal redaction logs or a public PII benchmark.
2. **Run AEGIS** on those prompts; collect detected entities (type, span, confidence).
3. **Match** detections to labels (e.g. overlap + type match).
4. **Compute:**
   - **Precision** = (true positives) / (all positives we predicted).
   - **Recall** = (true positives) / (all actual PII in the dataset).
   - Optionally **F1** or per-entity-type metrics.
5. **Report:** “On our labeled set of N prompts, we measured X% precision and Y% recall for PII detection.”

**Decision / policy “accuracy”**

- Define “correct” (e.g. human review or policy spec).
- Run AEGIS on a set of prompts; compare decision (approve/redact/block) to the gold label.
- Report % agreement or error rate. This is more “policy adherence” than ML accuracy.

**Risk score**

- Harder without “true” risk labels. You could:
  - Compare score to expert severity ratings on a sample, or
  - Say: “Risk is a heuristic; we use it for ranking and escalation, not as a calibrated probability.”

---

## 4. What the code actually does (for technical follow-up)

- **Regex detector:** Fixed patterns for SSN, credit card, email, phone, etc. High precision on those formats; confidence values are set in code (e.g. 0.95–0.99 for SSN/email).
- **NER (Presidio):** Uses Presidio’s NER; we use a minimum confidence threshold (0.4) and pass through a score per entity.
- **Hybrid:** Merges regex + NER; on overlap we keep the higher-confidence span and avoid overwriting high-confidence credential types with NER.
- **Risk scorer:** Weighted combination of entity severity (35%), policy violation (25%), context (15%), department (10%), and model (15%); output 0–100 and a level (LOW/MEDIUM/HIGH/CRITICAL).
- **Decision engine:** Pure rules: which policies matched and what action they require (approve/redact/block/escalate). No learned model for the final decision.

So: **we don’t “calculate” a global accuracy number in the app; we expose confidence and receipts. A formal accuracy number would come from an evaluation you run using the steps above.**

---

## 5. What to avoid saying

- Don’t claim “99% accuracy” (or any single number) unless you’ve actually run an eval and can show the methodology.
- Don’t say “we used Presidio’s accuracy” as AEGIS’s accuracy—our pipeline (regex + merge logic + policies) is different.
- Do say: we use proven building blocks (regex, Presidio), we’re transparent (receipts, confidence), and we can run a formal eval and report precision/recall if needed.

---

**TL;DR for the room:**  
*“We don’t have one headline accuracy number. Detection is regex plus NER with per-entity confidence; decisions are rule-based from your policies. To give you a number we’d run an evaluation on labeled data and report precision and recall—we can do that and share the methodology.”*
