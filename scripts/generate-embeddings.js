/**
 * Generate embeddings for all products using LLM API
 * This script reads products.json and generates 768-dim embeddings
 */

// Load environment variables from project root
require("dotenv").config({
  path: require("path").resolve(__dirname, "..", ".env"),
});

const axios = require("axios");
const fs = require("fs");
const path = require("path");

// Use environment variables with fallbacks
// Check if OPENAI_API_KEY is set and is a real key (not a placeholder)
const openaiApiKey = process.env.OPENAI_API_KEY;
const isRealOpenAIKey = openaiApiKey && 
  !openaiApiKey.includes("your_openai_api_key") && 
  !openaiApiKey.includes("your-api-key") &&
  openaiApiKey.startsWith("sk-"); // OpenAI keys start with "sk-"

// Use OpenAI API endpoint if real API key is set, otherwise use local endpoint
// Similar to C-RAG pattern: baseURL for local LLM, apiKey for OpenAI
const baseURL = isRealOpenAIKey
  ? "https://api.openai.com/v1"
  : process.env.LLM_API_ENDPOINT || "http://localhost:1234/v1"; // Default to 1234 like C-RAG

const EMBEDDING_MODEL =
  process.env.EMBEDDING_MODEL || "text-embedding-qwen3-embedding-0.6b";
const BATCH_SIZE = parseInt(process.env.BATCH_SIZE || "10", 10);
const MAX_RETRIES = parseInt(process.env.LLM_MAX_RETRIES || "3", 10);

async function generateEmbedding(text, retries = 0) {
  try {
    const response = await axios.post(
      `${baseURL}/embeddings`,
      {
        model: EMBEDDING_MODEL,
        input: text,
      },
      {
        headers: {
          "Content-Type": "application/json",
          ...(isRealOpenAIKey && { Authorization: `Bearer ${openaiApiKey}` }),
        },
      }
    );

    const embedding = response.data.data[0]?.embedding;
    
    // Validate embedding
    if (!embedding || !Array.isArray(embedding)) {
      throw new Error("Invalid embedding response: not an array");
    }
    
    if (embedding.length === 0) {
      throw new Error("Invalid embedding response: empty array");
    }
    
    // Check if all zeros (indicates API issue)
    if (embedding.every(x => x === 0)) {
      throw new Error("Invalid embedding response: all zeros");
    }
    
    return embedding;
  } catch (error) {
    if (retries < MAX_RETRIES) {
      console.warn(
        `Retry ${retries + 1}/${MAX_RETRIES} for: ${text.substring(0, 50)}...`
      );
      await new Promise((resolve) =>
        setTimeout(resolve, Math.pow(2, retries) * 1000)
      );
      return generateEmbedding(text, retries + 1);
    }
    throw error;
  }
}

async function generateEmbeddingsForProducts(products) {
  const results = [];
  let processed = 0;

  for (let i = 0; i < products.length; i += BATCH_SIZE) {
    const batch = products.slice(i, i + BATCH_SIZE);
    console.log(
      `Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(
        products.length / BATCH_SIZE
      )}...`
    );

    const batchPromises = batch.map(async (product) => {
      try {
        const text = `${product.name} ${product.description}`;
        const embedding = await generateEmbedding(text);
        return { ...product, embedding };
      } catch (error) {
        console.error(
          `Failed to generate embedding for ${product.name}:`,
          error.message
        );
        return { ...product, embedding: null };
      }
    });

    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
    processed += batch.length;

    console.log(`✅ Processed ${processed}/${products.length} products`);
  }

  return results;
}

function main() {
  const inputPath = path.join(__dirname, "..", "data", "products.json");
  const outputPath = path.join(
    __dirname,
    "..",
    "data",
    "products-with-embeddings.json"
  );

  if (!fs.existsSync(inputPath)) {
    console.error(`❌ Products file not found: ${inputPath}`);
    console.log("💡 Run generate-data.js first");
    process.exit(1);
  }

  console.log("📖 Reading products...");
  const products = JSON.parse(fs.readFileSync(inputPath, "utf-8"));
  console.log(`📦 Found ${products.length} products`);

  console.log("🚀 Generating embeddings...");
  console.log(`🔗 LLM API: ${baseURL}`);
  console.log(`🤖 Embedding Model: ${EMBEDDING_MODEL}`);
  console.log(`📦 Batch Size: ${BATCH_SIZE}`);

  generateEmbeddingsForProducts(products)
    .then((productsWithEmbeddings) => {
      fs.writeFileSync(
        outputPath,
        JSON.stringify(productsWithEmbeddings, null, 2)
      );
      console.log(
        `✅ Generated embeddings for ${productsWithEmbeddings.length} products`
      );
      console.log(`📁 Saved to: ${outputPath}`);
    })
    .catch((error) => {
      console.error("❌ Error generating embeddings:", error);
      process.exit(1);
    });
}

if (require.main === module) {
  main();
}

module.exports = { generateEmbedding, generateEmbeddingsForProducts };
