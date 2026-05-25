import "module-alias/register";
import "dotenv/config";
import { handle } from "hono/vercel";
import { app } from "../src/app";

console.log("API ENTRY LOADED");

export const config = {
  runtime: "nodejs",
};

export default handle(app);