# Next

## First: OpenTelemetry for the model calls and the agent steps

- **What:** the backend and LiteLLM send traces to an OpenTelemetry collector. One trace follows a meeting from the request, through each agent step, to each model call.
- **What we would see:** the model used, latency, tokens, cost, retries, and answers that fail validation.
- **Why this first:** without it, we cannot tell why an extraction is wrong, slow or expensive, or whether a new model or prompt is better.
- **Where we look at it:** Phoenix. It is made for LLM traces, accepts OpenTelemetry, and is easy to deploy and run locally. We host it ourselves, so the traces stay with us.
- **Why a collector:** the application sends to one place. We can change the observability tool without changing the code.
- **Guardrails for personal data:** two layers, before anything reaches Phoenix.
  1. The application does not put transcript text, prompts or answers in the traces.
  2. The OpenTelemetry Collector checks again. It keeps only the fields on an allow list, and masks patterns such as emails and phone numbers.
- **Limit:** patterns do not catch names or medical details in free text. This is why the first layer matters most.

## Better results: an agent loop, or a stronger model

This version uses small models on one computer. They miss some results and they make mistakes. There are two ways to improve this.

- **An agent loop:** the model does the work several times. It extracts, checks its own results against the transcript, looks for what is missing, and corrects. The loop stops after a fixed number of turns, or when nothing changes.
- **The trade-off of the loop:** it uses more tokens and more time. But the tokens of a small model are cheap, so several passes can cost less than one pass of a large model. The evals must prove it.
- **Bring your own model (BYOM):** we use the model that the environment of the client already provides, for example in their cloud. LiteLLM makes this a change of configuration. We run the evals again before we change.
- **Why not now:** lack of time. A good loop needs a full harness: limits, evals and traces. This version makes one pass on each part of the transcript, and a person checks the results.

## A good feature: the history of each correction

- **Today:** a user can correct the text, the owner and the date of a decision or an action. The audit journal records who corrected which result, and when. It does not record what changed, and no user can read it.
- **What:** each correction saves the field, the old value and the new value. The page of the meeting shows this history for each result: who changed the date, from which day to which day.
- **Why:** three weeks later, a team must trust a date or a decision that is not the one the model found. The history shows who changed it. It also lets a user put back the old value.
- **Data protection:** the old and new values are content of the meeting. They go in a table with the same access rules as the results, not in the audit journal. The journal keeps only identifiers.

## Then: analytics and error reporting in the frontend

- **Error reporting:** know when a screen breaks for a user, with the release and the steps that led to it.
- **Analytics:** see which results people open, correct or ignore. This tells us whether the extraction is useful, which traces cannot.
- **Data protection:** no meeting titles, names or transcript text in events or error reports.

## Before production: tests and staging

- **Protection tests first:** client isolation and private meetings. The specs are in [tests/PROTECTION.md](../tests/PROTECTION.md).
- **Unit tests:** access rules, splitting and merging transcripts, validation of model answers.
- **Integration tests:** the API with a mocked model, so they are fast and repeatable. A dry run mode calls the real model but saves nothing.
- **End-to-end tests:** the backend through its API, and the frontend in a real browser.
- **Staging:** the same setup as production, with synthetic data only. Nothing reaches production without passing there.

## Shared types in their own package

- **What:** move the schemas and types out of the API into a package of the monorepo, imported by the API, the worker and the web page.
- **Why:** one definition for everyone. If a field changes, the type check fails everywhere it is used, before anything runs.

## Shorter imports in the API

- **What:** replace the `../../` imports with `#src/...`. Node supports this without a build.
- **Why:** the path stays the same when a file moves, so a refactor changes fewer lines.

## Automatic checks: git hooks, then CI

- **Git hooks:** types, lint, formatting and the commit message format are checked before each commit. An agent gets the same feedback as a person, without waiting.
- **CI:** once the tests are in place, every change runs them, starting with the protection tests. Hooks can be skipped; CI cannot, so it decides what gets merged.
- **Reports:** CI publishes the test results and the coverage of each change. Coverage shows what nobody tested; it does not prove that the tests are good.

## To scale: replace pg-boss, and scale each part alone

pg-boss is not the correct choice for production. It was fast to set up, because we already have PostgreSQL. But the queue and the data share one database, so the load of the jobs slows the reads of the users.

- **Event system:** move the jobs to a scalable event system, such as Valkey (the open fork of Redis). The queue no longer uses the database of the application.
- **Workers:** extract the worker into its own service. The number of workers follows the length of the queue.
- **Why this fits us:** the load of meetings is predictable. It peaks on Mondays, at the beginning of the week, and during working hours. We can add workers before a peak and remove them after it.
- **API:** the API scales alone, on the number of requests. It does not follow the workers.
- **Frontend:** serve the frontend as static files, for example from a CDN. It needs no server of its own.
- **Database:** the API reads much more than it writes. Separate the reads from the writes: the API reads from replicas, and the writes go to the primary.
- **Writes:** most of the writes come from the workers. The capacity for writes must follow the number of workers, or the database becomes the limit when the workers scale up.

## When ingestion becomes a chain: Temporal

- **When:** one job is enough while we only extract. We switch when a meeting goes through audio, transcription, extraction, then notification.
- **Why:** Temporal remembers each step. If transcription succeeded and extraction failed, it resumes at extraction.

## If we go to the cloud: infrastructure as code

- **What:** the whole environment is described in code. A new organization gets its own deployment from the same definition, with other settings.
- **What we rework:** login, models, secrets and storage move to managed services. See [Deployment](DEPLOYMENT.md).
