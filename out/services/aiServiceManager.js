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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AIServiceManager = void 0;
const vscode = __importStar(require("vscode"));
const aiServiceInterface_1 = require("./aiServiceInterface");
const ollamaService_1 = require("./ollamaService");
const deepseekService_1 = require("./deepseekService");
class AIServiceManager {
    constructor() {
        this.ollamaService = new ollamaService_1.OllamaService();
        this.deepseekService = new deepseekService_1.DeepSeekService();
        // 从配置中获取当前使用的服务提供商
        const config = vscode.workspace.getConfiguration('editor-assistant');
        this.currentProvider = config.get('aiProvider', aiServiceInterface_1.AIServiceProvider.OLLAMA);
    }
    /**
     * 获取当前配置的AI服务
     */
    getCurrentService() {
        switch (this.currentProvider) {
            case aiServiceInterface_1.AIServiceProvider.DEEPSEEK:
                return this.deepseekService;
            case aiServiceInterface_1.AIServiceProvider.OLLAMA:
            default:
                return this.ollamaService;
        }
    }
    /**
     * 获取所有可用的AI服务配置
     */
    getAvailableServices() {
        return [
            {
                provider: aiServiceInterface_1.AIServiceProvider.OLLAMA,
                isConfigured: true,
                displayName: 'Ollama (本地)',
                description: '使用本地Ollama服务，支持离线使用'
            },
            {
                provider: aiServiceInterface_1.AIServiceProvider.DEEPSEEK,
                isConfigured: this.deepseekService.isConfigured(),
                displayName: 'DeepSeek API',
                description: '使用DeepSeek云端API，需要网络连接和API密钥'
            }
        ];
    }
    /**
     * 切换AI服务提供商
     */
    async switchProvider(provider) {
        const service = provider === aiServiceInterface_1.AIServiceProvider.DEEPSEEK ? this.deepseekService : this.ollamaService;
        // 检查服务是否可用
        const isConnected = await service.checkConnection();
        if (!isConnected) {
            return false;
        }
        // 更新配置
        const config = vscode.workspace.getConfiguration('editor-assistant');
        await config.update('aiProvider', provider, vscode.ConfigurationTarget.Global);
        this.currentProvider = provider;
        return true;
    }
    /**
     * 检查当前服务连接状态
     */
    async checkCurrentServiceConnection() {
        const service = this.getCurrentService();
        return await service.checkConnection();
    }
    /**
     * 获取当前服务提供商的显示名称
     */
    getCurrentProviderName() {
        const services = this.getAvailableServices();
        const currentService = services.find(s => s.provider === this.currentProvider);
        return currentService?.displayName || '未知服务';
    }
    /**
     * 获取服务状态信息
     */
    async getServiceStatus() {
        const service = this.getCurrentService();
        const isConnected = await service.checkConnection();
        return {
            provider: this.currentProvider,
            isConnected,
            displayName: this.getCurrentProviderName(),
            errorMessage: isConnected ? undefined : this.getConnectionErrorMessage()
        };
    }
    /**
     * 获取连接错误信息
     */
    getConnectionErrorMessage() {
        switch (this.currentProvider) {
            case aiServiceInterface_1.AIServiceProvider.OLLAMA:
                return '无法连接到Ollama服务，请确保Ollama正在运行';
            case aiServiceInterface_1.AIServiceProvider.DEEPSEEK:
                if (!this.deepseekService.isConfigured()) {
                    return 'DeepSeek API密钥未配置，请在设置中配置API密钥';
                }
                return '无法连接到DeepSeek API，请检查网络连接和API密钥';
            default:
                return '未知服务提供商';
        }
    }
}
exports.AIServiceManager = AIServiceManager;
//# sourceMappingURL=aiServiceManager.js.map