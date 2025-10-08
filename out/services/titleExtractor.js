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
exports.TitleExtractor = void 0;
const vscode = __importStar(require("vscode"));
class TitleExtractor {
    /**
     * 从单个文档中提取标题
     */
    extractTitlesFromDocument(document) {
        const text = document.getText();
        // 标准化换行符，处理不同操作系统的换行符差异
        const normalizedText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
        const lines = normalizedText.split('\n');
        const titles = [];
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim(); // 去除首尾空白
            const titleMatch = line.match(/^(#{1,6})\s+(.+)$/);
            if (titleMatch) {
                const level = titleMatch[1].length;
                const text = titleMatch[2].trim();
                const fileName = document.fileName.split('/').pop() || document.fileName.split('\\').pop() || 'unknown';
                titles.push({
                    level,
                    text,
                    lineNumber: i + 1,
                    filePath: document.fileName,
                    fileName,
                    children: []
                });
            }
        }
        return this.buildTitleHierarchy(titles);
    }
    /**
     * 从多个文档中提取所有标题
     */
    async extractTitlesFromAllFiles() {
        try {
            // 查找所有 Markdown 文件
            const markdownFiles = await vscode.workspace.findFiles('**/*.md', '**/node_modules/**');
            if (markdownFiles.length === 0) {
                return {
                    titles: [],
                    totalTitles: 0,
                    maxLevel: 0,
                    fileCount: 0,
                    summary: '未找到 Markdown 文件'
                };
            }
            const allTitles = [];
            let processedCount = 0;
            // 处理每个文件
            for (const file of markdownFiles) {
                try {
                    const document = await vscode.workspace.openTextDocument(file);
                    const titles = this.extractTitlesFromDocument(document);
                    allTitles.push(...titles);
                    processedCount++;
                }
                catch (error) {
                    console.error(`处理文件 ${file.fsPath} 时出错:`, error);
                }
            }
            // 构建整体结构
            const structuredTitles = this.buildTitleHierarchy(allTitles);
            const maxLevel = Math.max(...allTitles.map(t => t.level), 0);
            return {
                titles: structuredTitles,
                totalTitles: allTitles.length,
                maxLevel,
                fileCount: processedCount,
                summary: this.generateSummary(structuredTitles, allTitles.length, processedCount)
            };
        }
        catch (error) {
            console.error('提取标题失败:', error);
            throw new Error(`提取标题失败: ${error}`);
        }
    }
    /**
     * 构建标题层次结构
     */
    buildTitleHierarchy(titles) {
        const result = [];
        const stack = [];
        for (const title of titles) {
            // 清理栈中比当前标题级别高或相等的标题
            while (stack.length > 0 && stack[stack.length - 1].level >= title.level) {
                stack.pop();
            }
            // 设置父标题
            if (stack.length > 0) {
                title.parentTitle = stack[stack.length - 1].text;
                stack[stack.length - 1].children.push(title);
            }
            else {
                result.push(title);
            }
            // 将当前标题加入栈
            stack.push(title);
        }
        return result;
    }
    /**
     * 生成标题结构摘要
     */
    generateSummary(titles, totalTitles, fileCount) {
        const levelCounts = {};
        // 统计各级别标题数量
        for (const title of titles) {
            this.countTitlesByLevel(title, levelCounts);
        }
        const levelSummary = Object.keys(levelCounts)
            .sort((a, b) => parseInt(a) - parseInt(b))
            .map(level => `第${level}级标题: ${levelCounts[parseInt(level)]}个`)
            .join(', ');
        return `共处理 ${fileCount} 个文件，提取到 ${totalTitles} 个标题。${levelSummary}`;
    }
    /**
     * 递归统计各级别标题数量
     */
    countTitlesByLevel(title, counts) {
        counts[title.level] = (counts[title.level] || 0) + 1;
        for (const child of title.children) {
            this.countTitlesByLevel(child, counts);
        }
    }
    /**
     * 获取三级标题列表
     */
    getThirdLevelTitles(titles) {
        const thirdLevelTitles = [];
        for (const title of titles) {
            this.collectThirdLevelTitles(title, thirdLevelTitles);
        }
        return thirdLevelTitles;
    }
    /**
     * 递归收集三级标题
     */
    collectThirdLevelTitles(title, result) {
        if (title.level === 3) {
            result.push(title);
        }
        for (const child of title.children) {
            this.collectThirdLevelTitles(child, result);
        }
    }
    /**
     * 格式化标题为树形结构文本
     */
    formatTitlesAsTree(titles, indent = '') {
        let result = '';
        for (const title of titles) {
            const prefix = '#'.repeat(title.level);
            const lineNumber = `(第${title.lineNumber}行)`;
            const fileName = `[${title.fileName}]`;
            result += `${indent}${prefix} ${title.text} ${lineNumber} ${fileName}\n`;
            if (title.children.length > 0) {
                result += this.formatTitlesAsTree(title.children, indent + '  ');
            }
        }
        return result;
    }
    /**
     * 格式化三级标题为列表
     */
    formatThirdLevelTitles(titles) {
        const thirdLevelTitles = this.getThirdLevelTitles(titles);
        if (thirdLevelTitles.length === 0) {
            return '未找到三级标题';
        }
        let result = `# 三级标题列表 (共${thirdLevelTitles.length}个)\n\n`;
        for (let i = 0; i < thirdLevelTitles.length; i++) {
            const title = thirdLevelTitles[i];
            const parentInfo = title.parentTitle ? ` (上级标题: ${title.parentTitle})` : '';
            result += `${i + 1}. **${title.text}**${parentInfo} - ${title.fileName} (第${title.lineNumber}行)\n`;
        }
        return result;
    }
}
exports.TitleExtractor = TitleExtractor;
//# sourceMappingURL=titleExtractor.js.map