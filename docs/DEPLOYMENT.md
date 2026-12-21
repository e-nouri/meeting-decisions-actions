# Deployment

## Four ways to deliver the same application

| Model | Who hosts | Who runs it | How clients are separated |
| --- | --- | --- | --- |
| On premise | the client | the client | one installation per client |
| Client's cloud | the client's cloud account | the client, or us | one environment per client |
| Dedicated cloud | our cloud account | us | one environment per client |
| SaaS | our cloud account | us | one shared environment, isolated by organization |

A client with medical data may accept only the first two. A small client may prefer the last one, which is cheaper to run. We do not want to maintain four products for this.

## Why the blocks must be interchangeable

The application talks to standards, not to products. We can then replace a block without changing the application.

| Block | What the application depends on |
| --- | --- |
| Login | OpenID Connect |
| Models | one API, provided by LiteLLM |
| Observability | OpenTelemetry |
| Packaging | container images |

- **Same code and same images everywhere.** Only the configuration changes.
- **Isolation is always on.** Every read checks the organization, even with one client per installation. The SaaS is then not a special case, and there is no separate version to secure.
- **No lock-in.** A client can move from SaaS to a dedicated environment, or change model provider.
- **Trade-off:** we give up some features that only one cloud offers, and we must test each combination we support.

## Options for each target

| Block | On premise (our assumption) | On AWS | On Azure |
| --- | --- | --- | --- |
| Login | Keycloak or Zitadel, self-hosted | Cognito, one less service to run | Entra ID, one less service to run |
| Models | Clairic and Clef on the client's own GPU | Bedrock, through LiteLLM | Azure OpenAI, through LiteLLM |
| LLM observability | Phoenix, self-hosted | Phoenix, self-hosted | Phoenix, self-hosted |
