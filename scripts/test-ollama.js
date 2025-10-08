const axios = require('axios');

async function testOllamaConnection() {
    const baseUrl = 'http://localhost:11434';
    
    try {
        console.log('正在检查Ollama连接...');
        
        // 检查服务是否运行
        const response = await axios.get(`${baseUrl}/api/tags`, {
            timeout: 5000
        });
        
        console.log('✅ Ollama服务正在运行');
        console.log('可用模型:', response.data.models.map(m => m.name).join(', '));
        
        // 测试模型生成
        console.log('\n正在测试模型生成...');
        const generateResponse = await axios.post(`${baseUrl}/api/generate`, {
            model: 'llama3.2:3b',
            prompt: '请简单介绍一下人工智能',
            stream: false,
            options: {
                temperature: 0.7,
                num_predict: 100
            }
        });
        
        console.log('✅ 模型生成测试成功');
        console.log('生成内容:', generateResponse.data.response);
        
    } catch (error) {
        console.error('❌ Ollama连接失败:', error.message);
        console.log('\n请确保：');
        console.log('1. Ollama已安装并正在运行');
        console.log('2. 已下载模型: ollama pull llama3.2:3b');
        console.log('3. 服务地址正确: http://localhost:11434');
    }
}

testOllamaConnection();
