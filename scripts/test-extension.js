// 测试扩展的基本功能
const path = require('path');

// 模拟 VS Code 环境
const mockVSCode = {
    window: {
        showInformationMessage: (msg) => console.log('INFO:', msg),
        showWarningMessage: (msg) => console.log('WARN:', msg),
        showErrorMessage: (msg) => console.log('ERROR:', msg),
        createStatusBarItem: () => ({
            text: '',
            command: '',
            show: () => {},
            tooltip: ''
        })
    },
    workspace: {
        getConfiguration: (section) => ({
            get: (key, defaultValue) => {
                const config = {
                    'ollamaUrl': 'http://localhost:11434',
                    'model': 'gemma3:1b',
                    'maxTokens': 1000,
                    'aiProvider': 'OLLAMA'
                };
                return config[key] || defaultValue;
            }
        }),
        findFiles: (pattern, exclude) => Promise.resolve([
            { fsPath: 'test-chapters/第一章-引言.md', path: 'test-chapters/第一章-引言.md' },
            { fsPath: 'test-chapters/第二章-技术基础.md', path: 'test-chapters/第二章-技术基础.md' }
        ]),
        openTextDocument: (file) => Promise.resolve({
            fileName: file.fsPath,
            getText: () => '# 测试章节\n\n这是测试内容。'
        })
    },
    commands: {
        registerCommand: (command, handler) => {
            console.log(`注册命令: ${command}`);
            return { dispose: () => {} };
        },
        executeCommand: (command) => Promise.resolve()
    },
    window: {
        registerWebviewViewProvider: (viewId, provider) => {
            console.log(`注册视图提供者: ${viewId}`);
            return { dispose: () => {} };
        }
    },
    StatusBarAlignment: {
        Left: 1
    },
    ProgressLocation: {
        Notification: 1
    },
    CancellationToken: {
        isCancellationRequested: false
    },
    Uri: {
        file: (path) => ({ fsPath: path, path: path })
    }
};

// 设置全局变量
global.vscode = mockVSCode;

// 加载扩展
try {
    console.log('加载扩展...');
    const extension = require('../out/extension.js');
    
    // 模拟扩展上下文
    const mockContext = {
        extensionUri: mockVSCode.Uri.file(__dirname),
        subscriptions: []
    };
    
    console.log('激活扩展...');
    extension.activate(mockContext);
    
    console.log('✅ 扩展加载成功！');
    
} catch (error) {
    console.error('❌ 扩展加载失败:', error.message);
    console.error('错误堆栈:', error.stack);
}
