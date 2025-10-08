import * as vscode from 'vscode';
import { AIService } from './aiServiceInterface';
import { AIServiceManager } from './aiServiceManager';

export interface NamedEntity {
    name: string;
    type: string;
    description: string;
    context: string;
    frequency: number;
    position: {
        start: number;
        end: number;
    };
}

export interface EntityAnalysisResult {
    entities: NamedEntity[];
    summary: string;
    filePath: string;
    fileName: string;
    analysisTime: Date;
}

export class EntityAnalyzer {
    private aiServiceManager: AIServiceManager;

    constructor(aiServiceManager: AIServiceManager) {
        this.aiServiceManager = aiServiceManager;
    }

    async analyzeDocument(document: vscode.TextDocument): Promise<EntityAnalysisResult> {
        const startTime = new Date();
        const text = document.getText();
        const fileName = document.fileName.split('/').pop() || document.fileName.split('\\').pop() || 'unknown';

        try {
            // 获取当前AI服务
            const aiService = this.aiServiceManager.getCurrentService();
            
            // 提取命名实体
            const entitiesJson = await aiService.extractEntities(text);
            const entities = this.parseEntities(entitiesJson, text);
            
            // 生成总结
            const summary = await aiService.summarizeEntities(entities);

            return {
                entities,
                summary,
                filePath: document.fileName,
                fileName,
                analysisTime: startTime
            };
        } catch (error) {
            console.error('文档分析失败:', error);
            throw new Error(`分析文档失败: ${error}`);
        }
    }

