# Instructions for coding agents

Read [docs/CONTRIBUTE.md](docs/CONTRIBUTE.md) first. Its rules apply to you too.

## Language

Use ASD-STE100 (Simplified Technical English) for all documentation, comments and commit messages:

- Write short sentences. Give one instruction in each sentence.
- Use the active voice and simple verb tenses.
- Use one word for one meaning. Do not change the word for variety.

## Git process

For each change:

1. Run `git status`. If there are changes you did not make, leave them alone and say so.
2. Make one change. If you find a second problem, do not fix it in the same commit.
3. Run the checks that exist for the code you touched. Do not commit if they fail.
4. Stage files by name. Do not use `git add .` or `git add -A`.
5. Read `git diff --cached` before you commit.
6. Commit with `type: short description`, in English. The types are in the contributing rules.
7. Report the commit and what you did not check.

## Ask a human first

- Before you delete files or data, or run a command that discards work, such as `git reset --hard` or `git clean`. Say what will be lost.
- Before you rewrite history: amend, rebase, squash or force push.
- Before you push.

## Never commit

- Secrets or API keys. Git tracks `.env`: it contains only local values, so do not put a real one in it.
- Generated files or dependencies.
- The exercise data, until `docs/DECISIONS.md` says how we handle it.
