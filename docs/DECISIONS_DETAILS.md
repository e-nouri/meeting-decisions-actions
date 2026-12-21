# All the decisions

The most important ones are in [Decisions](DECISIONS.md).

## Assumptions

- **What we build.** The exercise asks for the actions and the decisions of each meeting, which a user can review, correct and share. We add the owner, the date and a quote from the transcript, when the meeting gives them. The user can then check each result.
- **Privacy comes first.** The transcripts contain personal data, including medical details and salaries. The exercise data is synthetic, but real meetings would look the same.
- **The target is on premise.** The client hosts the application, and no transcript has to leave their network. We choose blocks that can run there.
- **Cloud stays possible.** The brief does not say where this will be deployed, so no block should lock us in.

## TypeScript for the backend and the frontend

- **Backend:** Node.js with Fastify. Zod validates everything a model returns before we store or show it.
- **Frontend:** React with Tailwind and shadcn.
- **Why two parts:** access rules and model calls stay on the server. The browser only receives what the user is allowed to see.
- **Why not Python:** it was our first choice, and we would still pick it for heavy AI or ML work, such as training or running our own models. Here we only call a model over HTTP, which TypeScript does as well. If that work comes, it goes in a separate Python service.

## One monorepo

- **What:** backend, frontend and shared code live in one repository.
- **Why:** one language and one set of checks for both sides. A change to the API and to the screen that uses it is in the same history. The types are not shared yet: see [Later](LATER.md).

## PostgreSQL with Prisma

- **Why PostgreSQL:** it has row-level security. The database itself refuses to return the rows of another organization, even if a developer or an agent forgets the filter in a query.
- **Two barriers:** row-level security separates the organizations. Inside an organization, the backend decides who can open which meeting.
- **Why not SQLite:** it has no row-level security, so isolation would depend only on our code. It also allows one write at a time and lives in one file, which does not fit several servers or a SaaS.
- **Why Prisma:** typed queries and versioned migrations.
- **Trade-off:** one more container. Prisma does not manage row-level security, so we write the policies in SQL inside the migrations, and each request must tell the database which organization it is for.

## Long tasks go through a queue in PostgreSQL

- **What:** the API saves a job and answers at once. A separate worker does the extraction, with pg-boss as the queue.
- **Why:** a two-hour meeting needs several model calls, too long for one HTTP request. pg-boss gives retries and survives restarts, and we already have PostgreSQL.
- **An extraction can be blocked:** after 3 failed runs, or if a new run would fail again, the user cannot start it. Without this limit, each click uses tokens for nothing. The cause can be our own error, so `scripts/unblock.sh` releases the meeting after the correction.
- **Why not Temporal yet:** it needs several more services. We would switch when ingestion becomes a real chain, such as audio, transcription, extraction, then notification.
- **Rules:** a job can run twice without duplicates. It contains only identifiers, never transcript text.

## LiteLLM proxy between the app and the models

- **What:** the code only knows an alias, such as `extract`. LiteLLM maps it to the real model.
- **Why:** changing the model or the provider is a config change, not a code change. The proxy is also one place to control cost, caching and fallbacks.
- **Client:** the Vercel AI SDK calls LiteLLM. We turn off its retries, because the queue already tries again. We replace its errors, because they contain the transcript.
- **First model:** Clairic, running locally in LM Studio, so transcripts stay on the machine.
- **Trade-off:** one more service to run. Budgets and spend tracking also need a database behind the proxy.

## System One models, not a general chat model

This exercise is typed extraction: a transcript goes in, and a list of fields comes out. We do not need a model that writes free text. System One models are made for this work: we give a text and a schema, and they return typed values with a probability.

| Model | Its work | For us |
| --- | --- | --- |
| Clairic | extracts typed fields | finds the decisions and the actions |
| Clef | selects an answer from a fixed list | judges each result before we accept it |

- **Why they fit:** Clairic fills a schema, and Clef gives a probability for each answer. The native version of Clairic also gives the position of its evidence. LM Studio does not, so Clairic gives the number of the turn, and we take the quote from the database.
- **Privacy:** both come from Cloudflare, are fine-tuned from Qwen, and have open weights (Apache 2.0). We can host them on premise, or on a private network in a cloud that we control. Jev is similar, but it is only a hosted service.
- **Limit:** the schema fixes the format, not the truth. The model can still be wrong, so the user can correct each result.

## Long transcripts are split

- **What:** we give Clairic a context of 8,192 tokens. A two-hour meeting such as `m-004` has about 30,000, so we split it into 8 parts. The other 11 meetings fit in one call. The transcript in the database stays whole.
- **How:** we cut between two turns, never inside one. Each part also has the 6 turns before it.
- **Trade-off, lost context:** the model never sees the whole meeting. It can miss that a decision changes an hour later, and it can give the same action two times. Clef sees even less: a short passage around each result.
- **Why not a larger context:** the unit economics. A larger context needs more memory for each call, so one GPU processes fewer meetings at the same time, and each meeting costs more. We did not measure this cost.
- **What we would try next:** a last pass that merges the duplicates and finds the decisions that changed.

