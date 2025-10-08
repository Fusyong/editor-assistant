const axios = require('axios');

async function simpleTest() {
    console.log('简单测试 Ollama 连接...');
    
    try {
        // 测试连接
        const tagsResponse = await axios.get('http://localhost:11434/api/tags', {
            timeout: 5000
        });
        console.log('✅ 连接成功，可用模型数量:', tagsResponse.data.models?.length || 0);
        
        // 简单文本生成测试
        const generateResponse = await axios.post('http://localhost:11434/api/generate', {
            model: 'gemma3:1b',
            prompt: '请说"Hello World"',
            stream: false,
            options: {
                temperature: 0.1,
                num_predict: 10
            }
        }, {
            timeout: 15000
        });
        
        console.log('✅ 文本生成成功:', generateResponse.data.response);
        
    } catch (error) {
        console.log('❌ 测试失败:', error.message);
    }
}

simpleTest();
