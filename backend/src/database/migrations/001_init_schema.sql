-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create products table
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    embedding vector(1024), -- text-embedding-qwen3-embedding-0.6b produces 1024 dimensions
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create vector index for fast similarity search
-- IVFFlat index is good for < 1M vectors
CREATE INDEX IF NOT EXISTS products_embedding_idx ON products
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Create category index for filtering
CREATE INDEX IF NOT EXISTS products_category_idx ON products(category);

-- Create index on name for text search (optional, for hybrid search)
CREATE INDEX IF NOT EXISTS products_name_idx ON products USING gin(to_tsvector('english', name));

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to automatically update updated_at
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

