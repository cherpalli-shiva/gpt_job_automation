# AI cost estimation

Estimate inference cost from measured input and output tokens per run and the selected model's current rates. Multiply input and output by their separate per-million-token rates. For example, at 1,000 input tokens and 200 output tokens, each run costs 0.001 times the input rate plus 0.0002 times the output rate.

No real model or current provider rate has been verified for this release. The example is a planning assumption. Billing totals must be reconciled with actual provider usage.
## Proposed live pilot

Approve at most **12 calls and $0.23 total** for one synthetic run. The application quotes 16,000 prompt tokens and 512 completion tokens per call. At price ceilings of $1 per million input tokens and $5 per million output tokens, 12 calls reserve $0.22272. These are approval assumptions. Confirm the selected snapshot's actual current rates before running. The CLI rejects any run whose configured rates and planned calls exceed the authorized cap.

Use a dedicated inference project and key for the pilot with a provider-side budget alert. Treat provider alerts as monitoring and reconcile invoice charges against the local journal. The app's local estimate includes headroom for provider framing and cannot guarantee the external invoice amount. A timeout, malformed response or unknown usage still consumes the full local reservation.

The normal project workflow runs extraction, matching, scoring and the first draft without provider calls. Reuse the saved version and JD matches; send one selected source line plus at most six distinct matching requirement phrases for optional regeneration. Do not send the complete resume or JD. Run the pilot with one model snapshot before considering any larger model, retry cohort or more extensive section generation. [Evaluation protocol](AI_EVALUATION.md)

## One source-bound enhancement per resume

Using GPT-5.4 mini standard prices verified December 5, 2026 at $0.75 input and $4.50 output per million tokens, the offline request comparison across four synthetic resumes was:

| Path | Attempts per resume | Estimated input tokens | Estimated visible output tokens | Estimated cost |
| --- | ---: | ---: | ---: | ---: |
| Separate rewrites of the same three lines | 3 | 856–860 | 88–91 | $0.00104–$0.00105 |
| One grouped selection with summary evidence | 1 | 644–705 | 67–74 | $0.00079–$0.00084 |

Estimates divide serialized request and sample response UTF-8 bytes by four. They include the local request envelope as a proxy and exclude unknown provider framing, reasoning tokens and cache discounts. Actual token counts may differ. The complete workflow uses rules for parsing, JD matching, skills organization, scoring and rendering. At the configured limits a single optional call reserves $0.014304, compared with $0.042912 for three calls. [Official model pricing](https://developers.openai.com/api/docs/models/gpt-5.4-mini)
