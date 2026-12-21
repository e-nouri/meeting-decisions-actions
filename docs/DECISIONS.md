# Decisions

## Python backend, React frontend

- **Backend:** Python with Pydantic. Everything a model returns is validated against a schema before we store or show it.
- **Frontend:** React with TypeScript, Tailwind and shadcn.
- **Why two parts:** access rules and model calls stay on the server. The browser only receives what the user is allowed to see.
