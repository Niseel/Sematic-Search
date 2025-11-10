/**
 * Example: How to use environment variables in scripts
 * This file demonstrates different ways to access .env variables
 */

// ============================================
// Method 1: Direct dotenv (Recommended for scripts)
// ============================================
require("dotenv").config({
  path: require("path").resolve(__dirname, "..", ".env"),
});

console.log("=== Method 1: Direct process.env ===");
console.log("Database URL:", process.env.DATABASE_URL);
console.log("LLM Endpoint:", process.env.LLM_API_ENDPOINT);
console.log("Port:", process.env.PORT);

// ============================================
// Method 2: Using Shared Config Helper
// ============================================
const config = require("../config/env.config");

console.log("\n=== Method 2: Using Shared Config ===");
console.log("Database URL:", config.database.url);
console.log("LLM Endpoint:", config.llm.apiEndpoint);
console.log("Server Port:", config.server.port);
console.log("LLM Dimensions:", config.llm.dimensions);

// ============================================
// Method 3: With Default Values
// ============================================
const dbUrl =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/semantic_search";
const port = parseInt(process.env.PORT || "3000", 10);
const batchSize = parseInt(process.env.BATCH_SIZE || "10", 10);

console.log("\n=== Method 3: With Defaults ===");
console.log("Database URL:", dbUrl);
console.log("Port:", port);
console.log("Batch Size:", batchSize);

// ============================================
// Example: Using in a function
// ============================================
function getDatabaseConfig() {
  return {
    url:
      process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@localhost:5432/semantic_search",
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432", 10),
    username: process.env.DB_USERNAME || "postgres",
    password: process.env.DB_PASSWORD || "postgres",
    database: process.env.DB_NAME || "semantic_search",
  };
}

console.log("\n=== Database Config Object ===");
console.log(JSON.stringify(getDatabaseConfig(), null, 2));

// ============================================
// Example: Using LLM Config
// ============================================
function getLLMConfig() {
  return {
    apiEndpoint: process.env.LLM_API_ENDPOINT || "http://localhost:5000/v1",
    apiKey: process.env.LLM_API_KEY || "",
    model: process.env.LLM_MODEL || "text-embedding-ada-002",
    dimensions: parseInt(process.env.LLM_DIMENSIONS || "768", 10),
    maxRetries: parseInt(process.env.LLM_MAX_RETRIES || "3", 10),
    timeout: parseInt(process.env.LLM_TIMEOUT || "10000", 10),
  };
}

console.log("\n=== LLM Config Object ===");
console.log(JSON.stringify(getLLMConfig(), null, 2));

// ============================================
// Example: Validation
// ============================================
function validateRequiredEnvVars() {
  const required = ["DATABASE_URL"];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`
    );
  }

  console.log("\n✅ All required environment variables are set");
}

// Uncomment to test validation
// validateRequiredEnvVars();

console.log("\n✅ Example completed!");
