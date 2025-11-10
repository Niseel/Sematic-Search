import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import { llmConfig } from "../config/llm.config";

@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);
  private readonly baseURL: string;
  private readonly apiKey: string | null;
  private readonly isRealOpenAIKey: boolean;
  private readonly cache: Map<string, number[]> = new Map();

  constructor() {
    // Check if OPENAI_API_KEY is set and is a real key (not a placeholder)
    const openaiApiKey = process.env.OPENAI_API_KEY;
    this.isRealOpenAIKey =
      openaiApiKey &&
      !openaiApiKey.includes("your_openai_api_key") &&
      !openaiApiKey.includes("your-api-key") &&
      openaiApiKey.startsWith("sk-"); // OpenAI keys start with "sk-"

    // Use OpenAI API endpoint if real API key is set, otherwise use local endpoint
    // Similar to C-RAG pattern: baseURL for local LLM, apiKey for OpenAI
    this.baseURL = this.isRealOpenAIKey
      ? "https://api.openai.com/v1"
      : process.env.LLM_API_ENDPOINT || "http://localhost:1234/v1"; // Default to 1234 like C-RAG

    this.apiKey = this.isRealOpenAIKey ? openaiApiKey : null;
    
    this.logger.log(`EmbeddingsService initialized with baseURL: ${this.baseURL}`);
  }

  /**
   * Generate embedding for a text string
   * @param text - Text to generate embedding for
   * @returns Promise<number[]> - Embedding vector
   */
  async generateEmbedding(text: string): Promise<number[]> {
    // Check cache first
    const cacheKey = text.toLowerCase().trim();
    if (this.cache.has(cacheKey)) {
      this.logger.debug(`Cache hit for: ${cacheKey.substring(0, 50)}...`);
      return this.cache.get(cacheKey)!;
    }

    // Normalize text
    const normalizedText = text.trim();
    if (!normalizedText) {
      throw new Error("Text cannot be empty");
    }

    // Generate embedding with retry logic
    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= llmConfig.maxRetries; attempt++) {
      try {
        const response = await axios.post(
          `${this.baseURL}/embeddings`,
          {
            model: llmConfig.embeddingModel,
            input: normalizedText,
          },
          {
            headers: {
              "Content-Type": "application/json",
              ...(this.isRealOpenAIKey && this.apiKey && { Authorization: `Bearer ${this.apiKey}` }),
            },
          }
        );

        const embedding = response.data.data[0]?.embedding;

        if (!embedding || !Array.isArray(embedding)) {
          throw new Error("Invalid embedding response format");
        }

        if (embedding.length === 0) {
          throw new Error("Invalid embedding response: empty array");
        }

        // Check if all zeros (indicates API issue)
        if (embedding.every(x => x === 0)) {
          throw new Error("Invalid embedding response: all zeros");
        }

        // Log dimension mismatch but don't fail - let database handle it
        if (embedding.length !== llmConfig.dimensions) {
          this.logger.warn(
            `Dimension mismatch: config expects ${llmConfig.dimensions}, model produced ${embedding.length}. ` +
            `Using actual dimension ${embedding.length}. Update EMBEDDING_DIMENSIONS in .env if needed.`
          );
        }

        // Cache the result
        this.cache.set(cacheKey, embedding);
        this.logger.debug(
          `Generated embedding for: ${normalizedText.substring(0, 50)}... (${embedding.length} dimensions)`
        );

        return embedding;
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(
          `Embedding generation attempt ${attempt}/${llmConfig.maxRetries} failed: ${error instanceof Error ? error.message : "Unknown error"}`
        );

        if (attempt < llmConfig.maxRetries) {
          // Exponential backoff
          await new Promise((resolve) =>
            setTimeout(resolve, Math.pow(2, attempt) * 1000)
          );
        }
      }
    }

    throw new Error(
      `Failed to generate embedding after ${llmConfig.maxRetries} attempts: ${lastError?.message || "Unknown error"}`
    );
  }

  /**
   * Clear the embedding cache
   */
  clearCache(): void {
    this.cache.clear();
    this.logger.log("Embedding cache cleared");
  }

  /**
   * Get cache size
   */
  getCacheSize(): number {
    return this.cache.size;
  }
}
