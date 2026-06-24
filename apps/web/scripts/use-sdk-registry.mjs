import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const packageJsonPath = resolve("package.json");
const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8"));
packageJson.dependencies ??= {};
const sdkPackagePath = resolve("..", "tapiz-sdk", "package.json");
const sdkPackage = JSON.parse(readFileSync(sdkPackagePath, "utf8"));
const version = sdkPackage.version.startsWith("0.") ? sdkPackage.version : `^${sdkPackage.version}`;
packageJson.dependencies["@tapizlabs/sdk"] = version;
writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2) + "\n");
console.log(`@tapizlabs/sdk is now set to npm version ${version}`);
console.log("Run: npm install");
