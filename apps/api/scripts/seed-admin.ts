import "dotenv/config";
import bcrypt from "bcrypt";
import { closeDb, db } from "../src/Infrastructure/db";
import { superAdmins } from "../src/Infrastructure/db/schema";
import { createLogger } from "../src/Infrastructure/logging/logger";
import { isDuplicateKeyError } from "../src/shared/databaseErrors";

const logger = createLogger();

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
  } catch (e: unknown) {
    if (isDuplicateKeyError(e)) {
      logger.info("Super admin sa ovim emailom već postoji.");
    } else {
      throw e;
    }
  } finally {
    await closeDb();
  }
}

main().catch((err) => logger.error("Seed admin failed", err));
