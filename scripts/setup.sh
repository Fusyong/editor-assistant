#!/bin/bash

echo "🚀 Editor Assistant 设置脚本"
echo "================================"

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未找到Node.js，请先安装Node.js"
    exit 1
fi

echo "✅ Node.js已安装: $(node --version)"

# 检查npm
if ! command -v npm &> /dev/null; then
    echo "❌ 未找到npm，请先安装npm"
    exit 1
fi

echo "✅ npm已安装: $(npm --version)"

# 安装依赖
echo "📦 安装项目依赖..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ 依赖安装失败"
    exit 1
fi

echo "✅ 依赖安装完成"

# 编译项目
echo "🔨 编译项目..."
npm run compile

if [ $? -ne 0 ]; then
    echo "❌ 项目编译失败"
    exit 1
fi

echo "✅ 项目编译完成"

# 检查Ollama
echo "🤖 检查Ollama..."
if command -v ollama &> /dev/null; then
    echo "✅ Ollama已安装: $(ollama --version)"
    
    # 检查模型
    if ollama list | grep -q "llama3.2:3b"; then
        echo "✅ 模型llama3.2:3b已安装"
    else
        echo "📥 下载模型llama3.2:3b..."
        ollama pull llama3.2:3b
    fi
else
    echo "⚠️  未找到Ollama，请先安装Ollama:"
    echo "   curl -fsSL https://ollama.ai/install.sh | sh"
    echo "   然后运行: ollama pull llama3.2:3b"
fi

# 测试Ollama连接
echo "🧪 测试Ollama连接..."
npm run test-ollama

echo ""
echo "🎉 设置完成！"
echo ""
echo "使用方法："
echo "1. 在VSCode中打开此项目"
echo "2. 按F5启动扩展开发主机"
echo "3. 在新窗口中打开包含Markdown文件的工作区"
echo "4. 使用右键菜单或命令面板执行分析命令"
