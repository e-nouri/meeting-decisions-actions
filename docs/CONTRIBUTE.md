# Contributing rules

These rules apply to everyone, coding agents included.

## Commits

Format: `type: short description`

| Type | Use |
| --- | --- |
| `feat:` | new feature |
| `fix:` | bug fix |
| `doc:` | documentation |
| `test:` | adding or changing tests |
| `refactor:` | code change with no effect on behavior |
| `chore:` | configuration, dependencies, tooling |

- One commit = one change. Do not bundle. Commit small and often.
- Keep the real history: no squash, no rewriting commits.

## Language

- Code, documentation and commit messages are in English.

## Scope

- Prefer a narrow, finished slice to a broad, fragile whole.
- The `README.md` must launch the application in one command. Check it after every change that affects startup.

## Data

- The exercise data is synthetic, but the code must treat it like real personal data.
- Record in `DECISIONS.md` any choice to send this data to an external service.
- Never commit secrets, such as API keys. Git tracks `.env` with local values only. Set real values in the shell.

## Coding agents

- Instructions and guardrails given to agents are versioned in the repository.
- Review and test agent-written code before committing it.
- When an agent gets something wrong, record the mistake and how it was spotted in `AI_USAGE.md` right away.

## Documents to keep up to date

| File | Contents | Length |
| --- | --- | --- |
| `DECISIONS.md` | the decisions that mattered, and why | one page at most |
| `AI_USAGE.md` | tools, delegation, guardrails, an agent mistake | half a page |
| `NEXT.md` | the next thing to ship, and why | half a page or code |
