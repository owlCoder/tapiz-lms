import "dotenv/config";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { superAdmins } from "@Infrastructure/db/schema";
import { ConsoleLoggerService } from "@Infrastructure/logging/ConsoleLoggerService";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);
const logger = new ConsoleLoggerService("SeedAdmin");

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;
  const firstName = process.env.SUPER_ADMIN_FIRST_NAME ?? "Super";
  const lastName = process.env.SUPER_ADMIN_LAST_NAME ?? "Admin";

  if (!email || !password) {
    logger.error("SUPER_ADMIN_EMAIL i SUPER_ADMIN_PASSWORD moraju biti postavljeni u .env");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    await db.insert(superAdmins).values({
      email,
      passwordHash,
      firstName,
      lastName,
      twoFactorEnabled: true,
      twoFactorMethod: "totp",
      isActive: true,
    });
    logger.info(`Super admin kreiran: ${email}`);
    logger.info("Pri prvom loginu sistem će forsirati TOTP setup.");
  } catch (e: any) {
    if (e.code === "23505") {
      logger.info("Super admin sa ovim emailom već postoji.");
    } else {
      throw e;
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => logger.error("Seed admin failed", err));
