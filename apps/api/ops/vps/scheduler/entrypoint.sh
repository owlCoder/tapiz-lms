#!/bin/sh
set -eu

STATE_DIR="${SCHEDULER_STATE_DIR:-/var/lib/tapiz-scheduler}"
mkdir -p "$STATE_DIR"
chown -R node:node "$STATE_DIR"

exec su-exec node "$@"
