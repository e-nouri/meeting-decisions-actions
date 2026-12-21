# AI usage

To fill in (half a page).

## Tools and delegation

## Instructions and guardrails

## An agent mistake

- **What happened:** the agent put five separate documents in one commit (`3fcb061`), although the contributing rules it had just written asked for one change per commit.
- **How it was spotted:** by a human, following the commits as the agent made them. No automatic check caught it.
- **What changed:** the rule is now explicit in `docs/CONTRIBUTE.md` and `AGENTS.md`. The commit is still in the history.
