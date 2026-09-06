FROM node:24.19.0-alpine3.23

RUN apk add --no-cache su-exec procps

WORKDIR /scheduler

COPY apps/api/ops/vps/scheduler/scheduler.mjs ./
COPY apps/api/ops/vps/scheduler/jobs.json ./
COPY apps/api/ops/vps/scheduler/entrypoint.sh ./
RUN chmod +x ./entrypoint.sh

# Runs as root only long enough for the entrypoint to chown the mounted `scheduler_state`
# volume (named volumes mount root-owned regardless of image layer ownership), then re-execs
# as the non-root `node` user before `node scheduler.mjs` ever runs.
ENTRYPOINT ["./entrypoint.sh"]
CMD ["node", "scheduler.mjs"]
