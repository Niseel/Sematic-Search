export interface LLMConfig {
  apiKey: string;
  llmModel: string;
  embeddingModel: string;
  dimensions: number;
  maxRetries: number;
  timeout: number;
}

export const llmConfig: LLMConfig = {
  apiKey: process.env.OPENAI_API_KEY || '',
  llmModel: process.env.LLM_MODEL || 'qwen/qwen3-vl-4b',
  embeddingModel: process.env.EMBEDDING_MODEL || 'text-embedding-qwen3-embedding-0.6b',
  dimensions: parseInt(process.env.EMBEDDING_DIMENSIONS || '1024', 10), // text-embedding-qwen3-embedding-0.6b produces 1024 dimensions
  maxRetries: 3,
  timeout: 10000, // 10 seconds
};

