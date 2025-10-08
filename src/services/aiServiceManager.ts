import * as vscode from 'vscode';
import { AIService, AIServiceProvider, AIServiceConfig } from './aiServiceInterface';
import { OllamaService } from './ollamaService';
import { DeepSeekService } from './deepseekService';

export class AIServiceManager {
    private ollamaService: OllamaService;
    private deepseekService: DeepSeekService;
    private currentProvider: AIServiceProvider;

    constructor() {
        this.ollamaService = new OllamaService();
        this.deepseekService = new DeepSeekService();
        
        // 从配置中获取当前使用的服务提供商
        const config = vscode.workspace.getConfiguration('editor-assistant');
        this.currentProvider = config.get('aiProvider', AIServiceProvider.OLLAMA);
    }

    /**
     * 获取当前配置的AI服务
     */
    getCurrentService(): AIService {
        switch (this.currentProvider) {
            case AIServiceProvider.DEEPSEEK:
                return this.deepseekService;
            case AIServiceProvider.OLLAMA:
            default:
                return this.ollamaService;
        }
    }

    /**
     * 获取所有可用的AI服务配置
     */
    getAvailableServices(): AIServiceConfig[] {
        return [
            {
                provider: AIServiceProvider.OLLAMA,
                isConfigured: true, // Ollama 不需要API密钥
                displayName: 'Ollama (本地)',
                description: '使用本地Ollama服务，支持离线使用'
            },
            {
                provider: AIServiceProvider.DEEPSEEK,
                isConfigured: this.deepseekService.isConfigured(),
                displayName: 'DeepSeek API',
                description: '使用DeepSeek云端API，需要网络连接和API密钥'
            }
        ];
    }

    /**
     * 切换AI服务提供商
     */
    async switchProvider(provider: AIServiceProvider): Promise<boolean> {
        const service = provider === AIServiceProvider.DEEPSEEK ? this.deepseekService : this.ollamaService;
        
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
    async checkCurrentServiceConnection(): Promise<boolean> {
        const service = this.getCurrentService();
        return await service.checkConnection();
    }

    /**
     * 获取当前服务提供商的显示名称
     */
    getCurrentProviderName(): string {
        const services = this.getAvailableServices();
        const currentService = services.find(s => s.provider === this.currentProvider);
        return currentService?.displayName || '未知服务';
    }

    /**
     * 获取服务状态信息
     */
    async getServiceStatus(): Promise<{
        provider: AIServiceProvider;
        isConnected: boolean;
        displayName: string;
        errorMessage?: string;
    }> {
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
    private getConnectionErrorMessage(): string {
        switch (this.currentProvider) {
            case AIServiceProvider.OLLAMA:
                return '无法连接到Ollama服务，请确保Ollama正在运行';
            case AIServiceProvider.DEEPSEEK:
                if (!this.deepseekService.isConfigured()) {
                    return 'DeepSeek API密钥未配置，请在设置中配置API密钥';
                }
                return '无法连接到DeepSeek API，请检查网络连接和API密钥';
            default:
                return '未知服务提供商';
        }
    }
}
