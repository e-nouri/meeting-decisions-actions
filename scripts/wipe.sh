#!/bin/sh
# Removes everything this project created on this machine, to start again from zero.
# It shows the list and asks first. Agents: do not run this without the approval of a human.
#
# It keeps: the code, .env, the exercise data, and the downloaded base images, because
# other projects can use them.
set -eu
cd "$(dirname "$0")/.."

project=seedext-exercise
label="label=io.podman.compose.project=$project"
images="seedext-api seedext-migrate seedext-web seedext-litellm"
folders=""
for folder in node_modules .turbo apps/*/node_modules apps/*/dist apps/*/.turbo; do
  if [ -e "$folder" ]; then folders="$folders $folder"; fi
done

echo "This will delete, for good:"
echo
echo "Containers:"
podman ps --all --filter "$label" --format "  {{.Names}}"
echo "Volumes, with ALL THE DATA of the database:"
podman volume ls --filter "$label" --format "  {{.Name}}"
echo "Images:"
for image in $images; do
  if podman image exists "$image"; then echo "  $image"; fi
done
echo "Folders:"
for folder in $folders; do echo "  $folder"; done
echo

printf 'Type "wipe" to continue: '
read -r answer || answer=""
if [ "$answer" != "wipe" ]; then
  echo "Nothing was deleted."
  exit 1
fi

podman compose down --volumes
for image in $images; do
  if podman image exists "$image"; then podman image rm "$image"; fi
done
for folder in $folders; do rm -rf "./$folder"; done

echo "Done. To start again: pnpm install, then podman compose up -d --build"
