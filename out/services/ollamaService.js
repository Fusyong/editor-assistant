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
exports.OllamaService = void 0;
const axios_1 = __importDefault(require("axios"));
const vscode = __importStar(require("vscode"));
class OllamaService {
    constructor() {
        const config = vscode.workspace.getConfiguration('editor-assistant');
        this.baseUrl = config.get('ollamaUrl', 'http://localhost:11434');
        this.model = config.get('model', 'gemma3:1b');
        this.maxTokens = config.get('maxTokens', 2000);
        this.client = axios_1.default.create({
            baseURL: this.baseUrl,
            timeout: 60000,
            headers: {
                'Content-Type': 'application/json'
            }
        });
    }
    async checkConnection() {
        try {
            const response = await this.client.get('/api/tags');
            return response.status === 200;
        }
        catch (error) {
            console.error('Ollama 连接检查失败:', error);
            return false;
        }
    }
    async generateText(prompt, options) {
        try {
            const response = await this.client.post('/api/generate', {
                model: this.model,
                prompt: prompt,
                stream: false,
                options: {
                    temperature: options?.temperature || 0.7,
                    num_predict: options?.maxTokens || this.maxTokens
                }
            });
            return response.data.response;
        }
        catch (error) {
            console.error('Ollama 文本生成失败:', error);
            if (error.code === 'ECONNABORTED') {
                throw new Error('Ollama 服务响应超时，请检查服务是否正常运行');
            }
            else if (error.code === 'ECONNREFUSED') {
                throw new Error('无法连接到 Ollama 服务，请确保服务已启动');
            }
            else if (error.response?.status === 404) {
                throw new Error(`模型 ${this.model} 不存在，请检查模型名称`);
            }
            else {
                throw new Error(`Ollama 请求失败: ${error.message || error}`);
            }
        }
    }
    async chat(messages, options) {
        try {
            const response = await this.client.post('/api/chat', {
                model: this.model,
                messages: messages,
                stream: false,
                options: {
                    temperature: options?.temperature || 0.7,
                    num_predict: options?.maxTokens || this.maxTokens
                }
            });
            return response.data.message.content;
        }
        catch (error) {
            console.error('Ollama 聊天失败:', error);
            throw new Error(`Ollama 聊天请求失败: ${error}`);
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
}
exports.OllamaService = OllamaService;
//# sourceMappingURL=ollamaService.js.map