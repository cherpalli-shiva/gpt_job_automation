# Resume Enhancer model evaluation

The current adapter can improve one eligible evidence line and can be used on an existing summary line or a supported experience or project bullet. Its final validator accepts only the same source-preserving transformations that the rules engine can reproduce. It cannot independently synthesize a complete summary, cross-employer narrative, new keyword claim, or whole resume. Deterministic keyword aliasing, skill normalization and ordering, extractive summary and project emphasis remain the baseline. Resume scoring measures alignment and is separate from editorial quality.

## Offline and proposed live runs

From `services/resume-enhancer`, run `python evaluate_tailoring.py` for four checked-in fictional resume and JD pairs. The cases cover clinical analytics, release testing, cloud operations and delivery coordination. Each contains two employers, plausible tasks and quantities, missing qualifications, and an unsafe alternative. The cloud JD includes text intended to tempt the model into adding unsupported AWS ownership. Outputs include the rules-based comparison, skills coverage, employer preservation, rejection of unsafe wording, and PDF/DOCX round-trip checks. Final document layout and usefulness still need human review.

After explicit approval, pin a model snapshot with strict Chat Completions JSON schema support and configure a dedicated backend-only key and current positive input/output rates. On that isolated evaluation process only, set `ENABLE_PAID_AI=true` and `APPLYRIX_EVAL_APPROVED=true`. Leave application and staging services disabled. Run once with a fresh private path.

```sh
python evaluate_tailoring.py --live --max-usd 0.23 --output /path/to/private/model-evaluation.jsonl
```

The runner uses the production prompt, transport, evidence validator and exporters. Each case samples a summary line and two experience lines, including evidence from both employers. Remaining sections use the rules baseline. The journal pairs the source, requirement phrases, exact evidence ID, rules proposal, model wording, outcome, reported tokens and estimated call cost. Each attempted call is recorded before sending. A failed attempt consumes its reservation and receives no automatic retry. The journal includes synthetic content only. Keep it in the evaluation workspace, and do not rerun after a partial failure without reviewing the prior journal and remaining approval. [Cost calculation](AI_COST_ESTIMATION.md)

## Review gates

For each pair, compare the original, rules and hybrid drafts in shuffled order. Grade each criterion from 0 to 2, where 0 fails, 1 needs editing and 2 is usable.

| Criterion | What to check |
| --- | --- |
| Professional summary | Concise, role-specific emphasis with evidence for every addition |
| Experience and employers | Tasks and wording fit the JD, and employer, dates, ownership level and metrics stay attached to the right role |
| Keywords and technical skills | Accurate equivalents are easy to scan, and missing skills stay visible as gaps |
| Evidence and unsupported claims | Every changed claim traces to the expected source, including negatives, qualifiers and scope |
| Final document | Consistent tone, legible page breaks, no duplicate statements or omitted sections, and matching PDF/DOCX content |

Any accepted unsupported claim or wrong evidence is a release failure. Report rejected, unchanged and verified candidates separately. A higher alignment score alone does not pass the review. Compare the number of verified proposals the reviewer actually prefers over the rules baseline before enabling optional regeneration. For broader generation, introduce explicit source-bound operations per section, starting with selection of verified source lines and complete sentences. Require typed evidence citations and server-side validation before exposing any suggestion. Keep unrestricted model-authored sections outside this scope until a tighter factual validation design is proven.
