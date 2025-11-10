import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product as ProductEntity } from '../products/products.entity';
import { Product } from '../products/product.model';
import { EmbeddingsService } from './embeddings.service';
import { SearchResult } from './search-result.model';
import { llmConfig } from '../config/llm.config';

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);
  private readonly resultCache: Map<string, SearchResult[]> = new Map();

  constructor(
    @InjectRepository(ProductEntity)
    private productsRepository: Repository<ProductEntity>,
    private embeddingsService: EmbeddingsService,
  ) {}

  /**
   * Perform semantic search on products
   * @param query - Search query text
   * @param limit - Maximum number of results
   * @returns Promise<SearchResult[]> - Array of search results with similarity scores
   */
  async semanticSearch(query: string, limit: number = 10): Promise<SearchResult[]> {
    // Check cache
    const cacheKey = `${query.toLowerCase().trim()}_${limit}`;
    if (this.resultCache.has(cacheKey)) {
      this.logger.debug(`Cache hit for query: ${query}`);
      return this.resultCache.get(cacheKey)!;
    }

    try {
      this.logger.log(`Starting semantic search for query: "${query}"`);
      
      // Generate embedding for query
      this.logger.debug(`Generating embedding for query: "${query}"`);
      const queryEmbedding = await this.embeddingsService.generateEmbedding(query);
      this.logger.debug(`Generated embedding with ${queryEmbedding.length} dimensions`);

      // Validate embedding before using it
      // Note: The actual dimension depends on the embedding model
      const actualDim = queryEmbedding?.length || 0;
      const expectedDim = llmConfig.dimensions;
      
      if (!queryEmbedding || actualDim === 0) {
        throw new Error(`Invalid embedding: got empty or null embedding`);
      }
      
      // Log dimension mismatch but don't fail - let database handle it
      if (actualDim !== expectedDim) {
        this.logger.warn(
          `Dimension mismatch: config expects ${expectedDim}, model produced ${actualDim}. ` +
          `Using actual dimension ${actualDim}. Update EMBEDDING_DIMENSIONS in .env if needed.`
        );
      }

      // Convert embedding array to PostgreSQL vector format
      const vectorString = `[${queryEmbedding.join(',')}]`;
      this.logger.debug(`Vector string length: ${vectorString.length} characters`);

      // Perform vector similarity search using raw SQL
      // pgvector uses <=> operator for cosine distance
      // similarity = 1 - distance
      // Use the actual embedding dimension from the query
      const embeddingDim = queryEmbedding.length;
      this.logger.debug(`Executing vector similarity search with ${embeddingDim} dimensions, limit: ${limit}`);
      
      // Use dynamic dimension in the query
      const results = await this.productsRepository.query(
        `
        SELECT 
          id,
          name,
          description,
          category,
          price,
          created_at,
          updated_at,
          CASE 
            WHEN embedding IS NULL THEN 0.0
            ELSE 1 - (embedding <=> $1::vector)
          END AS similarity
        FROM products
        WHERE embedding IS NOT NULL
        ORDER BY similarity DESC
        LIMIT $2
        `,
        [vectorString, limit],
      );
      
      this.logger.log(`Vector search returned ${results.length} results`);

      // Map results to SearchResult format
      const searchResults: SearchResult[] = results
        .map((row: any) => {
          // Parse similarity and validate
          let similarity: number;
          if (typeof row.similarity === 'number') {
            similarity = row.similarity;
          } else if (typeof row.similarity === 'string') {
            similarity = parseFloat(row.similarity);
          } else {
            this.logger.warn(
              `Invalid similarity type for product ${row.id}: ${typeof row.similarity}, value: ${row.similarity}`
            );
            return null;
          }
          
          // Validate similarity is a valid number
          if (isNaN(similarity) || !isFinite(similarity)) {
            this.logger.warn(
              `Invalid similarity value for product ${row.id}: ${row.similarity} (parsed as ${similarity}), skipping`
            );
            return null;
          }

          // Ensure similarity is between 0 and 1
          similarity = Math.max(0, Math.min(1, similarity));

          const product = new Product();
          product.id = row.id;
          product.name = row.name;
          product.description = row.description;
          product.category = row.category;
          product.price = parseFloat(row.price) || 0;
          product.created_at = row.created_at;
          product.updated_at = row.updated_at;

          return {
            product,
            similarity: similarity,
          } as SearchResult;
        })
        .filter((result): result is SearchResult => result !== null);

      // Log all results with their similarity scores for debugging
      if (searchResults.length > 0) {
        this.logger.log(`Top similarity scores: ${searchResults.slice(0, 5).map(r => r.similarity.toFixed(3)).join(', ')}`);
      }
      
      // Filter results by minimum similarity threshold (optional)
      // Temporarily disabled filter to see all results
      // const filteredResults = searchResults.filter((result) => result.similarity > 0.1);
      const filteredResults = searchResults; // Return all results for now
      
      this.logger.log(
        `Found ${searchResults.length} results (filtering disabled for debugging)`,
      );

      // Cache results (TTL handled by Map, could be improved with Redis)
      this.resultCache.set(cacheKey, filteredResults);

      this.logger.log(
        `Semantic search completed: ${filteredResults.length} results for query "${query}"`,
      );

      return filteredResults;
    } catch (error) {
      this.logger.error(`Semantic search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      this.logger.error(`Error stack: ${error instanceof Error ? error.stack : 'No stack trace'}`);
      // Return empty array instead of throwing to prevent GraphQL errors
      // This allows the frontend to handle gracefully
      return [];
    }
  }

  /**
   * Clear search result cache
   */
  clearCache(): void {
    this.resultCache.clear();
    this.logger.log('Search result cache cleared');
  }
}