    private parseEntities(entitiesJson: string, originalText: string): NamedEntity[] {
        console.log('原始AI响应:', entitiesJson);
        
        try {
            // 清理响应文本，移除可能的 markdown 代码块标记
            let cleanedJson = entitiesJson.trim();
            console.log('清理前:', cleanedJson);
            
            // 移除 markdown 代码块标记
            if (cleanedJson.startsWith('```json')) {
                cleanedJson = cleanedJson.replace(/^```json\s*/, '');
            }
            if (cleanedJson.startsWith('```')) {
                cleanedJson = cleanedJson.replace(/^```\s*/, '');
            }
            if (cleanedJson.endsWith('```')) {
                cleanedJson = cleanedJson.replace(/\s*```$/, '');
            }
            
            // 移除可能的前缀文本（如"根据分析，以下是命名实体："等）
            const jsonStartPatterns = [
                /^[^{]*(\[)/,
                /^[^{]*(\{)/,
                /^.*?(\[.*\])/s,
                /^.*?(\{.*\})/s
            ];
            
            for (const pattern of jsonStartPatterns) {
                const match = cleanedJson.match(pattern);
                if (match) {
                    cleanedJson = cleanedJson.substring(match.index! + match[0].indexOf(match[1]));
                    break;
                }
            }
            
            // 尝试找到 JSON 数组或对象
            const arrayMatch = cleanedJson.match(/\[[\s\S]*\]/);
            const objectMatch = cleanedJson.match(/\{[\s\S]*\}/);
            
            if (arrayMatch) {
                cleanedJson = arrayMatch[0];
            } else if (objectMatch) {
                cleanedJson = objectMatch[0];
            }
            
            console.log('清理后:', cleanedJson);
            
            // 进一步清理：移除可能的尾随文本
            cleanedJson = cleanedJson.replace(/[^}\]]*$/, '');
            
            console.log('最终JSON:', cleanedJson);
            
            // 尝试解析JSON
            const parsed = JSON.parse(cleanedJson);
            console.log('解析成功:', parsed);
            
            if (Array.isArray(parsed)) {
                return parsed.map(entity => this.normalizeEntity(entity, originalText));
            } else if (parsed.entities && Array.isArray(parsed.entities)) {
                return parsed.entities.map((entity: any) => this.normalizeEntity(entity, originalText));
            } else {
                // 如果不是标准格式，尝试从文本中提取
                console.log('非标准格式，尝试文本解析');
                return this.extractEntitiesFromText(entitiesJson, originalText);
            }
        } catch (error) {
            console.warn('JSON解析失败，尝试文本解析:', error);
            console.warn('原始响应:', entitiesJson);
            return this.extractEntitiesFromText(entitiesJson, originalText);
        }
    }

    private normalizeEntity(entity: any, originalText: string): NamedEntity {
        const name = entity.name || entity.entity || entity.text || '';
        const type = entity.type || entity.label || 'UNKNOWN';
        const description = entity.description || entity.desc || '';
        const context = entity.context || this.findContext(originalText, name);
        const frequency = entity.frequency || this.countFrequency(originalText, name);
        
        const position = this.findPosition(originalText, name);

        return {
            name: name.trim(),
            type: type.toUpperCase(),
            description: description.trim(),
            context: context.trim(),
            frequency,
            position
        };
    }

    private extractEntitiesFromText(text: string, originalText: string): NamedEntity[] {
        console.log('开始文本解析回退模式');
        const entities: NamedEntity[] = [];
        
        // 尝试多种文本格式的解析
        const patterns = [
            // 标准格式：- 实体名 (类型): 描述
            /^[-*]\s*(.+?)\s*\(([^)]+)\):\s*(.+)$/,
            // 简化格式：- 实体名: 描述
            /^[-*]\s*(.+?):\s*(.+)$/,
            // 数字格式：1. 实体名 (类型): 描述
            /^\d+\.\s*(.+?)\s*\(([^)]+)\):\s*(.+)$/,
            // 冒号格式：实体名: 类型 - 描述
            /^(.+?):\s*([^-]+)\s*-\s*(.+)$/,
            // JSON片段格式：{"name":"实体名","type":"类型","description":"描述"}
            /"name"\s*:\s*"([^"]+)"[^}]*"type"\s*:\s*"([^"]+)"[^}]*"description"\s*:\s*"([^"]+)"/
        ];

        const lines = text.split('\n').filter(line => line.trim());
        
        for (const line of lines) {
            for (let i = 0; i < patterns.length; i++) {
                const match = line.match(patterns[i]);
                if (match) {
                    let name, type, description;
                    
                    if (i === 0 || i === 2) {
                        // 标准格式和数字格式
                        name = match[1].trim();
                        type = match[2].trim().toUpperCase();
                        description = match[3].trim();
                    } else if (i === 1) {
                        // 简化格式
                        name = match[1].trim();
                        type = 'UNKNOWN';
                        description = match[2].trim();
                    } else if (i === 3) {
                        // 冒号格式
                        name = match[1].trim();
                        type = match[2].trim().toUpperCase();
                        description = match[3].trim();
                    } else if (i === 4) {
                        // JSON片段格式
                        name = match[1].trim();
                        type = match[2].trim().toUpperCase();
                        description = match[3].trim();
                    }
                    
                    if (name && name.length > 0) {
                        entities.push({
                            name,
                            type: type || 'UNKNOWN',
                            description: description || '',
                            context: this.findContext(originalText, name),
                            frequency: this.countFrequency(originalText, name),
                            position: this.findPosition(originalText, name)
                        });
                    }
                    break; // 找到匹配就跳出内层循环
                }
            }
        }

        // 如果没有找到任何实体，尝试从原始文本中提取一些基本实体
        if (entities.length === 0) {
            console.log('未找到格式化的实体，尝试从原始文本提取');
            return this.extractBasicEntitiesFromText(originalText);
        }

        console.log(`文本解析找到 ${entities.length} 个实体`);
        return entities;
    }

    private extractBasicEntitiesFromText(text: string): NamedEntity[] {
        const entities: NamedEntity[] = [];
        
        // 简单的实体提取：查找可能的人名、地名等
        const patterns = [
            // 中文人名（2-4个字符）
            { regex: /[\u4e00-\u9fa5]{2,4}/g, type: 'PERSON' },
            // 英文人名（首字母大写）
            { regex: /\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/g, type: 'PERSON' },
            // 地名（包含"市"、"省"、"县"等）
            { regex: /[\u4e00-\u9fa5]+[市县省区州]/g, type: 'LOCATION' },
            // 机构名（包含"公司"、"大学"、"研究所"等）
            { regex: /[\u4e00-\u9fa5]+[公司大学学院研究所中心]/g, type: 'ORGANIZATION' },
            // 书名（包含《》）
            { regex: /《([^》]+)》/g, type: 'BOOK' }
        ];

        for (const pattern of patterns) {
            const matches = text.match(pattern.regex);
            if (matches) {
                for (const match of matches) {
                    const name = match.replace(/[《》]/g, '').trim();
                    if (name.length > 1) {
                        entities.push({
                            name,
                            type: pattern.type,
                            description: '',
                            context: this.findContext(text, name),
                            frequency: this.countFrequency(text, name),
                            position: this.findPosition(text, name)
                        });
                    }
                }
            }
        }

        // 去重
        const uniqueEntities = this.deduplicateEntities(entities);
        console.log(`基础实体提取找到 ${uniqueEntities.length} 个实体`);
        return uniqueEntities;
    }

    private findContext(text: string, entity: string): string {
        const index = text.toLowerCase().indexOf(entity.toLowerCase());
        if (index === -1) return '';

        const start = Math.max(0, index - 50);
        const end = Math.min(text.length, index + entity.length + 50);
        return text.substring(start, end).trim();
    }

    private countFrequency(text: string, entity: string): number {
        const regex = new RegExp(entity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        const matches = text.match(regex);
        return matches ? matches.length : 0;
    }

    private findPosition(text: string, entity: string): { start: number; end: number } {
        const index = text.toLowerCase().indexOf(entity.toLowerCase());
        if (index === -1) return { start: -1, end: -1 };
        
        return {
            start: index,
            end: index + entity.length
        };
    }

    // 合并多个文档的实体分析结果
    mergeAnalysisResults(results: EntityAnalysisResult[]): {
        allEntities: NamedEntity[];
        entitySummary: { [key: string]: NamedEntity[] };
        totalFiles: number;
        totalEntities: number;
        overallSummary: string;
    } {
        const allEntities: NamedEntity[] = [];
        const entitySummary: { [key: string]: NamedEntity[] } = {};

        // 合并所有实体
        for (const result of results) {
            allEntities.push(...result.entities);
        }

        // 按类型分组
        for (const entity of allEntities) {
            if (!entitySummary[entity.type]) {
                entitySummary[entity.type] = [];
            }
            entitySummary[entity.type].push(entity);
        }

        // 去重和合并相同实体
        const uniqueEntities = this.deduplicateEntities(allEntities);

        return {
            allEntities: uniqueEntities,
            entitySummary,
            totalFiles: results.length,
            totalEntities: uniqueEntities.length,
            overallSummary: this.generateOverallSummary(uniqueEntities, entitySummary)
        };
    }

    private deduplicateEntities(entities: NamedEntity[]): NamedEntity[] {
        const entityMap = new Map<string, NamedEntity>();

        for (const entity of entities) {
            const key = entity.name.toLowerCase();
            if (entityMap.has(key)) {
                const existing = entityMap.get(key)!;
                existing.frequency += entity.frequency;
                if (entity.description && !existing.description) {
                    existing.description = entity.description;
                }
            } else {
                entityMap.set(key, { ...entity });
            }
        }

        return Array.from(entityMap.values());
    }

    private generateOverallSummary(entities: NamedEntity[], entitySummary: { [key: string]: NamedEntity[] }): string {
        const typeCounts = Object.keys(entitySummary).map(type => 
            `${type}: ${entitySummary[type].length}个`
        ).join(', ');

        const topEntities = entities
            .sort((a, b) => b.frequency - a.frequency)
            .slice(0, 10)
            .map(entity => `${entity.name}(${entity.frequency}次)`)
            .join(', ');

        return `共发现 ${entities.length} 个命名实体，类型分布：${typeCounts}。高频实体：${topEntities}。`;
    }

    private fixCommonJsonIssues(json: string): string {
        // 修复常见的JSON格式问题
        let fixed = json;
        
        // 修复单引号为双引号
        fixed = fixed.replace(/'/g, '"');
        
        // 修复可能的尾随逗号
        fixed = fixed.replace(/,(\s*[}\]])/g, '$1');
        
        // 修复可能的缺失引号
        fixed = fixed.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');
        
        return fixed;
    }
}
