const axios = require('axios');

// 测试 Ollama 连接
async function testOllamaConnection() {
    console.log('测试 Ollama 连接...');
    
    try {
        const response = await axios.get('http://localhost:11434/api/tags', {
            timeout: 10000
        });
        
        if (response.status === 200) {
            console.log('✅ Ollama 连接成功');
            console.log('可用模型:', response.data.models?.map(m => m.name) || '无');
            return true;
        }
    } catch (error) {
        console.log('❌ Ollama 连接失败:', error.message);
        return false;
    }
}

// 测试实体提取
async function testEntityExtraction() {
    console.log('\n测试实体提取...');
    
    const testText = `神经网络是人工智能的核心技术之一，其灵感来源于生物神经元的工作原理。一个典型的神经网络由多个层组成，包括输入层、隐藏层和输出层。

感知机（Perceptron）是最简单的神经网络模型，由弗兰克·罗森布拉特（Frank Rosenblatt）在1957年提出。`;

    try {
        const response = await axios.post('http://localhost:11434/api/generate', {
            model: 'gemma3:1b',
            prompt: `请分析以下文本中的命名实体，包括人名、地名、机构名、书名、专业术语等。

要求：
1. 只返回JSON格式的数组
2. 不要包含任何markdown代码块标记
3. 不要包含任何解释文字
4. 每个实体包含以下字段：
   - name: 实体名称
   - type: 实体类型（PERSON, LOCATION, ORGANIZATION, BOOK, TERM等）
   - description: 实体描述
   - context: 出现上下文
   - frequency: 出现次数

文本内容：
${testText}

直接返回JSON数组，格式如下：
[{"name":"实体名","type":"类型","description":"描述","context":"上下文","frequency":1}]`,
            stream: false,
            options: {
                temperature: 0.3,
                num_predict: 1000
            }
        }, {
            timeout: 60000
        });

        console.log('✅ 实体提取请求成功');
        console.log('响应内容:', response.data.response);
        
        // 测试 JSON 解析
        try {
            let cleanedJson = response.data.response.trim();
            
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
            
            // 尝试找到 JSON 部分
            const jsonMatch = cleanedJson.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                cleanedJson = jsonMatch[0];
            }
            
            const parsed = JSON.parse(cleanedJson);
            console.log('✅ JSON 解析成功');
            console.log('解析结果:', parsed);
            
        } catch (parseError) {
            console.log('❌ JSON 解析失败:', parseError.message);
            console.log('清理后的内容:', cleanedJson);
        }
        
    } catch (error) {
        console.log('❌ 实体提取失败:', error.message);
    }
}

// 主测试函数
async function runTests() {
    console.log('开始测试修复...\n');
    
    const isConnected = await testOllamaConnection();
    
    if (isConnected) {
        await testEntityExtraction();
    } else {
        console.log('\n请先启动 Ollama 服务：');
        console.log('1. 安装 Ollama: https://ollama.ai/');
        console.log('2. 运行: ollama serve');
        console.log('3. 拉取模型: ollama pull llama3.2:3b');
    }
}

runTests().catch(console.error);
