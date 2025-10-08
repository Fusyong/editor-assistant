/**
 * AI服务统一接口
 * 支持不同的AI服务提供商（Ollama、DeepSeek等）
 */
export interface AIService {
    checkConnection(): Promise<boolean>;
    generateText(prompt: string, options?: {
        temperature?: number;
        maxTokens?: number;
        stream?: boolean;
    }): Promise<string>;
    chat(messages: Array<{ role: string; content: string }>, options?: {
        temperature?: number;
        maxTokens?: number;
    }): Promise<string>;
    extractEntities(text: string): Promise<string>;
    summarizeEntities(entities: any[]): Promise<string>;
}

export enum AIServiceProvider {
    OLLAMA = 'ollama',
    DEEPSEEK = 'deepseek'
}

export interface AIServiceConfig {
    provider: AIServiceProvider;
    isConfigured: boolean;
    displayName: string;
    description: string;
}
