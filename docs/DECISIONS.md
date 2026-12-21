# Decisions

## Assumptions

- **Privacy comes first.** The transcripts contain personal data, including medical details and salaries. The exercise data is synthetic, but real meetings would look the same.
- **The target is on premise.** The client hosts the application, and no transcript has to leave their network. We choose blocks that can run there.
- **Cloud stays possible.** The brief we have does not say where this will be deployed, so no block should lock us in.

## Python backend, React frontend

- **Backend:** Python with Pydantic. Everything a model returns is validated against a schema before we store or show it.
- **Frontend:** React with TypeScript, Tailwind and shadcn.
- **Why two parts:** access rules and model calls stay on the server. The browser only receives what the user is allowed to see.

## LiteLLM proxy between the app and the models

- **What:** the code only knows an alias, such as `extract`. LiteLLM maps it to the real model.
- **Why:** changing the model or the provider is a config change, not a code change. The proxy is also one place to control cost, caching and fallbacks.
- **First model:** Qwen, running locally in LM Studio, so transcripts stay on the machine.
- **Trade-off:** one more service to run. Budgets and spend tracking also need a database behind the proxy.

## Podman and Compose

- **What:** the services run in containers with Podman, started together by one `podman compose up`.
- **Why:** one command starts the whole application. Podman needs no root daemon, and the Compose file keeps to the standard format so it is not tied to Podman.
- **Exception:** LM Studio runs outside the containers, because it needs the GPU of the machine.
