# Architecture

## The blocks

```mermaid
flowchart LR
  user([User]) --> web[Web<br/>React]
  web -->|HTTP, JSON| api[API<br/>Fastify, Zod]
  api -->|SQL through Prisma| db[(PostgreSQL<br/>row-level security)]
  db -->|jobs, through pg-boss| worker[Worker<br/>same image as the API]
  worker -->|results| db
  worker -->|extract, judge| llm[LiteLLM<br/>proxy]
  llm -->|extract| clairic[Clairic<br/>in LM Studio]
  llm -->|judge| clef[Clef<br/>in LM Studio]
  llm -.->|by configuration| cloud[Cloud model]
  api -.->|traces| otel[OpenTelemetry<br/>Collector]
  worker -.->|traces| otel
  llm -.->|traces| otel
  otel -.->|masked| phoenix[Phoenix]
```

Solid lines are this version. Dotted lines are possible later: see [Next](NEXT.md) and [Later](LATER.md).

| Block | Its job | Talks to | Status |
| --- | --- | --- | --- |
| Web | shows meetings, decisions and actions | API only | runs |
| API | access rules, starts the jobs, gives their status | PostgreSQL | runs |
| Worker | extraction and validation, one job at a time | PostgreSQL, LiteLLM | runs, extracts with Clairic, judges with Clef |
| PostgreSQL | stores the data and the job queue, separates the organizations | nobody | runs, with the 12 meetings |
| LiteLLM | one address for every model | LM Studio, or a cloud model | runs, configured for LM Studio |
| LM Studio | runs Clairic and Clef on the GPU, outside the containers | nobody | on the developer's machine |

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
5. The code compares each result with the transcript. Then the `judge` alias gives its confidence. If it does not answer, the results wait for a person.
6. The worker saves each part, so a retry does not start from zero. It then merges the parts and replaces the previous result. It keeps what a person changed.
7. Meanwhile, the web page asks the API for the status every few seconds.

**When an extraction fails**

1. The queue tries a temporary failure again, at most 3 times. For example, the model is not available.
2. If the worker dies, it gives no more signs of life. The queue sees it in about one minute, and starts the job again.
3. After the last try, the state is `failed`. The page shows the reason, and the user can start again.
4. After 3 failed runs, or if a new run would fail again, the state is `blocked`. The API answers 409, and only `scripts/unblock.sh` releases the meeting.

## The model endpoints

The code calls LiteLLM and uses only the names. The file `infra/litellm/config.yaml` gives the real model.

| Name | Model | Endpoint of LiteLLM | Input | Output |
| --- | --- | --- | --- | --- |
| `extract` | Clairic | `POST /v1/chat/completions` | the transcript and a JSON schema | the decisions and the actions |
| `judge` | Clef | `POST /v1/systemone` | the passage and typed questions | a probability for each answer |

LiteLLM also has `POST /v1/extraction`, which gives the confidence and the position of each value. It works only with the API of Cloudflare. LM Studio does not have it, so our code finds the position of the quote.

## Rules between the blocks

- The browser never talks to the database or to a model.
- Only the API decides who can see what.
- The model has no access to the database and no tools. It receives text and returns data.
- Only the API and the web page are open to the host. The other containers are reachable only from inside.
