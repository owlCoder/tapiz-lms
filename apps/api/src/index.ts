import "reflect-metadata";
import "dotenv/config";
import { app, AppDataSource } from "./app";

const PORT = parseInt(process.env.PORT ?? "3001");

AppDataSource.initialize()
  .then(() => {
    console.log("✅ Database connected (TypeORM)");
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Database connection failed:", err);
    process.exit(1);
  });
