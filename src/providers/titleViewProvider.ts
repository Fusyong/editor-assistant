import * as vscode from 'vscode';
import { TitleInfo, TitleStructure } from '../services/titleExtractor';

export class TitleViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'editor-assistant.titleView';
    
    private _view?: vscode.WebviewView;
    private _titleStructure?: TitleStructure;
    
    constructor(private readonly _extensionUri: vscode.Uri) {}
    
    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;
        
        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };
        
        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);
        
        // 处理来自webview的消息
        webviewView.webview.onDidReceiveMessage(
            message => {
                switch (message.command) {
                    case 'openFile':
                        this.openFileAtLine(message.filePath, message.lineNumber);
                        return;
                    case 'copyTitle':
                        this.copyTitleToClipboard(message.title);
                        return;
                }
            },
            undefined,
            []
        );
    }
    
    public updateTitleStructure(titleStructure: TitleStructure) {
        this._titleStructure = titleStructure;
        
        if (this._view) {
            this._view.webview.html = this._getHtmlForWebview(this._view.webview);
        }
    }
    
    private openFileAtLine(filePath: string, lineNumber: number) {
        vscode.workspace.openTextDocument(filePath).then(doc => {
            vscode.window.showTextDocument(doc).then(editor => {
                const position = new vscode.Position(lineNumber - 1, 0);
                editor.selection = new vscode.Selection(position, position);
                editor.revealRange(new vscode.Range(position, position));
            });
        });
    }
    
    private copyTitleToClipboard(title: string) {
        vscode.env.clipboard.writeText(title).then(() => {
            vscode.window.showInformationMessage('标题已复制到剪贴板');
        });
    }
    
    private _getHtmlForWebview(webview: vscode.Webview) {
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
    
    private _getEmptyHtml(webview: vscode.Webview) {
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
    
    private _getThirdLevelTitles(titles: TitleInfo[]): TitleInfo[] {
        const thirdLevelTitles: TitleInfo[] = [];
        
        for (const title of titles) {
            this._collectThirdLevelTitles(title, thirdLevelTitles);
        }
        
        return thirdLevelTitles;
    }
    
    private _collectThirdLevelTitles(title: TitleInfo, result: TitleInfo[]): void {
        if (title.level === 3) {
            result.push(title);
        }
        
        for (const child of title.children) {
            this._collectThirdLevelTitles(child, result);
        }
    }
    
    private _generateTitlesHtml(titles: TitleInfo[]): string {
        if (titles.length === 0) {
            return '<p>未找到标题</p>';
        }
        
        let html = '';
        for (const title of titles) {
            html += this._generateTitleItemHtml(title);
        }
        
        return html;
    }
    
    private _generateThirdLevelTitlesHtml(thirdLevelTitles: TitleInfo[]): string {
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
    
    private _generateTitleItemHtml(title: TitleInfo): string {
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
