# The cost of the AI

We host the models ourselves, so we do not pay for each token. We pay for the
machine, and the limit is time.

## What a meeting uses

| Meeting            | Tokens in   | Tokens out | Source                         |
| ------------------ | ----------- | ---------- | ------------------------------ |
| Short, 4 minutes   | about 1,300 | about 310  | average of `m-007` and `m-012` |
| Two hours, `m-004` | 36,328      | 3,804      | one extraction, 8 parts        |

A long meeting is cut into parts, and each part repeats some text. These two
numbers are estimates from the length of the text:

- **The "already read" turns:** about 200 tokens for each part, 1,400 for
  `m-004`. This is 4% of the input.
- **The instructions:** about 465 tokens for each part, so 3,300 repeated tokens
  for `m-004`. This is 9% of the input.

## Self-hosted: what we use

- **Time:** `m-004` took 3 minutes and 39 seconds on a Mac with an M1 Max. One
  worker can do about 390 meetings of this length each day.
- **1,000 two-hour meetings each day:** three workers, and each one needs its
  own GPU. A server GPU is faster than this Mac, but we did not measure it.
- **The cost does not grow with each token.** It grows when we add a machine. A
  new extraction costs time, not money.

## Hosted: to compare

The same tokens with a hosted service, for 1,000 two-hour meetings each day. The
prices are from December 2026.

| Model                                 | One meeting | Each day |
| ------------------------------------- | ----------- | -------- |
| Clairic-flash at Cloudflare, one pass | $0.004      | $4       |
| Claude Haiku 5.5                      | $0.006      | $6       |
| Claude Sonnet 5.5                     | $0.11       | $111     |

Cloudflare does not charge for the output, but it
[charges the full text for each pass](https://developers.cloudflare.com/workers-ai/models/clairic-flash),
and each text field needs its own pass. Our results have several text fields, so
the real price is higher.

## Why these models

- **We can host them.** The weights are open (Apache 2.0). The transcripts stay
  with us or with the client, also on premise.
- **We can fine-tune them.** They are small (9B). Each result that a person
  approves, corrects or rejects is an example for the training. The model can
  learn the words of a client, and stay with that client. We need the agreement
  of the client first, because the examples contain personal data.
- **They are made for this work.** A general LLM writes its answer word by word.
  The native version of these models
  [reads the text and answers in one pass](https://blog.cloudflare.com/clairic-extraction-model/),
  so it is faster and uses less.
- **They fit a harness.** The answer has types and a fixed structure, so code
  can check each field.

## The trade-off: the harness

The structure is always the same, but the values can be wrong. A small model
also makes more mistakes than a large one. So the quality comes from the code
around the model: the split, the checks, the gate, the approval of a person, and
the evals. We save on the model, and we pay with this work.

**Limit today:** LM Studio runs Clairic as a chat model. It writes its answer as
text, so we do not have the speed of the native version yet.

## How we control the tokens

- We extract a meeting once and keep the result. To open a page never calls the
  model.
- A retry does not send again the parts that are saved.
- The page of the meeting shows the tokens used and their cost.

## Where the cost comes from

LiteLLM calculates the
[cost of each call](https://docs.litellm.ai/docs/proxy/response_headers) and
returns it with the answer. We add the costs of a meeting and save the total
with the tokens.

- **With LM Studio, the cost is zero,** because nobody charges for a token. We
  set this price in `infra/litellm/config.yaml`. It does not include the
  machine.
- **With a provider that charges,** the real cost appears. Only the config
  changes.
- **If the price is not known,** the page says it. It does not show zero.

**Next:** a budget for each client. It needs a database behind LiteLLM.
