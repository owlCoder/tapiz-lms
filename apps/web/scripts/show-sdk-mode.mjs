import { readFileSync } from "node:fs";

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
const dependency = packageJson.dependencies?.["@tapizlabs/sdk"] ?? packageJson.devDependencies?.["@tapizlabs/sdk"] ?? "not installed";
console.log(`@tapizlabs/sdk dependency: ${dependency}`);
