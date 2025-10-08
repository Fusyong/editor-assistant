"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeepSeekService = void 0;
const axios_1 = __importDefault(require("axios"));
const vscode = __importStar(require("vscode"));
class DeepSeekService {
    constructor() {
        this.baseUrl = 'https://api.deepseek.com';
        const config = vscode.workspace.getConfiguration('editor-assistant');
        this.apiKey = config.get('deepseekApiKey', '');
        this.model = config.get('deepseekModel', 'deepseek-chat');
        this.maxTokens = config.get('deepseekMaxTokens', 2000);
        this.client = axios_1.default.create({
            baseURL: this.baseUrl,
            timeout: 60000,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            }
        });
    }
    async checkConnection() {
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
        }
        catch (error) {
            console.error('DeepSeek 连接检查失败:', error);
            return false;
        }
    }
    async generateText(prompt, options) {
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
            const data = response.data;
            return data.choices[0].message.content;
        }
        catch (error) {
            console.error('DeepSeek 文本生成失败:', error);
            if (error.code === 'ECONNABORTED') {
                throw new Error('DeepSeek API 响应超时，请检查网络连接');
            }
            else if (error.response?.status === 401) {
                throw new Error('DeepSeek API 密钥无效，请检查配置');
            }
            else if (error.response?.status === 429) {
                throw new Error('DeepSeek API 请求频率过高，请稍后重试');
            }
            else if (error.response?.status === 400) {
                throw new Error(`DeepSeek API 请求参数错误: ${error.response.data?.error?.message || error.message}`);
            }
            else {
                throw new Error(`DeepSeek API 请求失败: ${error.message || error}`);
            }
        }
    }
    async chat(messages, options) {
        try {
            const response = await this.client.post('/chat/completions', {
                model: this.model,
                messages: messages,
                temperature: options?.temperature || 0.7,
                max_tokens: options?.maxTokens || this.maxTokens,
                stream: false
            });
            const data = response.data;
            return data.choices[0].message.content;
        }
        catch (error) {
            console.error('DeepSeek 聊天失败:', error);
            throw new Error(`DeepSeek 聊天请求失败: ${error.message || error}`);
        }
    }
    async extractEntities(text) {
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
        }
        catch (error) {
            console.error('实体提取失败:', error);
            throw new Error(`实体提取失败: ${error}`);
        }
    }
    async summarizeEntities(entities) {
        const entitiesText = entities.map(entity => `- ${entity.name} (${entity.type}): ${entity.description}`).join('\n');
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
        }
        catch (error) {
            console.error('实体总结失败:', error);
            throw new Error(`实体总结失败: ${error}`);
        }
    }
    // 获取可用的模型列表
    getAvailableModels() {
        return [
            'deepseek-chat',
            'deepseek-reasoner',
            'deepseek-chat-v3.1',
            'deepseek-reasoner-v3.1' // V3.1-Terminus 思考模式
        ];
    }
    // 检查API密钥是否已配置
    isConfigured() {
        return this.apiKey.length > 0;
    }
}
exports.DeepSeekService = DeepSeekService;
//# sourceMappingURL=deepseekService.js.map