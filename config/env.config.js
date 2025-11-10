/**
 * Shared Environment Configuration
 * Loads environment variables from .env file
 * Can be used in both Node.js scripts and can be imported
 */

const path = require("path");
const fs = require("fs");

// Load .env file from project root
const envPath = path.resolve(__dirname, "..", ".env");
if (fs.existsSync(envPath)) {
  require("dotenv").config({ path: envPath });
} else {
  // Fallback to .env.example if .env doesn't exist
  const envExamplePath = path.resolve(__dirname, "..", ".env.example");
  if (fs.existsSync(envExamplePath)) {
    require("dotenv").config({ path: envExamplePath });
  }
}

// Export configuration object
module.exports = {
  // Database
  database: {
    url:
      process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@localhost:5432/semantic_search",
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432", 10),
    username: process.env.DB_USERNAME || "postgres",
    password: process.env.DB_PASSWORD || "postgres",
    database: process.env.DB_NAME || "semantic_search",
  },

  // Server
  server: {
    port: parseInt(process.env.PORT || "3000", 10),
    nodeEnv: process.env.NODE_ENV || "development",
  },

  // LLM API - Using the 3 variables from .env.example
  llm: {
    apiKey: process.env.OPENAI_API_KEY || "",
    llmModel: process.env.LLM_MODEL || "qwen/qwen3-vl-4b",
    embeddingModel:
      process.env.EMBEDDING_MODEL || "text-embedding-qwen3-embedding-0.6b",
    // Auto-detect API endpoint based on API key
    // Similar to C-RAG pattern: baseURL for local LLM
    apiEndpoint: process.env.OPENAI_API_KEY
      ? "https://api.openai.com/v1"
      : process.env.LLM_API_ENDPOINT || "http://localhost:1234/v1", // Default to 1234 like C-RAG
    dimensions: 768,
    maxRetries: parseInt(process.env.LLM_MAX_RETRIES || "3", 10),
    timeout: parseInt(process.env.LLM_TIMEOUT || "10000", 10),
  },

  // GraphQL
  graphql: {
    playground:
      process.env.GRAPHQL_PLAYGROUND === "true" ||
      process.env.NODE_ENV !== "production",
  },

  // Cache
  cache: {
    redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
    ttl: parseInt(process.env.CACHE_TTL || "3600", 10),
  },
};
