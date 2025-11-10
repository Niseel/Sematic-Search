import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { SearchService } from './search.service';
import { SearchResult } from './search-result.model';
import { EmbeddingsService } from './embeddings.service';

@Resolver(() => SearchResult)
export class SearchResolver {
  constructor(
    private searchService: SearchService,
    private embeddingsService: EmbeddingsService,
  ) {}

  @Query(() => [SearchResult], { name: 'searchProducts' })
  async searchProducts(
    @Args('query') query: string,
    @Args('limit', { type: () => Int, nullable: true, defaultValue: 10 }) limit?: number,
  ): Promise<SearchResult[]> {
    try {
      return await this.searchService.semanticSearch(query, limit);
    } catch (error) {
      console.error('Search error:', error);
      throw error;
    }
  }

  @Query(() => String, { name: 'testEmbedding', nullable: true })
  async testEmbedding(@Args('text') text: string): Promise<string> {
    try {
      const embedding = await this.embeddingsService.generateEmbedding(text);
      return `✅ Success! Generated embedding with ${embedding.length} dimensions. First 5 values: ${embedding.slice(0, 5).join(', ')}`;
    } catch (error) {
      return `❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`;
    }
  }
}
