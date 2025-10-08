@echo off
echo 🚀 Editor Assistant 设置脚本
echo ================================

REM 检查Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未找到Node.js，请先安装Node.js
    pause
    exit /b 1
)

echo ✅ Node.js已安装
node --version

REM 检查npm
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未找到npm，请先安装npm
    pause
    exit /b 1
)

echo ✅ npm已安装
npm --version

REM 安装依赖
echo 📦 安装项目依赖...
npm install
if %errorlevel% neq 0 (
    echo ❌ 依赖安装失败
    pause
    exit /b 1
)

echo ✅ 依赖安装完成

REM 编译项目
echo 🔨 编译项目...
npm run compile
if %errorlevel% neq 0 (
    echo ❌ 项目编译失败
    pause
    exit /b 1
)

echo ✅ 项目编译完成

REM 检查Ollama
echo 🤖 检查Ollama...
ollama --version >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Ollama已安装
    ollama --version
    
    REM 检查模型
    ollama list | findstr "llama3.2:3b" >nul
    if %errorlevel% equ 0 (
        echo ✅ 模型llama3.2:3b已安装
    ) else (
        echo 📥 下载模型llama3.2:3b...
        ollama pull llama3.2:3b
    )
) else (
    echo ⚠️  未找到Ollama，请先安装Ollama
    echo    下载地址: https://ollama.ai/download
    echo    然后运行: ollama pull llama3.2:3b
)

REM 测试Ollama连接
echo 🧪 测试Ollama连接...
npm run test-ollama

echo.
echo 🎉 设置完成！
echo.
echo 使用方法：
echo 1. 在VSCode中打开此项目
echo 2. 按F5启动扩展开发主机
echo 3. 在新窗口中打开包含Markdown文件的工作区
echo 4. 使用右键菜单或命令面板执行分析命令

pause
