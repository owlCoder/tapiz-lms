"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = handler;
require("reflect-metadata");
require("dotenv/config");
const app_1 = require("../src/app");
let initialized = false;
async function handler(req, res) {
    if (!initialized) {
        if (!app_1.AppDataSource.isInitialized) {
            await app_1.AppDataSource.initialize();
            console.log("[DB] Connected");
        }
        initialized = true;
    }
    (0, app_1.app)(req, res);
}
