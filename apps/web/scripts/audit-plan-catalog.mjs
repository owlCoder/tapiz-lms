import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const backendCandidates = process.env.BACKEND_PLAN_CATALOG_PATH
  ? [path.resolve(process.env.BACKEND_PLAN_CATALOG_PATH)]
  : [
      path.resolve(root, "../tapiz-rest-api-main/src/Domain/plan/planCatalog.ts"),
      path.resolve(root, "../tapiz-rest-api/src/Domain/plan/planCatalog.ts"),
      path.resolve(root, "../../rest/tapiz-rest-api-main/src/Domain/plan/planCatalog.ts"),
    ];
const backendPath = backendCandidates.find((candidate) => fs.existsSync(candidate)) ?? backendCandidates[0];
const frontendPath = path.resolve(root, "src/features/plan/models/planConfig.ts");

function read(file) {
  if (!fs.existsSync(file)) {
    throw new Error(`Missing plan catalog file: ${file}. Set BACKEND_PLAN_CATALOG_PATH when the backend checkout is elsewhere.`);
  }
  return fs.readFileSync(file, "utf8");
}

function extractPlanFeatures(source, plan) {
  const planMatch = source.match(new RegExp(`${plan}:\\s*\\{[\\s\\S]*?features:\\s*\\[([\\s\\S]*?)\\]`, "m"));
  if (!planMatch) throw new Error(`Could not find ${plan} features`);
  return [...planMatch[1].matchAll(/"([a-z_*]+)"/g)].map((m) => m[1]).sort();
}

function extractMaxSubjects(source, plan) {
  const planMatch = source.match(new RegExp(`${plan}:\\s*\\{[\\s\\S]*?maxSubjects:\\s*([^,\\n]+)`, "m"));
  if (!planMatch) throw new Error(`Could not find ${plan} maxSubjects`);
  return planMatch[1].trim().replace("Number.POSITIVE_INFINITY", "null");
}

const backend = read(backendPath);
const frontend = read(frontendPath);

for (const plan of ["starter", "pro", "institution"]) {
  const backendFeatures = extractPlanFeatures(backend, plan);
  const frontendFeatures = extractPlanFeatures(frontend, plan);
  if (JSON.stringify(backendFeatures) !== JSON.stringify(frontendFeatures)) {
    throw new Error(`${plan} features differ. backend=${backendFeatures.join(",")} frontend=${frontendFeatures.join(",")}`);
  }

  const backendMaxSubjects = extractMaxSubjects(backend, plan);
  const frontendMaxSubjects = extractMaxSubjects(frontend, plan);
  if (backendMaxSubjects !== frontendMaxSubjects) {
    throw new Error(`${plan} maxSubjects differs. backend=${backendMaxSubjects} frontend=${frontendMaxSubjects}`);
  }
}

console.log("Plan catalog audit passed.");
