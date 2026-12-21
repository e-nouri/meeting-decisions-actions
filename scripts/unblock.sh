#!/bin/sh
# Lets the users start a blocked extraction again. Correct the cause of the failure first.
#   ./scripts/unblock.sh          shows the blocked meetings
#   ./scripts/unblock.sh m-003    unblocks one meeting
# It uses the administrator of the database, because it works for all the organizations.
set -eu
cd "$(dirname "$0")/.."

query() {
  podman compose exec -T postgres psql -U postgres -d meetings --quiet --tuples-only --no-align -v ON_ERROR_STOP=1 "$@"
}

if [ $# -eq 0 ]; then
  blocked=$(echo "SELECT meeting_id || ': ' || coalesce(failure, 'no reason') FROM extractions WHERE status = 'blocked' ORDER BY meeting_id;" | query)
  echo "${blocked:-No meeting is blocked.}"
  exit 0
fi

# psql puts the quotes around :'meeting', so the argument cannot change the query.
unblocked=$(echo "UPDATE extractions SET status = 'failed', failed_runs = 0, updated_at = now() WHERE meeting_id = :'meeting' AND status = 'blocked' RETURNING meeting_id;" | query -v meeting="$1")
if [ -z "$unblocked" ]; then
  echo "$1 is not blocked." >&2
  exit 1
fi
echo "$unblocked is not blocked any more. A user can select \"Try again\" on its page."
