# Architecture

## The blocks

```mermaid
flowchart LR
  user([User]) --> web[Web<br/>React]
  web -->|HTTP, JSON| api[API<br/>Fastify, Zod]
  api -->|SQL through Prisma| db[(PostgreSQL<br/>row-level security)]
  db -->|jobs, through pg-boss| worker[Worker<br/>same image as the API]
  worker -->|results| db
  worker -->|alias: extract| llm[LiteLLM<br/>proxy]
  llm -->|local by default| qwen[Qwen<br/>in LM Studio]
  llm -.->|by configuration| cloud[Cloud model]
  api -.->|traces| otel[OpenTelemetry<br/>Collector]
  worker -.->|traces| otel
  llm -.->|traces| otel
  otel -.->|masked| phoenix[Phoenix]
```

Solid lines are this version. Dotted lines are possible later: see [Next](NEXT.md).

| Block | Its job | Talks to | Status |
| --- | --- | --- | --- |
| Web | shows meetings, decisions and actions | API only | runs, one empty page |
| API | access rules, starts the jobs, gives their status | PostgreSQL | runs, health route only |
| Worker | extraction and validation, one job at a time | PostgreSQL, LiteLLM | runs, takes jobs, extraction not written |
| PostgreSQL | stores the data and the job queue, separates the organizations | nobody | runs, tables and policies ready, no meetings loaded |
| LiteLLM | one address for every model | LM Studio, or a cloud model | runs, not connected |
| LM Studio | runs Qwen on the GPU, outside the containers | nobody | on the developer's machine |

## How they connect

**Opening a meeting**

1. The web page asks the API for a meeting, as the chosen user.
2. The API tells PostgreSQL which organization the request is for. Rows of other organizations do not exist for this request.
3. The API checks that the user can open this meeting. If not, the answer is "Not found".

**Extracting decisions and actions**

1. The API makes the same checks as above, saves a job with the meeting and organization identifiers, and answers at once.
2. The worker takes the job and tells PostgreSQL which organization it is for.
3. It splits a long transcript into parts that fit the model, and sends them to the `extract` alias.
4. Zod validates each answer. An answer that does not match the schema is never stored as a result.
5. The worker saves each part, so a retry does not start from zero. It then merges the parts and replaces the previous result.
6. Meanwhile, the web page asks the API for the status every few seconds.

## Rules between the blocks

- The browser never talks to the database or to a model.
- Only the API decides who can see what.
- The model has no access to the database and no tools. It receives text and returns data.
- Only the API and the web page are open to the host. The other containers are reachable only from inside.
