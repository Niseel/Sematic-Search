/**
 * Seed database with products and embeddings
 * This script loads products-with-embeddings.json into PostgreSQL
 */

// Load environment variables from project root
require("dotenv").config({
  path: require("path").resolve(__dirname, "..", ".env"),
});

const { Client } = require("pg");
const fs = require("fs");
const path = require("path");

// Use environment variable with fallback
const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/semantic_search";

async function seedDatabase() {
  const client = new Client({ connectionString: DATABASE_URL });

  try {
    await client.connect();
    console.log("✅ Connected to database");
    console.log(`🔗 Database: ${DATABASE_URL.replace(/:[^:@]+@/, ":****@")}`); // Hide password in logs

    const inputPath = path.join(
      __dirname,
      "..",
      "data",
      "products-with-embeddings.json"
    );

    if (!fs.existsSync(inputPath)) {
      console.error(`❌ Products with embeddings file not found: ${inputPath}`);
      console.log("💡 Run generate-embeddings.js first");
      process.exit(1);
    }

    console.log("📖 Reading products with embeddings...");
    const products = JSON.parse(fs.readFileSync(inputPath, "utf-8"));
    console.log(`📦 Found ${products.length} products`);

    // Clear existing products
    console.log("🧹 Clearing existing products...");
    await client.query("TRUNCATE TABLE products CASCADE");

    // Insert products
    console.log("📥 Inserting products...");
    let inserted = 0;
    let skipped = 0;

    for (const product of products) {
      if (!product.embedding) {
        console.warn(`⚠️  Skipping ${product.name} (no embedding)`);
        skipped++;
        continue;
      }

      const embeddingArray = Array.isArray(product.embedding)
        ? product.embedding
        : JSON.parse(product.embedding);

      // Validate embedding dimension (should be 1024 for current model)
      const expectedDim = parseInt(
        process.env.EMBEDDING_DIMENSIONS || "1024",
        10
      );
      if (embeddingArray.length !== expectedDim) {
        console.warn(
          `⚠️  Skipping ${product.name} - embedding dimension mismatch: expected ${expectedDim}, got ${embeddingArray.length}`
        );
        skipped++;
        continue;
      }

      await client.query(
        `INSERT INTO products (id, name, description, category, price, embedding)
         VALUES ($1, $2, $3, $4, $5, $6::vector(${expectedDim}))`,
        [
          product.id,
          product.name,
          product.description,
          product.category,
          product.price,
          `[${embeddingArray.join(",")}]`,
        ]
      );

      inserted++;
      if (inserted % 100 === 0) {
        console.log(`✅ Inserted ${inserted}/${products.length} products`);
      }
    }

    console.log(`✅ Successfully seeded ${inserted} products`);
    if (skipped > 0) {
      console.log(`⚠️  Skipped ${skipped} products (no embeddings)`);
    }
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log("🎉 Database seeding completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Seeding failed:", error);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
