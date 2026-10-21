import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";
import { z } from "zod";

const exec = promisify(execFile);
export const LOCAL_MARKER = "tapiz-mysql-local-rehearsal-v1";
const directory = resolve(__dirname, "../../../../ops/local-mysql");
const dockerContainer = z.object({
  Id: z.string().regex(/^[a-f0-9]{64}$/),
  Config: z.object({
    Image: z.string().startsWith("mysql@sha256:"),
    Labels: z.record(z.string(), z.string()),
    Env: z.array(z.string()),
  }),
  NetworkSettings: z.object({ Networks: z.record(z.string(), z.unknown()) }),
  State: z.object({ Running: z.literal(true) }),
});

export function validateLocalContainer(input: unknown): string {
  const container = dockerContainer.parse(input);
  if (container.Config.Labels["com.docker.compose.project"] !== "tapiz-mysql-local"
    || container.Config.Labels["com.docker.compose.service"] !== "mysql"
    || !container.Config.Env.includes("MYSQL_DATABASE=tapiz_local")
    || !container.Config.Env.includes("MYSQL_USER=tapiz_local")
    || Object.keys(container.NetworkSettings.Networks).join() !== "tapiz-mysql-local_internal") {
    throw new Error("Refusing target: not the dedicated isolated local MySQL container.");
  }
  return container.Id;
}

export interface LocalMysqlTarget {
  run(sql: string): Promise<string>;
  rows(sql: string): Promise<Array<Record<string, unknown>>>;
}

/** `tapiz_local` holds the verified production snapshot; `tapiz_app` is the runtime database. */
export type LocalDatabase = "tapiz_local" | "tapiz_app";
export const LOCAL_APP_MARKER = "tapiz-mysql-local-app-v1";

async function verifiedContainerId(): Promise<string> {
  const id = (await exec("docker", ["compose", "--env-file", `${directory}/.env`, "-f", `${directory}/compose.yaml`, "ps", "-q", "mysql"], { timeout: 10000 })).stdout.trim();
  if (!id || !/^[a-f0-9]{64}$/.test(id)) throw new Error("Dedicated local MySQL container is not running.");
  const inspect = JSON.parse((await exec("docker", ["inspect", id], { timeout: 10000 })).stdout) as unknown[];
  const verifiedId = validateLocalContainer(inspect[0]);
  const network = JSON.parse((await exec("docker", ["network", "inspect", "tapiz-mysql-local_internal"], { timeout: 10000 })).stdout) as Array<{ Internal?: boolean }>;
  if (network[0]?.Internal !== true) throw new Error("Target network must be internal.");
  return verifiedId;
}

function mysqlClient(containerId: string, account: "app" | "root", database: LocalDatabase | null) {
  return (sql: string): Promise<string> => new Promise((resolveOutput, reject) => {
    // Credentials expand only inside the positively identified local container.
    // Row data is stdin, never process arguments, logs or temporary SQL files.
    const login = account === "root"
      ? 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --user=root'
      : 'MYSQL_PWD="$MYSQL_PASSWORD" exec mysql --user="$MYSQL_USER"';
    const child = spawn("docker", ["exec", "-i", containerId, "sh", "-c",
      `${login} ${database ? `--database=${database}` : ""} --batch --raw --skip-column-names --binary-mode --default-character-set=utf8mb4`],
    { stdio: ["pipe", "pipe", "pipe"] });
    const chunks: Buffer[] = [];
    let size = 0;
    const timer = setTimeout(() => child.kill("SIGKILL"), 60000);
    child.stdout.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 32 * 1024 * 1024) child.kill("SIGKILL");
      else chunks.push(chunk);
    });
    child.stderr.resume(); // MySQL errors may contain personal data: never relay stderr.
    child.stdin.on("error", () => {});
    child.on("error", () => { clearTimeout(timer); reject(new Error("Local MySQL subprocess failed (details redacted).")); });
    child.on("close", code => {
      clearTimeout(timer);
      if (code !== 0) reject(new Error("Local MySQL query failed (details redacted)."));
      else resolveOutput(Buffer.concat(chunks).toString("utf8"));
    });
    child.stdin.end(sql + "\n");
  });
}

/** Creates the empty local runtime database once and grants it to the local app account. */
export async function ensureLocalAppDatabase(): Promise<void> {
  const root = mysqlClient(await verifiedContainerId(), "root", null);
  await root("CREATE DATABASE IF NOT EXISTS `tapiz_app` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;\n"
    + "GRANT ALL PRIVILEGES ON `tapiz_app`.* TO 'tapiz_local'@'%';");
}

export async function openLocalMysqlTarget(database: LocalDatabase = "tapiz_local"): Promise<LocalMysqlTarget> {
  const run = mysqlClient(await verifiedContainerId(), "app", database);
  const rows = async (sql: string): Promise<Array<Record<string, unknown>>> => {
    const output = await run(sql);
    return output.split("\n").filter(Boolean).map(line => JSON.parse(line) as Record<string, unknown>);
  };
  const [identity] = await rows("SELECT JSON_OBJECT('database',DATABASE(),'version',VERSION(),'fk',@@foreign_key_checks,'mode',@@sql_mode);");
  if (identity?.database !== database || !String(identity.version).startsWith("8.4.") || identity.fk !== 1
    || String(identity.mode).includes("NO_BACKSLASH_ESCAPES") || !/STRICT_(TRANS|ALL)_TABLES/.test(String(identity.mode))) {
    throw new Error("Local target identity, SQL mode or FK validation failed.");
  }
  return { run, rows };
}

export async function assertEmptyTarget(target: LocalMysqlTarget): Promise<void> {
  const [row] = await target.rows("SELECT JSON_OBJECT('count',count(*)) FROM information_schema.tables WHERE table_schema=DATABASE();");
  if (row?.count !== 0) throw new Error("Local target is not empty. Use the guarded local reset explicitly before retrying.");
}