## The owner of an action is found by name

- **What:** the model selects a name in the list of the persons of the meeting. The code then finds the user who has exactly this name.
- **Why:** it is simple, and it is enough for this exercise. The meetings are small, and no two users have the same name.
- **Limit:** this does not scale to a real organization. Two persons can have the same name, and the action can then go to the wrong person. A person who did not attend the meeting cannot be the owner.
- **For production:** use a stable identifier, such as the account from the calendar or the company directory. If more than one person matches, a user must choose.

## Guardrails: Clef is the gate

Clairic proposes the results. No result becomes an action or a decision before it goes through these steps:

1. **Code:** the format is valid, the quote is in the transcript, the owner was in the meeting, and the date is possible.
2. **Clef:** it reads the passage around the quote. Is this a commitment, a decision, or only a suggestion? Who is the owner? The confidence is its weakest answer. The code checks the date, not Clef.
3. **A person:** if the confidence is below 0.8, if the action has no owner, or if Clef does not answer, the result waits. A person approves it, corrects it or rejects it.

- **The user sees** the confidence of each result and its time in the meeting. They also see the results that wait, so a good action is not lost.
- **By design:** the models have no tools and no access to the database. They cannot mark an action as done.
- **Limit:** the small versions of Clairic and Clef come from the same Qwen model, so they can make the same mistake. This is why the code checks come first.

## Evals: code measures the quality

- **When:** before and after a change of model, prompt or threshold. Guardrails run on each extraction, evals do not.
- **How:** a person writes the expected results of some meetings. Each meeting runs three times, because a model does not always give the same answer. Code compares the place in the transcript, the owner and the date, not the words.
- **What we count:** the missed results, the invented results, the tokens and the time. These numbers set the threshold of Clef.
- **Limit:** we have 12 meetings. This is sufficient to see that a change makes things worse, not to promise a level of quality.

## Podman and Compose

- **What:** the services run in containers with Podman, started together by one `podman compose up`.
- **Why:** one command starts the whole application. Podman needs no root daemon, and the Compose file keeps to the standard format so it is not tied to Podman.
- **Exception:** LM Studio runs outside the containers, because it needs the GPU of the machine.

## The deployment target decides the blocks

- **What:** login and models change with the target. [Deployment](DEPLOYMENT.md) lists the options for on premise, AWS and Azure.
- **Why it can change:** all these login options support OpenID Connect, so the application depends on the standard, not on the product.
- **What does not change:** the login says who the user is. Our backend decides which meetings they can open.
- **Trade-off:** on premise keeps the data in, but the client has more services to run and update.

## A share gives the results, not the transcript

- **What:** a colleague who receives a meeting sees its details, decisions and actions. They do not see the transcript or the quotes. Only the owner and the participants see them.
- **Why:** the brief asks to share the actions and the decisions. It does not say if a share includes the transcript, so we chose the strict reading.
- **Privacy:** a transcript contains much more than its results, such as side remarks, medical details and salaries. To share a list of actions must not show all of that.
- **We can open it later, but not close it:** nobody can take back what a person already read.
- **Trade-off:** the colleague cannot compare a result with the words of the meeting. Later, the owner could choose for each share: the results only, or the transcript too.

## No real login in this version

- **What:** a "sign in as" list, where you pick one of the users from the data.
- **Why:** lack of time. We kept the hours for the access rules, which a real login would not replace.
- **Limit:** anyone can pick any user, so this version must not hold real meetings. The options for a real login are in [Deployment](DEPLOYMENT.md).

## The exercise data is in the repository

- **Why:** it is synthetic, and the application must start with its 12 meetings in one command.
- **Limit:** this is only for the exercise data. Real meetings never go in Git or in the container images.

## No pull requests for this exercise

- **Why:** there is one developer and no CI. A pull request would have nobody to review it and no checks to run.
- **Instead:** one change per commit, directly on `main`. Each commit can be read, debugged, reverted or cherry-picked on its own. Types and tests run locally before a commit.
- **When this changes:** with a second developer, or once CI is in place. See [Later](LATER.md).

## An audit journal, to prepare for enterprise clients

Large clients ask for GDPR, SOC 2 and ISO 27001. Code alone does not give a certification, but the application must be able to prove who did what.

- **What:** a table in PostgreSQL records who opened, extracted, corrected or shared a meeting, when, and if we allowed or refused it.
- **Rules:** the application can add a row, but it cannot change or delete one. A row contains only identifiers, never the content of a meeting.
- **Why not OpenTelemetry:** traces help us find what is slow or broken. They can be incomplete, and we delete them after some days. The journal must be complete, and we keep it.
- **Not covered here:** how long we keep the data, how a person gets their data deleted, access reviews, backups, and incidents. A real product needs a rule for each one.
