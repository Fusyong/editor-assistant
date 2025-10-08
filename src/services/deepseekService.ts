import axios, { AxiosInstance } from 'axios';
import * as vscode from 'vscode';

export interface DeepSeekResponse {
    id: string;
    object: string;
    created: number;
    model: string;
    choices: Array<{
        index: number;
        message: {
            role: string;
            content: string;
        };
        finish_reason: string;
    }>;
    usage: {
        prompt_tokens: number;
        completion_tokens: number;
        total_tokens: number;
    };
}

export class DeepSeekService {
    private client: AxiosInstance;
    private apiKey: string;
    private model: string;
    private maxTokens: number;
    private baseUrl: string = 'https://api.deepseek.com';

    constructor() {
        const config = vscode.workspace.getConfiguration('editor-assistant');
        this.apiKey = config.get('deepseekApiKey', '');
        this.model = config.get('deepseekModel', 'deepseek-chat');
        this.maxTokens = config.get('deepseekMaxTokens', 2000);

        this.client = axios.create({
            baseURL: this.baseUrl,
            timeout: 60000,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            }
        });
    }

    async checkConnection(): Promise<boolean> {
        if (!this.apiKey) {
            return false;
        }

        try {
            // 使用一个简单的请求来测试连接
            const response = await this.client.post('/chat/completions', {
                model: this.model,
                messages: [
                    { role: 'user', content: 'Hello' }
                ],
                max_tokens: 10
            });
            return response.status === 200;
        } catch (error: any) {
            console.error('DeepSeek 连接检查失败:', error);
            return false;
        }
    }

    async generateText(prompt: string, options?: {
        temperature?: number;
        maxTokens?: number;
        stream?: boolean;
    }): Promise<string> {
        try {
            const response = await this.client.post('/chat/completions', {
                model: this.model,
                messages: [
                    { role: 'user', content: prompt }
                ],
                temperature: options?.temperature || 0.7,
                max_tokens: options?.maxTokens || this.maxTokens,
                stream: false
            });

            const data: DeepSeekResponse = response.data;
            return data.choices[0].message.content;
        } catch (error: any) {
            console.error('DeepSeek 文本生成失败:', error);
            
            if (error.code === 'ECONNABORTED') {
                throw new Error('DeepSeek API 响应超时，请检查网络连接');
            } else if (error.response?.status === 401) {
                throw new Error('DeepSeek API 密钥无效，请检查配置');
            } else if (error.response?.status === 429) {
                throw new Error('DeepSeek API 请求频率过高，请稍后重试');
            } else if (error.response?.status === 400) {
                throw new Error(`DeepSeek API 请求参数错误: ${error.response.data?.error?.message || error.message}`);
            } else {
                throw new Error(`DeepSeek API 请求失败: ${error.message || error}`);
            }
        }
    }

    async chat(messages: Array<{ role: string; content: string }>, options?: {
        temperature?: number;
        maxTokens?: number;
    }): Promise<string> {
        try {
            const response = await this.client.post('/chat/completions', {
                model: this.model,
                messages: messages,
                temperature: options?.temperature || 0.7,
                max_tokens: options?.maxTokens || this.maxTokens,
                stream: false
            });

            const data: DeepSeekResponse = response.data;
            return data.choices[0].message.content;
        } catch (error: any) {
            console.error('DeepSeek 聊天失败:', error);
            throw new Error(`DeepSeek 聊天请求失败: ${error.message || error}`);
        }
    }

    async extractEntities(text: string): Promise<string> {
        const prompt = `请分析以下文本中的命名实体，包括人名、地名、机构名、书名、专业术语等。

要求：
1. 只返回JSON格式的数组
2. 不要包含任何markdown代码块标记
3. 不要包含任何解释文字
4. 每个实体包含以下字段：
   - name: 实体名称
   - type: 实体类型（PERSON, LOCATION, ORGANIZATION, BOOK, TERM等）
   - description: 实体描述
   - context: 出现上下文
   - frequency: 出现次数

文本内容：
${text}

直接返回JSON数组，格式如下：
[{"name":"实体名","type":"类型","description":"描述","context":"上下文","frequency":1}]`;

        try {
            const response = await this.generateText(prompt, {
                temperature: 0.3,
                maxTokens: 1500
            });

            return response;
        } catch (error) {
            console.error('实体提取失败:', error);
            throw new Error(`实体提取失败: ${error}`);
        }
    }

    async summarizeEntities(entities: any[]): Promise<string> {
        const entitiesText = entities.map(entity => 
            `- ${entity.name} (${entity.type}): ${entity.description}`
        ).join('\n');

        const prompt = `请总结以下命名实体的关键信息，包括：
1. 实体类型分布
2. 重要实体列表
3. 需要特别注意的实体
4. 建议的术语统一方案

命名实体列表：
${entitiesText}

请提供简洁明了的总结。`;

        try {
            const response = await this.generateText(prompt, {
                temperature: 0.5,
                maxTokens: 1000
            });

            return response;
        } catch (error) {
            console.error('实体总结失败:', error);
            throw new Error(`实体总结失败: ${error}`);
        }
    }

    // 获取可用的模型列表
    getAvailableModels(): string[] {
        return [
            'deepseek-chat',           // DeepSeek-V3.2-Exp 非思考模式
            'deepseek-reasoner',       // DeepSeek-V3.2-Exp 思考模式
            'deepseek-chat-v3.1',      // V3.1-Terminus 非思考模式
            'deepseek-reasoner-v3.1'   // V3.1-Terminus 思考模式
        ];
    }

    // 检查API密钥是否已配置
    isConfigured(): boolean {
        return this.apiKey.length > 0;
    }
}
