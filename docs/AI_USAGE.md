# AI usage

## Tools and delegation

- **Tool:** Claude Code, with up to three sessions at the same time.
- **What I kept:** all the decisions. I chose the scope, the stack, the data model, the access rules, the models and the order of the work. The reasons are in [Decisions](DECISIONS.md).
- **What I delegated:** the writing. Claude wrote the code, the tests and the first version of each document, from my instructions.
- **Why:** Claude writes code faster than I do. This is how the work took about two and a half hours. The Git history shows the timing: each commit has its time, and the first one is at 10:11 on 21 December 2026.
- **How I controlled it:** I followed the commits as the agents made them. One change per commit makes this possible: each commit is small, and its message says what it does.
- **The limit of this control:** there are about 200 commits in two and a half hours, from three sessions. I could not study each line. So the control does not depend only on me: the types, the tests and row-level security catch a mistake that I miss.

## Instructions and guardrails

All of them are in the repository.

- **[AGENTS.md](../AGENTS.md):** the Git process for an agent, and what it must ask a human first: to delete, to rewrite the history, to push. `CLAUDE.md` points to it.
- **[Contributing rules](CONTRIBUTE.md):** one change per commit, no secrets, and the exercise data treated as real personal data.
- **[Protection specs](../tests/PROTECTION.md):** the access rules, written before the code. Each line becomes one test.
- **Checks:** `pnpm typecheck` and `pnpm test` run before a commit. The agent does not commit if they fail.
- **In the database:** row-level security. If an agent forgets the organization filter in a query, the database still returns nothing from the other organization.

## An agent mistake

- **What happened:** the agent put five separate documents in one commit (`3fcb061`), although the contributing rules it had just written asked for one change per commit.
- **How it was spotted:** by a human, following the commits as the agent made them. No automatic check caught it.
- **What changed:** the rule is now explicit in `docs/CONTRIBUTE.md` and `AGENTS.md`. The commit is still in the history.
