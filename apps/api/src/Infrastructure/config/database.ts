// Database connection is now managed via src/Infrastructure/db/index.ts (Drizzle + pg Pool).
// This file is kept as a stub for backward compatibility with any remaining imports.
export { db as AppDataSource, pool } from "@Infrastructure/db/index";
