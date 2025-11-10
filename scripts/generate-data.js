/**
 * Generate mock product data using Faker.js
 * This script generates 1000+ products across 20+ categories
 */

// Load environment variables from project root
require('dotenv').config({ path: require('path').resolve(__dirname, '..', '.env') });

const { faker } = require('@faker-js/faker');
const fs = require('fs');
const path = require('path');

// Product categories
const categories = [
  'Produce & Fresh',
  'Meat & Seafood',
  'Dairy & Eggs',
  'Bakery',
  'Beverages',
  'Snacks',
  'Frozen Foods',
  'Pantry Staples',
  'Spices & Seasonings',
  'International Foods',
  'Baby Products',
  'Health & Beauty',
  'Household Items',
  'Kitchen Tools',
  'Baking Supplies',
  'Condiments & Sauces',
  'Cereals & Breakfast',
  'Canned Goods',
  'Organic & Natural',
  'Specialty Items',
];

// Generate product descriptions with rich context
function generateProductDescription(name, category) {
  const templates = [
    `${name} - Premium quality ${category.toLowerCase()} with exceptional flavor and freshness`,
    `Authentic ${name} - Carefully selected ${category.toLowerCase()} for your culinary needs`,
    `Organic ${name} - Sustainably sourced ${category.toLowerCase()} with natural ingredients`,
    `${name} - Artisan crafted ${category.toLowerCase()} perfect for gourmet cooking`,
    `Fresh ${name} - Farm-to-table ${category.toLowerCase()} delivered at peak ripeness`,
  ];

  return faker.helpers.arrayElement(templates);
}

// Generate products
function generateProducts(count = 1000) {
  const products = [];

  for (let i = 0; i < count; i++) {
    const category = faker.helpers.arrayElement(categories);
    const name = faker.commerce.productName();
    
    products.push({
      id: faker.string.uuid(),
      name: name,
      description: generateProductDescription(name, category),
      category: category,
      price: parseFloat(faker.commerce.price({ min: 0.99, max: 99.99, dec: 2 })),
    });
  }

  return products;
}

// Main execution
function main() {
  console.log('🚀 Generating product data...');
  
  // Get count from env or command line
  const productCount = parseInt(process.env.PRODUCT_COUNT || process.argv[2] || '1000', 10);
  const products = generateProducts(productCount);
  
  const outputPath = path.join(__dirname, '..', 'data', 'products.json');
  const dataDir = path.dirname(outputPath);
  
  // Create data directory if it doesn't exist
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  
  // Write to file
  fs.writeFileSync(outputPath, JSON.stringify(products, null, 2));
  
  console.log(`✅ Generated ${products.length} products`);
  console.log(`📁 Saved to: ${outputPath}`);
  console.log(`📊 Categories: ${new Set(products.map(p => p.category)).size}`);
}

if (require.main === module) {
  main();
}

module.exports = { generateProducts, categories };
