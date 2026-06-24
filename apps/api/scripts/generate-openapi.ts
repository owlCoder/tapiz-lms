import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { buildOpenApiDocument } from "../src/Presentation/openapi/buildOpenApiDocument";

const API_VERSION = process.env.API_VERSION ?? "0.0.0";

const doc = buildOpenApiDocument(API_VERSION, "/api");

const outDir = path.join(process.cwd(), "openapi");
mkdirSync(outDir, { recursive: true });

const outPath = path.join(outDir, "openapi.json");
writeFileSync(outPath, `${JSON.stringify(doc, null, 2)}\n`, "utf8");

console.log(`OpenAPI document written to ${outPath}`);
