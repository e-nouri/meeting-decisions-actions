# Notes for review

Points to review or raise at the debrief, added as the work goes.

## The `.env` file is in Git

- **Why:** you can start the project with one command, without a setup step.
- **Is it safe?** The file contains only local passwords. The database and LiteLLM have no port open to the host.
- **In a real project:** `.env` is not in Git. The secrets come from a secret manager.
