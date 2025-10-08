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
exports.TitleViewProvider = void 0;
const vscode = __importStar(require("vscode"));
class TitleViewProvider {
    constructor(_extensionUri) {
        this._extensionUri = _extensionUri;
    }
    resolveWebviewView(webviewView, context, _token) {
        this._view = webviewView;
        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };
        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);
        // 处理来自webview的消息
        webviewView.webview.onDidReceiveMessage(message => {
            switch (message.command) {
                case 'openFile':
                    this.openFileAtLine(message.filePath, message.lineNumber);
                    return;
                case 'copyTitle':
                    this.copyTitleToClipboard(message.title);
                    return;
            }
        }, undefined, []);
    }
    updateTitleStructure(titleStructure) {
        this._titleStructure = titleStructure;
        if (this._view) {
            this._view.webview.html = this._getHtmlForWebview(this._view.webview);
        }
    }
    openFileAtLine(filePath, lineNumber) {
        vscode.workspace.openTextDocument(filePath).then(doc => {
            vscode.window.showTextDocument(doc).then(editor => {
                const position = new vscode.Position(lineNumber - 1, 0);
                editor.selection = new vscode.Selection(position, position);
                editor.revealRange(new vscode.Range(position, position));
            });
        });
    }
    copyTitleToClipboard(title) {
        vscode.env.clipboard.writeText(title).then(() => {
            vscode.window.showInformationMessage('标题已复制到剪贴板');
        });
    }
    _getHtmlForWebview(webview) {
        const titleStructure = this._titleStructure;
        if (!titleStructure) {
            return this._getEmptyHtml(webview);
        }
        const thirdLevelTitles = this._getThirdLevelTitles(titleStructure.titles);
        const allTitlesHtml = this._generateTitlesHtml(titleStructure.titles);
        const thirdLevelTitlesHtml = this._generateThirdLevelTitlesHtml(thirdLevelTitles);
        return `<!DOCTYPE html>
        <html lang="zh-CN">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>标题结构</title>
            <style>
                body {
                    font-family: var(--vscode-font-family);
                    font-size: var(--vscode-font-size);
                    color: var(--vscode-foreground);
                    background-color: var(--vscode-editor-background);
                    margin: 0;
                    padding: 10px;
                }
                
                .header {
                    margin-bottom: 15px;
                    padding-bottom: 10px;
                    border-bottom: 1px solid var(--vscode-panel-border);
                }
                
                .summary {
                    font-size: 12px;
                    color: var(--vscode-descriptionForeground);
                    margin-bottom: 10px;
                }
                
                .tabs {
                    display: flex;
                    margin-bottom: 10px;
                }
                
                .tab {
                    padding: 5px 10px;
                    cursor: pointer;
                    border: 1px solid var(--vscode-panel-border);
                    background-color: var(--vscode-tab-inactiveBackground);
                    color: var(--vscode-tab-inactiveForeground);
                    margin-right: 2px;
                }
                
                .tab.active {
                    background-color: var(--vscode-tab-activeBackground);
                    color: var(--vscode-tab-activeForeground);
                }
                
                .tab-content {
                    display: none;
                }
                
                .tab-content.active {
                    display: block;
                }
                
                .title-item {
                    margin: 5px 0;
                    padding: 5px;
                    border-radius: 3px;
                    cursor: pointer;
                    transition: background-color 0.2s;
                }
                
                .title-item:hover {
                    background-color: var(--vscode-list-hoverBackground);
                }
                
                .title-text {
                    font-weight: bold;
                    margin-bottom: 2px;
                }
                
                .title-meta {
                    font-size: 11px;
                    color: var(--vscode-descriptionForeground);
                }
                
                .title-level-1 { margin-left: 0px; }
                .title-level-2 { margin-left: 15px; }
                .title-level-3 { margin-left: 30px; }
                .title-level-4 { margin-left: 45px; }
                .title-level-5 { margin-left: 60px; }
                .title-level-6 { margin-left: 75px; }
                
                .copy-btn {
                    background: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border: none;
                    padding: 2px 6px;
                    border-radius: 2px;
                    cursor: pointer;
                    font-size: 10px;
                    margin-left: 5px;
                }
                
                .copy-btn:hover {
                    background: var(--vscode-button-hoverBackground);
                }
                
                .stats {
                    display: flex;
                    gap: 15px;
                    margin-bottom: 10px;
                    font-size: 12px;
                }
                
                .stat-item {
                    color: var(--vscode-descriptionForeground);
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h3>📚 书稿标题结构</h3>
                <div class="summary">${titleStructure.summary}</div>
                <div class="stats">
                    <div class="stat-item">📄 文件数: ${titleStructure.fileCount}</div>
                    <div class="stat-item">📝 标题总数: ${titleStructure.totalTitles}</div>
                    <div class="stat-item">📊 最大层级: ${titleStructure.maxLevel}</div>
                    <div class="stat-item">🎯 三级标题: ${thirdLevelTitles.length}</div>
                </div>
            </div>
            
            <div class="tabs">
                <div class="tab active" onclick="showTab('all')">全部标题</div>
                <div class="tab" onclick="showTab('third')">三级标题</div>
            </div>
            
            <div id="all-titles" class="tab-content active">
                ${allTitlesHtml}
            </div>
            
            <div id="third-titles" class="tab-content">
                ${thirdLevelTitlesHtml}
            </div>
            
            <script>
                function showTab(tabName) {
                    // 隐藏所有标签页内容
                    document.querySelectorAll('.tab-content').forEach(content => {
                        content.classList.remove('active');
                    });
                    
                    // 移除所有标签的激活状态
                    document.querySelectorAll('.tab').forEach(tab => {
                        tab.classList.remove('active');
                    });
                    
                    // 显示选中的标签页
                    document.getElementById(tabName + '-titles').classList.add('active');
                    event.target.classList.add('active');
                }
                
                function openFile(filePath, lineNumber) {
                    vscode.postMessage({
                        command: 'openFile',
                        filePath: filePath,
                        lineNumber: lineNumber
                    });
                }
                
                function copyTitle(title) {
                    vscode.postMessage({
                        command: 'copyTitle',
                        title: title
                    });
                }
            </script>
        </body>
        </html>`;
    }
    _getEmptyHtml(webview) {
        return `<!DOCTYPE html>
        <html lang="zh-CN">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>标题结构</title>
            <style>
                body {
                    font-family: var(--vscode-font-family);
                    font-size: var(--vscode-font-size);
                    color: var(--vscode-foreground);
                    background-color: var(--vscode-editor-background);
                    margin: 0;
                    padding: 10px;
                    text-align: center;
                }
                .empty-message {
                    color: var(--vscode-descriptionForeground);
                    margin-top: 50px;
                }
            </style>
        </head>
        <body>
            <div class="empty-message">
                <h3>📚 标题结构</h3>
                <p>点击"提取三级标题"命令开始分析</p>
            </div>
        </body>
        </html>`;
    }
    _getThirdLevelTitles(titles) {
        const thirdLevelTitles = [];
        for (const title of titles) {
            this._collectThirdLevelTitles(title, thirdLevelTitles);
        }
        return thirdLevelTitles;
    }
    _collectThirdLevelTitles(title, result) {
        if (title.level === 3) {
            result.push(title);
        }
        for (const child of title.children) {
            this._collectThirdLevelTitles(child, result);
        }
    }
    _generateTitlesHtml(titles) {
        if (titles.length === 0) {
            return '<p>未找到标题</p>';
        }
        let html = '';
        for (const title of titles) {
            html += this._generateTitleItemHtml(title);
        }
        return html;
    }
    _generateThirdLevelTitlesHtml(thirdLevelTitles) {
        if (thirdLevelTitles.length === 0) {
            return '<p>未找到三级标题</p>';
        }
        let html = '<h4>三级标题列表</h4>';
        for (let i = 0; i < thirdLevelTitles.length; i++) {
            const title = thirdLevelTitles[i];
            const parentInfo = title.parentTitle ? ` (上级: ${title.parentTitle})` : '';
            html += `
                <div class="title-item" onclick="openFile('${title.filePath}', ${title.lineNumber})">
                    <div class="title-text">
                        ${i + 1}. ${title.text}
                        <button class="copy-btn" onclick="event.stopPropagation(); copyTitle('${title.text}')">复制</button>
                    </div>
                    <div class="title-meta">
                        ${title.fileName} (第${title.lineNumber}行)${parentInfo}
                    </div>
                </div>
            `;
        }
        return html;
    }
    _generateTitleItemHtml(title) {
        const levelClass = `title-level-${title.level}`;
        const parentInfo = title.parentTitle ? ` (上级: ${title.parentTitle})` : '';
        let html = `
            <div class="title-item ${levelClass}" onclick="openFile('${title.filePath}', ${title.lineNumber})">
                <div class="title-text">
                    ${'#'.repeat(title.level)} ${title.text}
                    <button class="copy-btn" onclick="event.stopPropagation(); copyTitle('${title.text}')">复制</button>
                </div>
                <div class="title-meta">
                    ${title.fileName} (第${title.lineNumber}行)${parentInfo}
                </div>
        `;
        if (title.children.length > 0) {
            html += '<div style="margin-left: 15px;">';
            for (const child of title.children) {
                html += this._generateTitleItemHtml(child);
            }
            html += '</div>';
        }
        html += '</div>';
        return html;
    }
}
exports.TitleViewProvider = TitleViewProvider;
TitleViewProvider.viewType = 'editor-assistant.titleView';
//# sourceMappingURL=titleViewProvider.js.map