# Take-home exercise

Translated from the original French.

## Context

Seedext makes an assistant that joins meetings, transcribes them and writes their summary. Our clients, some of them large groups, trust us with sensitive conversations.

## The problem

Our users read the summary once, then the decisions and the actions get lost. Three weeks later, nobody knows who had to do what, or what was decided.

Build an application that brings out the actions and the decisions from the transcripts provided. A user can review them, correct them and share them with their colleagues.

We do not provide a list of features. It is up to you to choose the scope.

## Data provided

The archive `seedext-exercice-data.zip`, attached to this page, contains 12 synthetic transcripts, from 2 minutes to 2 hours, for two fictional organizations. It also contains the files that describe the organizations, users, meetings and participants.

## Constraints

- **Backend and frontend.** The application has an API and a web interface. The stack is free. For information, ours is TypeScript, Fastify, Prisma, PostgreSQL and Next.js, but moving closer to it earns no points.
- **Two organizations.** A user sees only what their organization and the shares allow them to see. Authentication can be simplified (a user selector is enough); authorization must be real.
- **Slow and fallible extraction.** Extraction by an LLM takes time and makes mistakes. The interface stays usable during processing, and the user can correct the result.
- **Tokens.** No cost limit is set, but we look at the attention you pay to token consumption. Say how you control it.
- **Model.** Use the provider of your choice, or a simulated extractor. If you simulate, explain what would change with a real model.
- **AI tools.** We expect you to use coding agents (Claude Code, Cursor, Copilot or other).
- **Time.** Allow 4 to 6 hours of work, to be handed in within five days of receiving this page. We prefer a narrow, finished slice to a broad, fragile whole.

## Deliverables

1. **The Git repository**, with its real history (no squash) and a README that launches the application in one command.
2. **`DECISIONS.md`**, one page at most: the decisions that mattered in your work, and why. Content and format are up to you; we will discuss it at the debrief.
3. **`AI_USAGE.md`**, half a page:
   - the tools you used, what you delegated and what you kept;
   - the instructions and guardrails given to the agent (instructions file, tests, checks), versioned in the repository;
   - one place where the agent got something wrong, and how you spotted it.
4. **`NEXT.md`**, half a page or code: the next thing you would ship, and why that one.

To hand in your work, reply to the message that sent you this page, with a link to your repository or an archive that contains the `.git` folder.

## What the brief does not say

The brief is incomplete on purpose. We want to see how you work when information is missing, so we will not answer any substantive question before the debrief. For a practical problem (unreadable archive, deadline), reply to the message that sent you this page.

## Debrief and evaluation

The debrief lasts one hour, with screen sharing and your usual tools: a walkthrough of your code, a pull request review, a live change, a design discussion. We will suggest a time slot once we receive your work. Keep your environment ready.

We evaluate product judgment, the soundness of trade-offs, data protection, how you direct and control your agents, and the clarity of your explanations.
