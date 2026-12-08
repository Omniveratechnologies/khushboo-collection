import { createServer } from "node:http";
import { strict as assert } from "node:assert";
import { describe, it, before, after, beforeEach, afterEach } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

process.env.NODE_ENV = "test";

import { app } from "./index.js";

let mongod;
let testServer;
let baseUrl;

async function startTestServer() {
  return new Promise((resolve) => {
    testServer = createServer(app);
    testServer.listen(0, () => {
      const addr = testServer.address();
      baseUrl = `http://localhost:${addr.port}`;
      resolve();
    });
  });
}

describe("Backend API", () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    process.env.MONGODB_URI = uri;
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 5,
    });
    await startTestServer();
  });

  after(async () => {
    if (testServer) testServer.close();
    await mongoose.connection.close();
    if (mongod) await mongod.stop();
  });

  beforeEach(async () => {
    // Clean test collections
    await mongoose.connection.db.dropDatabase();
  });

  describe("GET /api/health", () => {
    it("should return healthy status when database is connected", async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.status, "ok");
      assert.strictEqual(body.database, "connected");
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      const bcrypt = await import("bcryptjs");
      const Admin = (await import("./models/Admin.js")).default;
      const passwordHash = await bcrypt.hash("TestPass123!", 12);
      await Admin.create({ username: "testadmin", passwordHash });
    });

    it("should login with valid credentials", async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "testadmin", password: "TestPass123!" }),
      });
      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.username, "testadmin");
      // Check CSRF cookie is set
      const setCookie = res.headers.get("set-cookie") || "";
      assert.ok(setCookie.includes("csrf_token="), "CSRF token cookie should be set");
    });

    it("should reject invalid credentials", async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "testadmin", password: "wrongpassword" }),
      });
      assert.strictEqual(res.status, 401);
    });

    it("should reject missing credentials", async () => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      assert.strictEqual(res.status, 400);
    });
  });

  describe("POST /api/leads", () => {
    it("should create a contact inquiry", async () => {
      const res = await fetch(`${baseUrl}/api/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test User",
          email: "test@example.com",
          phone: "+1234567890",
          requirement: "I need a saree for a wedding.",
        }),
      });
      assert.strictEqual(res.status, 201);
      const body = await res.json();
      assert.ok(body.message);
    });

    it("should reject invalid email", async () => {
      const res = await fetch(`${baseUrl}/api/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test User",
          email: "not-an-email",
          phone: "+1234567890",
          requirement: "Test requirement",
        }),
      });
      assert.strictEqual(res.status, 400);
    });
  });

  describe("GET /api/products", () => {
    it("should return empty product list initially", async () => {
      const res = await fetch(`${baseUrl}/api/products`);
      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.ok(Array.isArray(body));
    });
  });

  describe("GET /api/media", () => {
    it("should return empty media list initially", async () => {
      const res = await fetch(`${baseUrl}/api/media`);
      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.ok(Array.isArray(body));
    });
  });
});