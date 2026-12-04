# AI cost estimation

Estimate inference cost from measured input and output tokens per run and the selected model's current rates. Multiply input and output by their separate per-million-token rates. For example, at 1,000 input tokens and 200 output tokens, each run costs 0.001 times the input rate plus 0.0002 times the output rate.

No real model or current provider rate has been verified for this release. The example is a planning assumption. Billing totals must be reconciled with actual provider usage.
