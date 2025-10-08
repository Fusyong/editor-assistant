const axios = require('axios');

async function testDeepSeekAPI() {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    
    if (!apiKey) {
        console.error('请设置环境变量 DEEPSEEK_API_KEY');
        console.log('例如：set DEEPSEEK_API_KEY=your_api_key_here');
        return;
    }

    try {
        console.log('正在测试 DeepSeek API 连接...');
        
        const response = await axios.post('https://api.deepseek.com/chat/completions', {
            model: 'deepseek-chat',
            messages: [
                { role: 'user', content: 'Hello, please respond with "API test successful"' }
            ],
            max_tokens: 50
        }, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            timeout: 30000
        });

        console.log('✅ DeepSeek API 连接成功！');
        console.log('响应内容:', response.data.choices[0].message.content);
        console.log('使用的模型:', response.data.model);
        console.log('Token 使用情况:', response.data.usage);
        
    } catch (error) {
        console.error('❌ DeepSeek API 连接失败:');
        if (error.response) {
            console.error('状态码:', error.response.status);
            console.error('错误信息:', error.response.data);
        } else {
            console.error('错误详情:', error.message);
        }
    }
}

testDeepSeekAPI();
