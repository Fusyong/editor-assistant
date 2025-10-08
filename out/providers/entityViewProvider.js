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
exports.EntityViewProvider = void 0;
const vscode = __importStar(require("vscode"));
class EntityViewProvider {
    constructor(_extensionUri, entityAnalyzer) {
        this._extensionUri = _extensionUri;
        this.currentEntities = null;
        this.allEntities = [];
        this.entityAnalyzer = entityAnalyzer;
    }
    resolveWebviewView(webviewView, context, _token) {
        this._view = webviewView;
        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [
                this._extensionUri
            ]
        };
        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);
        // 处理来自webview的消息
        webviewView.webview.onDidReceiveMessage(message => {
            switch (message.command) {
                case 'refresh':
                    this.refreshView();
                    return;
                case 'export':
                    this.exportEntities();
                    return;
                case 'filter':
                    this.filterEntities(message.type);
                    return;
            }
        }, undefined, []);
    }
    updateEntities(result) {
        this.currentEntities = result;
        this.allEntities = [result];
        this.refreshView();
    }
    updateAllEntities(results) {
        this.allEntities = results;
        this.currentEntities = null;
        this.refreshView();
    }
    refreshView() {
        if (this._view) {
            this._view.webview.html = this._getHtmlForWebview(this._view.webview);
        }
    }
    exportEntities() {
        if (this.allEntities.length === 0) {
            vscode.window.showWarningMessage('没有可导出的实体数据');
            return;
        }
        const exportData = {
            timestamp: new Date().toISOString(),
            totalFiles: this.allEntities.length,
            entities: this.allEntities
        };
        const content = JSON.stringify(exportData, null, 2);
        vscode.workspace.openTextDocument({
            content: content,
            language: 'json'
        }).then(doc => {
            vscode.window.showTextDocument(doc);
        });
    }
    filterEntities(type) {
        // 实现实体过滤逻辑
        this.refreshView();
    }
    _getHtmlForWebview(webview) {
        const entities = this.currentEntities ? this.currentEntities.entities :
            this.allEntities.flatMap(result => result.entities);
        const summary = this.currentEntities ? this.currentEntities.summary :
            this.generateOverallSummary();
        return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>命名实体分析</title>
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
        
        .title {
            font-size: 16px;
            font-weight: bold;
            margin-bottom: 5px;
        }
        
        .summary {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            margin-bottom: 10px;
        }
        
        .controls {
            display: flex;
            gap: 10px;
            margin-bottom: 15px;
        }
        
        .btn {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 5px 10px;
            border-radius: 3px;
            cursor: pointer;
            font-size: 12px;
        }
        
        .btn:hover {
            background-color: var(--vscode-button-hoverBackground);
        }
        
        .filter-select {
            background-color: var(--vscode-dropdown-background);
            color: var(--vscode-dropdown-foreground);
            border: 1px solid var(--vscode-dropdown-border);
            padding: 5px;
            border-radius: 3px;
        }
        
        .entity-list {
            max-height: 400px;
            overflow-y: auto;
        }
        
        .entity-item {
            background-color: var(--vscode-list-hoverBackground);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 3px;
            padding: 10px;
            margin-bottom: 8px;
        }
        
        .entity-name {
            font-weight: bold;
            color: var(--vscode-textLink-foreground);
            margin-bottom: 5px;
        }
        
        .entity-type {
            display: inline-block;
            background-color: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
            padding: 2px 6px;
            border-radius: 10px;
            font-size: 10px;
            margin-right: 8px;
        }
        
        .entity-frequency {
            color: var(--vscode-descriptionForeground);
            font-size: 11px;
        }
        
        .entity-description {
            margin-top: 5px;
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
        }
        
        .entity-context {
            margin-top: 5px;
            font-size: 11px;
            color: var(--vscode-descriptionForeground);
            font-style: italic;
            background-color: var(--vscode-textBlockQuote-background);
            padding: 5px;
            border-radius: 3px;
        }
        
        .no-entities {
            text-align: center;
            color: var(--vscode-descriptionForeground);
            padding: 20px;
        }
        
        .stats {
            display: flex;
            gap: 15px;
            margin-bottom: 15px;
            font-size: 12px;
        }
        
        .stat-item {
            background-color: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
            padding: 5px 10px;
            border-radius: 10px;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="title">命名实体分析</div>
        <div class="summary">${summary}</div>
    </div>
    
    <div class="stats">
        <div class="stat-item">总实体: ${entities.length}</div>
        <div class="stat-item">文件数: ${this.allEntities.length}</div>
    </div>
    
    <div class="controls">
        <button class="btn" onclick="refreshData()">刷新</button>
        <button class="btn" onclick="exportData()">导出</button>
        <select class="filter-select" onchange="filterByType(this.value)">
            <option value="">所有类型</option>
            <option value="PERSON">人名</option>
            <option value="LOCATION">地名</option>
            <option value="ORGANIZATION">机构</option>
            <option value="BOOK">书名</option>
            <option value="TERM">术语</option>
        </select>
    </div>
    
    <div class="entity-list" id="entityList">
        ${this.renderEntities(entities)}
    </div>
    
    <script>
        const vscode = acquireVsCodeApi();
        
        function refreshData() {
            vscode.postMessage({ command: 'refresh' });
        }
        
        function exportData() {
            vscode.postMessage({ command: 'export' });
        }
        
        function filterByType(type) {
            vscode.postMessage({ command: 'filter', type: type });
        }
        
        // 实体点击事件
        function onEntityClick(entityName) {
            // 在编辑器中搜索该实体
            vscode.postMessage({ 
                command: 'searchEntity', 
                entityName: entityName 
            });
        }
    </script>
</body>
</html>`;
    }
    renderEntities(entities) {
        if (entities.length === 0) {
            return '<div class="no-entities">暂无命名实体数据</div>';
        }
        return entities.map(entity => `
            <div class="entity-item" onclick="onEntityClick('${entity.name}')">
                <div class="entity-name">${entity.name}</div>
                <div>
                    <span class="entity-type">${entity.type}</span>
                    <span class="entity-frequency">出现 ${entity.frequency} 次</span>
                </div>
                ${entity.description ? `<div class="entity-description">${entity.description}</div>` : ''}
                ${entity.context ? `<div class="entity-context">"${entity.context}"</div>` : ''}
            </div>
        `).join('');
    }
    generateOverallSummary() {
        if (this.allEntities.length === 0) {
            return '暂无分析数据';
        }
        const totalEntities = this.allEntities.reduce((sum, result) => sum + result.entities.length, 0);
        const typeCounts = {};
        this.allEntities.forEach(result => {
            result.entities.forEach((entity) => {
                typeCounts[entity.type] = (typeCounts[entity.type] || 0) + 1;
            });
        });
        const typeSummary = Object.entries(typeCounts)
            .map(([type, count]) => `${type}: ${count}个`)
            .join(', ');
        return `共分析 ${this.allEntities.length} 个文件，发现 ${totalEntities} 个命名实体。类型分布：${typeSummary}。`;
    }
}
exports.EntityViewProvider = EntityViewProvider;
EntityViewProvider.viewType = 'editor-assistant.entityView';
//# sourceMappingURL=entityViewProvider.js.map