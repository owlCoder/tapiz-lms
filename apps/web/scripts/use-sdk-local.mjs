import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const packageJsonPath = resolve("package.json");
const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8"));
packageJson.dependencies ??= {};
packageJson.dependencies["@tapizlabs/sdk"] = "file:../tapiz-sdk";
writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2) + "\n");
console.log("@tapizlabs/sdk is now set to local file:../tapiz-sdk");
console.log("Run: npm install");
