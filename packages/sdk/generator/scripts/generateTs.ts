import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { canonicalizeFilesManifest } from "./canonicalizeFiles.js";

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "..");
const SPEC = path.join(ROOT, "apps", "api", "openapi", "openapi.json");
const OUT_DIR = path.join(ROOT, "packages", "sdk", "typescript", "src", "generated");
const CONFIG = path.join(import.meta.dirname, "..", "config", "typescript-axios.config.json");
const CLI = path.join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "openapi-generator-cli.cmd" : "openapi-generator-cli");

// This directory contains generated files only. The generator does not remove obsolete models.
rmSync(OUT_DIR, { recursive: true, force: true });

execFileSync(
  CLI,
  ["generate", "-i", SPEC, "-g", "typescript-axios", "-o", OUT_DIR, "-c", CONFIG, "--skip-validate-spec"],
  { stdio: "inherit", shell: process.platform === "win32" },
);

canonicalizeFilesManifest(OUT_DIR);

// OpenAPI Generator emits Markdown table rows with a trailing space. Normalize
// the generated README so a clean regeneration also passes `git diff --check`.
const readmePath = path.join(OUT_DIR, "README.md");
const readme = readFileSync(readmePath, "utf8");
writeFileSync(readmePath, readme.replace(/[ \t]+$/gm, ""), "utf8");

// Normalize trailing whitespace in JSDoc for the attendance and auth APIs.
for (const apiFile of ["attendance-api.ts", "auth-api.ts"]) {
  const apiPath = path.join(OUT_DIR, "api", apiFile);
  writeFileSync(apiPath, readFileSync(apiPath, "utf8").replace(/[ \t]+$/gm, ""), "utf8");
}

// The template leaves `createRequestFunction`'s return type inferred. Since axios 1.20, that type
// mentions axios' private `unique symbol` default for `request<T, R>`, which a declaration file
// cannot name (TS2527), so the SDK build fails. Annotating the returned function fixes the emit.
// Fail loudly if the template changes, rather than silently shipping an unpatched file.
const commonPath = path.join(OUT_DIR, "common.ts");
const common = readFileSync(commonPath, "utf8");
const unannotated = "export const createRequestFunction = function (axiosArgs: RequestArgs, globalAxios: AxiosInstance, BASE_PATH: string, configuration?: Configuration) {";
const unannotatedCall = "        return axios.request<T, R>(axiosRequestArgs);";
if (!common.includes(unannotated) || !common.includes(unannotatedCall)) {
  throw new Error("generateTs: createRequestFunction no longer matches the expected template; revisit the return-type patch.");
}
writeFileSync(
  commonPath,
  common
    .replace(unannotated, `${unannotated.slice(0, -2)}: <T = unknown, R = AxiosResponse<T>>(axios?: AxiosInstance, basePath?: string) => Promise<R> {`)
    .replace(unannotatedCall, "        return axios.request<T, R>(axiosRequestArgs) as Promise<R>;"),
  "utf8",
);

console.log(`TypeScript SDK generated to ${OUT_DIR}`);
