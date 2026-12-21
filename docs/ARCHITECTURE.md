# Architecture

## The blocks

```mermaid
flowchart LR
  user([User]) --> web[Web<br/>React]
  web -->|HTTP, JSON| api[API<br/>Fastify, Zod]
  api -->|SQL through Prisma| db[(PostgreSQL<br/>row-level security)]
  api -->|alias: extract| llm[LiteLLM<br/>proxy]
  llm -->|local by default| qwen[Qwen<br/>in LM Studio]
  llm -.->|by configuration| cloud[Cloud model]
  api -.->|traces| otel[OpenTelemetry<br/>Collector]
  llm -.->|traces| otel
  otel -.->|masked| phoenix[Phoenix]
```

Solid lines are this version. Dotted lines are possible later: see [Next](NEXT.md).

| Block | Its job | Talks to | Status |
| --- | --- | --- | --- |
| Web | shows meetings, decisions and actions | API only | runs, one empty page |
| API | access rules, extraction, validation | PostgreSQL, LiteLLM | runs, health route only |
| PostgreSQL | stores the data, separates the organizations | nobody | to add |
| LiteLLM | one address for every model | LM Studio, or a cloud model | runs, not connected |
| LM Studio | runs Qwen on the GPU, outside the containers | nobody | on the developer's machine |

## How they connect

**Opening a meeting**

1. The web page asks the API for a meeting, as the chosen user.
2. The API tells PostgreSQL which organization the request is for. Rows of other organizations do not exist for this request.
3. The API checks that the user can open this meeting. If not, the answer is "Not found".

**Extracting decisions and actions**

1. The API makes the same checks as above.
2. It splits a long transcript into parts that fit the model, and sends them to the `extract` alias.
3. Zod validates each answer. An answer that does not match the schema is never stored.
4. The API merges the parts and stores the result under the same organization and meeting.

## Rules between the blocks

- The browser never talks to the database or to a model.
- Only the API decides who can see what.
- The model has no access to the database and no tools. It receives text and returns data.
- Only the API and the web page are open to the host. The other containers are reachable only from inside.
