# Meeting decisions and actions

This application reads meeting transcripts. It finds the decisions and the actions, and shows them only to the persons who can open the meeting.

**Status:** the application works: the screens, the access rules and the extraction. The extraction needs LM Studio with two models: see [the setup](docs/NOTES_FOR_REVIEW.md). Without LM Studio, you can use everything else.

## Before you start

Install Podman and `podman-compose`. To run the checks, install Node.js 24 or later and pnpm.

We tested with Podman only. The Compose file uses the standard format, so Docker should also work: replace `podman` with `docker` in the commands.

## Start

```sh
podman compose up -d --build
```

| Service | Address |
| --- | --- |
| Web page | http://127.0.0.1:4173 |
| API | http://127.0.0.1:3001/health |

The `.env` file is in the repository. Its passwords are for local use only. To use other values, set the variables in the shell before the first start.

## See the logs

```sh
podman compose logs -f worker
```

## Unblock an extraction

An extraction is blocked after 3 failed runs, or when a new run would fail again. The user cannot start it again. Correct the cause first, then unblock the meeting.

```sh
./scripts/unblock.sh          # shows the blocked meetings
./scripts/unblock.sh m-003    # unblocks one meeting
```

## Do the checks

```sh
pnpm install
pnpm typecheck
pnpm test
```

## Stop

This command stops the services. It keeps the data.

```sh
podman compose stop
```

## Delete everything

**Warning:** this script deletes the database, the containers, the images and the installed packages of this project. You cannot get them back. The script shows the list and asks you to type `wipe`.

```sh
./scripts/wipe.sh
```

## Documentation

| Document | Contents |
| --- | --- |
| [Take-home exercise](docs/take-home-exercise.md) | the text of the exercise |
| [Features](docs/FEATURES.md) | what the application does |
| [Architecture](docs/ARCHITECTURE.md) | the blocks and how they connect |
| [Decisions](docs/DECISIONS.md) | the most important decisions and their reasons, in one page |
| [All the decisions](docs/DECISIONS_DETAILS.md) | each decision with its details |
| [Deployment](docs/DEPLOYMENT.md) | on premise, cloud or SaaS |
| [Protection specs](tests/PROTECTION.md) | the access rules that we must test |
| [AI usage](docs/AI_USAGE.md) | the tools, the rules for agents, and a mistake of an agent |
| [Prompt](docs/PROMPT.md) | how we wrote and tested the prompt, and its limits |
| [Cost](docs/COST.md) | the tokens, the cost of the AI, and why we host the models |
| [Next](docs/NEXT.md) | the next thing to ship, and why |
| [Later](docs/LATER.md) | the steps after it |
| [Notes for review](docs/NOTES_FOR_REVIEW.md) | the points to discuss |
| [Contributing rules](docs/CONTRIBUTE.md) | commits, data and agents |
