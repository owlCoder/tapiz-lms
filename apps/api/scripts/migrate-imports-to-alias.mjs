import { promises as fs } from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();
const srcRoot = path.join(projectRoot, "src");

const aliasByTopDir = new Map([
  ["Domain", "@Domain"],
  ["Application", "@Application"],
  ["Infrastructure", "@Infrastructure"],
  ["Presentation", "@Presentation"],
  ["shared", "@shared"],
]);

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walk(abs));
      continue;
    }
    if (entry.isFile() && abs.endsWith(".ts")) files.push(abs);
  }
  return files;
}

async function pathExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function resolveImport(fromFile, specifier) {
  const base = path.dirname(fromFile);
  const raw = path.resolve(base, specifier);
  const candidates = [
    raw,
    `${raw}.ts`,
    `${raw}.tsx`,
    `${raw}.js`,
    path.join(raw, "index.ts"),
    path.join(raw, "index.tsx"),
    path.join(raw, "index.js"),
  ];

  for (const candidate of candidates) {
    if (await pathExists(candidate)) return candidate;
  }

  return null;
}

function normalizeImportPath(p) {
  return p.split(path.sep).join("/");
}

function toAlias(absTarget) {
  const relFromSrc = path.relative(srcRoot, absTarget);
  if (relFromSrc.startsWith("..") || path.isAbsolute(relFromSrc)) return null;

  const parts = relFromSrc.split(path.sep);
  const top = parts[0];
  const alias = aliasByTopDir.get(top);
  if (!alias) return null;

  const withoutExt = relFromSrc.replace(/\.(ts|tsx|js)$/i, "");
  return normalizeImportPath(`${alias}/${withoutExt.split(path.sep).slice(1).join("/")}`);
}

async function migrateFile(filePath) {
  const original = await fs.readFile(filePath, "utf8");
  let content = original;

  const patterns = [
    /(from\s*["'])(\.{1,2}\/[^"']+)(["'])/g,
    /(import\s*\(\s*["'])(\.{1,2}\/[^"']+)(["']\s*\))/g,
  ];

  for (const pattern of patterns) {
    const matches = [...content.matchAll(pattern)];
    for (const match of matches) {
      const full = match[0];
      const prefix = match[1];
      const spec = match[2];
      const suffix = match[3];
      const resolved = await resolveImport(filePath, spec);
      if (!resolved) continue;
      const alias = toAlias(resolved);
      if (!alias) continue;
      const replacement = `${prefix}${alias}${suffix}`;
      content = content.replace(full, replacement);
    }
  }

  if (content !== original) {
    await fs.writeFile(filePath, content, "utf8");
    return true;
  }
  return false;
}

async function main() {
  const targets = [path.join(projectRoot, "src"), path.join(projectRoot, "api")];
  const files = [];
  for (const dir of targets) {
    if (await pathExists(dir)) files.push(...await walk(dir));
  }

  let changed = 0;
  for (const file of files) {
    if (await migrateFile(file)) changed += 1;
  }

  process.stdout.write(`Migrated files: ${changed}\n`);
}

await main();
