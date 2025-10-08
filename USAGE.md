# Editor Assistant 使用指南

## 快速开始

### 1. 环境准备

#### 选择AI服务提供商

编辑器助手支持两种AI服务提供商：

**选项1：Ollama（本地服务，推荐）**
- 支持离线使用
- 无需API密钥
- 需要本地安装Ollama

**选项2：DeepSeek API（云端服务）**
- 需要网络连接
- 需要API密钥
- 无需本地安装

#### 安装Ollama（如果选择本地服务）
```bash
# Windows (PowerShell)
winget install Ollama.Ollama

# 或者下载安装包
# https://ollama.ai/download
```

#### 下载Ollama模型（如果选择本地服务）
```bash
ollama pull llama3.2:3b
```

#### 获取DeepSeek API密钥（如果选择云端服务）
1. 访问 [DeepSeek Platform](https://platform.deepseek.com/api_keys)
2. 注册账号并创建API密钥
3. 在VSCode设置中配置API密钥

### 2. 安装和编译扩展

#### 方法一：使用设置脚本（推荐）
```bash
# Windows
scripts\setup.bat

# Linux/Mac
chmod +x scripts/setup.sh
./scripts/setup.sh
```

#### 方法二：手动安装
```bash
# 安装依赖
npm install

# 编译项目
npm run compile

# 测试Ollama连接
npm run test-ollama
```

### 3. 启动扩展

1. 在VSCode中打开此项目
2. 按 `F5` 启动扩展开发主机
3. 在新窗口中打开包含Markdown文件的工作区

## 功能使用

### 分析单个文件

1. 打开一个Markdown文件
2. 右键选择"检查当前文件命名实体"
3. 查看侧边栏的"命名实体"面板

### 批量分析所有章节

1. 在资源管理器中右键选择"分析所有章节命名实体"
2. 等待分析完成
3. 查看汇总结果

### 标题结构分析

#### 提取所有标题
1. 在资源管理器中右键选择"提取所有标题"
2. 查看侧边栏的"标题结构"面板
3. 浏览完整的标题层次结构

#### 提取三级标题
1. 在资源管理器中右键选择"提取三级标题"
2. 系统会自动打开一个新文档，显示所有三级标题的列表
3. 每个三级标题包含：
   - 标题文本
   - 上级标题信息
   - 所在文件名
   - 行号位置

### 查看分析结果

#### 命名实体面板
在侧边栏的"命名实体"面板中，您可以：

- 查看所有识别的命名实体
- 按类型过滤实体（人名、地名、机构等）
- 查看实体的出现频率和上下文
- 导出分析结果为JSON格式

#### 标题结构面板
在侧边栏的"标题结构"面板中，您可以：

- 查看完整的标题树结构
- 按标签页切换查看"全部标题"或"三级标题"
- 点击标题快速跳转到对应位置
- 复制标题文本到剪贴板
- 查看统计信息（文件数、标题总数、最大层级等）

## 配置选项

在VSCode设置中搜索"editor-assistant"可以配置：

### AI服务提供商设置
- **AI Provider**: 选择AI服务提供商（ollama 或 deepseek）
- **切换AI服务**: 使用命令面板（Ctrl+Shift+P）搜索"切换AI服务"

### Ollama设置（本地服务）
- **Ollama URL**: Ollama服务地址（默认：http://localhost:11434）
- **Model**: 使用的Ollama模型名称（默认：gemma3:1b）
- **Max Tokens**: 最大生成令牌数（默认：2000）

### DeepSeek设置（云端服务）
- **DeepSeek API Key**: DeepSeek API密钥（必填）
- **DeepSeek Model**: 使用的DeepSeek模型（默认：deepseek-chat）
  - `deepseek-chat`: DeepSeek-V3.2-Exp 非思考模式
  - `deepseek-reasoner`: DeepSeek-V3.2-Exp 思考模式
  - `deepseek-chat-v3.1`: V3.1-Terminus 非思考模式
  - `deepseek-reasoner-v3.1`: V3.1-Terminus 思考模式
- **DeepSeek Max Tokens**: DeepSeek最大生成令牌数（默认：2000）

## 测试文件

项目包含示例Markdown文件用于测试：

- `test-chapters/第一章-引言.md`
- `test-chapters/第二章-技术基础.md`
- `test-chapters/第三章-大语言模型.md`

## 故障排除

### AI服务连接失败

#### Ollama连接失败

1. 确保Ollama服务正在运行：
   ```bash
   ollama serve
   ```

2. 检查模型是否已下载：
   ```bash
   ollama list
   ```

3. 测试Ollama连接：
   ```bash
   npm run test-ollama
   ```

#### DeepSeek API连接失败

1. 检查API密钥是否正确配置
2. 确认网络连接正常
3. 验证API密钥是否有效：
   - 访问 [DeepSeek Platform](https://platform.deepseek.com/api_keys)
   - 检查密钥状态和余额

4. 检查模型名称是否正确
5. 确认请求频率未超限

### 分析结果为空

1. 检查文档内容是否包含命名实体
2. 尝试使用更大的模型（如llama3.2:7b）
3. 调整maxTokens设置

### 扩展无法启动

1. 确保已正确编译：
   ```bash
   npm run compile
   ```

2. 检查VSCode版本是否兼容（需要1.80.0+）

3. 查看VSCode开发者控制台的错误信息

## 开发调试

### 查看日志

1. 打开VSCode开发者工具（Ctrl+Shift+I）
2. 查看Console标签页的日志输出

### 修改配置

1. 修改`src/services/ollamaService.ts`中的默认配置
2. 重新编译：`npm run compile`
3. 重启扩展

### 添加新功能

1. 在`src/services/`中添加新的服务类
2. 在`src/extension.ts`中注册新命令
3. 在`package.json`中添加命令定义

## 性能优化

### 模型选择

#### Ollama模型
- **llama3.2:3b**: 快速，适合简单任务
- **llama3.2:7b**: 平衡，推荐使用
- **llama3.2:13b**: 高质量，需要更多资源

#### DeepSeek模型
- **deepseek-chat**: 通用对话模型，适合大多数任务
- **deepseek-reasoner**: 推理模式，适合复杂分析任务
- **deepseek-chat-v3.1**: V3.1版本，稳定可靠
- **deepseek-reasoner-v3.1**: V3.1推理模式

### 批处理优化

- 避免同时处理过多文件
- 使用进度条监控处理状态
- 考虑文件大小，大文件可能需要更长时间

## 扩展功能

### 自定义实体类型

在`src/services/entityAnalyzer.ts`中可以：

1. 修改实体类型定义
2. 添加新的实体识别规则
3. 自定义实体描述生成

### 添加新的分析功能

1. 创建新的分析器类
2. 实现分析接口
3. 在扩展中集成新功能

## 常见问题

**Q: 为什么分析速度很慢？**
A: 大语言模型需要大量计算资源，建议使用GPU加速或选择较小的模型。

**Q: 可以分析其他格式的文件吗？**
A: 目前只支持Markdown格式，可以扩展支持其他格式。

**Q: 如何提高实体识别准确性？**
A: 使用更大的模型，或者提供更详细的提示词。

**Q: 可以离线使用吗？**
A: 是的，使用Ollama本地模型完全支持离线使用。DeepSeek API需要网络连接。

**Q: 如何切换AI服务提供商？**
A: 使用命令面板（Ctrl+Shift+P）搜索"切换AI服务"，或在设置中修改"AI Provider"选项。

**Q: DeepSeek API和Ollama哪个更好？**
A: Ollama适合离线使用和隐私保护，DeepSeek API通常提供更好的性能和更丰富的模型选择。
