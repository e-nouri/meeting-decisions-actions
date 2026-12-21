#!/bin/sh
# Runs once, when the database is empty.
# The API and the worker connect as "app". PostgreSQL ignores row-level security for superusers
# and table owners, so "app" is neither. Migrations run as "postgres", which owns the tables.
set -eu
psql -v ON_ERROR_STOP=1 -v password="$APP_DB_PASSWORD" --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
CREATE ROLE app LOGIN PASSWORD :'password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
SQL
