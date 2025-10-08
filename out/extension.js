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
exports.deactivate = exports.activate = void 0;
const vscode = __importStar(require("vscode"));
const entityAnalyzer_1 = require("./services/entityAnalyzer");
const entityViewProvider_1 = require("./providers/entityViewProvider");
const titleViewProvider_1 = require("./providers/titleViewProvider");
const aiServiceManager_1 = require("./services/aiServiceManager");
const titleExtractor_1 = require("./services/titleExtractor");
let entityViewProvider;
let titleViewProvider;
let entityAnalyzer;
let titleExtractor;
let aiServiceManager;
function activate(context) {
    console.log('Editor Assistant 扩展已激活');
    // 初始化服务
    aiServiceManager = new aiServiceManager_1.AIServiceManager();
    entityAnalyzer = new entityAnalyzer_1.EntityAnalyzer(aiServiceManager);
    titleExtractor = new titleExtractor_1.TitleExtractor();
    // 创建实体视图提供者
    entityViewProvider = new entityViewProvider_1.EntityViewProvider(context.extensionUri, entityAnalyzer);
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('editor-assistant.entityView', entityViewProvider));
    // 创建标题视图提供者
    titleViewProvider = new titleViewProvider_1.TitleViewProvider(context.extensionUri);
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('editor-assistant.titleView', titleViewProvider));
    // 注册命令
    const commands = [
        vscode.commands.registerCommand('editor-assistant.checkEntities', async () => {
            await handleCheckCurrentFile();
        }),
        vscode.commands.registerCommand('editor-assistant.analyzeAllChapters', async () => {
            await handleAnalyzeAllChapters();
        }),
        vscode.commands.registerCommand('editor-assistant.extractTitles', async () => {
            await handleExtractTitles();
        }),
        vscode.commands.registerCommand('editor-assistant.extractThirdLevelTitles', async () => {
            await handleExtractThirdLevelTitles();
        }),
        vscode.commands.registerCommand('editor-assistant.switchAIService', async () => {
            await switchAIService();
        })
    ];
    context.subscriptions.push(...commands);
    // 注册状态栏
    const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    updateStatusBar(statusBar);
    statusBar.command = 'editor-assistant.entityView';
    statusBar.show();
    context.subscriptions.push(statusBar);
    // 检查 AI 服务连接
    checkAIServiceConnection();
}
exports.activate = activate;
async function handleCheckCurrentFile() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showWarningMessage('请先打开一个 Markdown 文件');
        return;
    }
    if (!editor.document.fileName.endsWith('.md')) {
        vscode.window.showWarningMessage('请打开一个 Markdown 文件');
        return;
    }
    try {
        vscode.window.showInformationMessage('正在分析当前文件的命名实体...');
        const result = await entityAnalyzer.analyzeDocument(editor.document);
        // 更新视图
        entityViewProvider.updateEntities(result);
        vscode.window.showInformationMessage(`分析完成！发现 ${result.entities.length} 个命名实体`);
    }
    catch (error) {
        console.error('分析当前文件失败:', error);
        let errorMessage = '分析失败';
        if (error.message.includes('超时')) {
            errorMessage = '分析超时，请检查 Ollama 服务是否正常运行';
        }
        else if (error.message.includes('连接')) {
            errorMessage = '无法连接到 Ollama 服务，请确保服务已启动';
        }
        else if (error.message.includes('模型')) {
            errorMessage = '模型不存在，请检查配置';
        }
        else {
            errorMessage = `分析失败: ${error.message}`;
        }
        vscode.window.showErrorMessage(errorMessage);
    }
}
async function handleAnalyzeAllChapters() {
    try {
        vscode.window.showInformationMessage('正在分析所有章节的命名实体...');
        // 查找所有 Markdown 文件
        const markdownFiles = await vscode.workspace.findFiles('**/*.md', '**/node_modules/**');
        if (markdownFiles.length === 0) {
            vscode.window.showWarningMessage('未找到 Markdown 文件');
            return;
        }
        const allResults = [];
        let processedCount = 0;
        // 显示进度
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: "分析命名实体",
            cancellable: true
        }, async (progress, token) => {
            for (const file of markdownFiles) {
                if (token.isCancellationRequested) {
                    break;
                }
                try {
                    const document = await vscode.workspace.openTextDocument(file);
                    const result = await entityAnalyzer.analyzeDocument(document);
                    allResults.push({
                        file: file.fsPath,
                        fileName: file.path.split('/').pop() || file.path.split('\\').pop(),
                        entities: result.entities,
                        summary: result.summary
                    });
                    processedCount++;
                    progress.report({
                        increment: 100 / markdownFiles.length,
                        message: `已处理 ${processedCount}/${markdownFiles.length} 个文件`
                    });
                }
                catch (error) {
                    console.error(`处理文件 ${file.fsPath} 时出错:`, error);
                }
            }
        });
        // 更新视图显示所有结果
        entityViewProvider.updateAllEntities(allResults);
        const totalEntities = allResults.reduce((sum, result) => sum + result.entities.length, 0);
        vscode.window.showInformationMessage(`分析完成！处理了 ${processedCount} 个文件，发现 ${totalEntities} 个命名实体`);
    }
    catch (error) {
        vscode.window.showErrorMessage(`分析失败: ${error}`);
    }
}
async function handleExtractTitles() {
    try {
        vscode.window.showInformationMessage('正在提取所有标题...');
        const titleStructure = await titleExtractor.extractTitlesFromAllFiles();
        // 更新标题视图
        titleViewProvider.updateTitleStructure(titleStructure);
        vscode.window.showInformationMessage(`标题提取完成！处理了 ${titleStructure.fileCount} 个文件，发现 ${titleStructure.totalTitles} 个标题`);
    }
    catch (error) {
        console.error('提取标题失败:', error);
        vscode.window.showErrorMessage(`提取标题失败: ${error.message}`);
    }
}
async function handleExtractThirdLevelTitles() {
    try {
        vscode.window.showInformationMessage('正在提取三级标题...');
        const titleStructure = await titleExtractor.extractTitlesFromAllFiles();
        const thirdLevelTitles = titleExtractor.getThirdLevelTitles(titleStructure.titles);
        if (thirdLevelTitles.length === 0) {
            vscode.window.showWarningMessage('未找到三级标题');
            return;
        }
        // 更新标题视图
        titleViewProvider.updateTitleStructure(titleStructure);
        // 生成三级标题列表文本
        const thirdLevelTitlesText = titleExtractor.formatThirdLevelTitles(titleStructure.titles);
        // 创建新文档显示三级标题
        const doc = await vscode.workspace.openTextDocument({
            content: thirdLevelTitlesText,
            language: 'markdown'
        });
        await vscode.window.showTextDocument(doc);
        vscode.window.showInformationMessage(`三级标题提取完成！找到 ${thirdLevelTitles.length} 个三级标题`);
    }
    catch (error) {
        console.error('提取三级标题失败:', error);
        vscode.window.showErrorMessage(`提取三级标题失败: ${error.message}`);
    }
}
async function checkAIServiceConnection() {
    try {
        const status = await aiServiceManager.getServiceStatus();
        if (!status.isConnected) {
            const action = await vscode.window.showWarningMessage(`无法连接到 ${status.displayName}。${status.errorMessage}`, '打开设置', '切换服务');
            if (action === '打开设置') {
                vscode.commands.executeCommand('workbench.action.openSettings', 'editor-assistant');
            }
            else if (action === '切换服务') {
                await switchAIService();
            }
        }
    }
    catch (error) {
        console.error('检查 AI 服务连接时出错:', error);
    }
}
async function updateStatusBar(statusBar) {
    try {
        const status = await aiServiceManager.getServiceStatus();
        const statusIcon = status.isConnected ? "$(check)" : "$(error)";
        statusBar.text = `${statusIcon} Editor Assistant (${status.displayName})`;
        statusBar.tooltip = status.isConnected
            ? `Editor Assistant - ${status.displayName} 已连接`
            : `Editor Assistant - ${status.displayName} 连接失败: ${status.errorMessage}`;
    }
    catch (error) {
        statusBar.text = "$(error) Editor Assistant";
        statusBar.tooltip = "Editor Assistant - 服务状态未知";
    }
}
async function switchAIService() {
    const services = aiServiceManager.getAvailableServices();
    const serviceItems = services.map(service => ({
        label: service.displayName,
        description: service.description,
        service: service.provider,
        isConfigured: service.isConfigured
    }));
    const selected = await vscode.window.showQuickPick(serviceItems, {
        placeHolder: '选择 AI 服务提供商',
        matchOnDescription: true
    });
    if (selected) {
        if (!selected.isConfigured) {
            vscode.window.showWarningMessage(`${selected.label} 未配置，请先在设置中配置相关参数`, '打开设置').then(action => {
                if (action === '打开设置') {
                    vscode.commands.executeCommand('workbench.action.openSettings', 'editor-assistant');
                }
            });
            return;
        }
        const success = await aiServiceManager.switchProvider(selected.service);
        if (success) {
            vscode.window.showInformationMessage(`已切换到 ${selected.label}`);
            // 更新状态栏
            const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
            updateStatusBar(statusBar);
        }
        else {
            vscode.window.showErrorMessage(`切换到 ${selected.label} 失败，请检查服务状态`);
        }
    }
}
function deactivate() {
    console.log('Editor Assistant 扩展已停用');
}
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map