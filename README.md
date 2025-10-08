# Editor Assistant - AI辅助图书编辑工具

一个基于VSCode扩展的多智能体AI应用，专门用于辅助编辑人员整理、编辑、校对图书稿件。

## 功能特性

- 🔍 **命名实体识别**：自动识别和提取文档中的人名、地名、机构名、专业术语等
- 📚 **多文件处理**：支持批量处理多个Markdown章节文件
- 📖 **标题结构分析**：自动提取和分析书稿的标题层次结构
- 🎯 **三级标题梳理**：专门提取三级标题，便于编辑整理
- 🤖 **本地AI模型**：使用Ollama本地模型，保护数据隐私
- 📊 **可视化界面**：直观的实体分析和标题结构展示
- 📤 **数据导出**：支持将分析结果导出为JSON格式

## 技术架构

- **前端**：VSCode扩展 + TypeScript
- **AI服务**：Ollama本地模型
- **文档处理**：Markdown解析和文本分析
- **界面**：Webview + HTML/CSS/JavaScript

## 安装要求

### 1. 安装Ollama

请先安装并运行Ollama服务：

```bash
# 安装Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# 下载推荐模型
ollama pull llama3.2:3b
```

### 2. 安装扩展依赖

```bash
npm install
```

### 3. 编译扩展

```bash
npm run compile
```

## 使用方法

### 1. 启动扩展

1. 在VSCode中打开此项目
2. 按 `F5` 启动扩展开发主机
3. 在新窗口中打开包含Markdown文件的工作区

### 2. 分析单个文件

1. 打开一个Markdown文件
2. 右键选择"检查当前文件命名实体"
3. 查看侧边栏的"命名实体"面板

### 3. 批量分析

1. 在资源管理器中右键选择"分析所有章节命名实体"
2. 等待分析完成
3. 查看汇总结果

### 4. 标题结构分析

1. **提取所有标题**：在资源管理器中右键选择"提取所有标题"
2. **提取三级标题**：在资源管理器中右键选择"提取三级标题"
3. 查看侧边栏的"标题结构"面板，了解书稿的层次结构
4. 三级标题会以新文档形式打开，便于编辑和整理

## 配置选项

在VSCode设置中可以配置以下选项：

- `editor-assistant.ollamaUrl`：Ollama API地址（默认：http://localhost:11434）
- `editor-assistant.model`：使用的模型（默认：llama3.2:3b）
- `editor-assistant.maxTokens`：最大生成令牌数（默认：2000）

## 开发说明

### 项目结构

```
src/
├── extension.ts              # 扩展入口
├── services/                 # 服务层
│   ├── ollamaService.ts     # Ollama API服务
│   ├── entityAnalyzer.ts    # 实体分析器
│   └── titleExtractor.ts    # 标题提取器
└── providers/               # 提供者
    ├── entityViewProvider.ts # 实体视图提供者
    └── titleViewProvider.ts  # 标题视图提供者
```

### 开发命令

```bash
# 编译
npm run compile

# 监听模式
npm run watch

# 代码检查
npm run lint

# 测试
npm run test
```

## 测试文件

项目包含示例Markdown文件用于测试：

- `test-chapters/第一章-引言.md`
- `test-chapters/第二章-技术基础.md`
- `test-chapters/第三章-大语言模型.md`

## 注意事项

1. 确保Ollama服务正在运行
2. 首次使用可能需要下载模型，请耐心等待
3. 大文件分析可能需要较长时间
4. 建议使用性能较好的模型以获得更好的分析效果

## 许可证

MIT License
