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

## When ingestion becomes a chain: Temporal

- **When:** one job is enough while we only extract. We switch when a meeting goes through audio, transcription, extraction, then notification.
- **Why:** Temporal remembers each step. If transcription succeeded and extraction failed, it resumes at extraction.

## If we go to the cloud: infrastructure as code

- **What:** the whole environment is described in code. A new organization gets its own deployment from the same definition, with other settings.
- **What we rework:** login, models, secrets and storage move to managed services. See [Deployment](DEPLOYMENT.md).
