# Seedext technical exercise – Full-stack developer

## Documentation

| Document | Contents |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | the blocks and how they connect |
| [Decisions](docs/DECISIONS.md) | the decisions that mattered, and why |
| [Deployment](docs/DEPLOYMENT.md) | on premise, cloud or SaaS, and why the blocks are interchangeable |
| [AI usage](docs/AI_USAGE.md) | tools, delegation, guardrails, an agent mistake |
| [Next](docs/NEXT.md) | the next thing to ship, and why |
| [Notes for review](docs/NOTES_FOR_REVIEW.md) | points to review or raise at the debrief |
| [Contributing rules](docs/CONTRIBUTE.md) | commits, data, coding agents |

## Brief

Translated from the original French.

<!-- TODO: the start of the brief is missing (blocks 0 to 14 of the Notion page), including the heading of the section below -->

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
