const { spawn } = require('child_process');
const readline = require('readline');

// 1. 获取命令行参数
const prompt = process.argv[2];

if (!prompt) {
  console.error('错误: 请提供提示词。\n用法: node minimal-claude.js "你的问题"');
  process.exit(1);
}

// 2. 启动 Claude CLI 子进程
// 使用 shell: true 以兼容 Windows 下的 .cmd/.ps1 命令调用
const claude = spawn('claude', [
  '-p', prompt,
  '--output-format', 'stream-json',
  '--verbose'
], { shell: true });

// 3. 配置逐行读取标准输出 (stdout)
const rl = readline.createInterface({
  input: claude.stdout,
  crlfDelay: Infinity
});

// 4. 处理每一行输出
rl.on('line', (line) => {
  // 忽略空行
  if (!line.trim()) return;

  try {
    // 解析 JSON
    const event = JSON.parse(line);

    // 5. 提取 assistant 类型的文本内容
    // 匹配结构: {"type":"assistant","message":{"content":[{"type":"text","text":"..."}]}}
    if (event.type === 'assistant' && event.message && event.message.content) {
      const content = event.message.content;
      
      // content 是一个数组，遍历它查找文本块
      for (const block of content) {
        if (block.type === 'text' && block.text) {
          // 使用 write 而不是 log，实现流式打字机效果
          process.stdout.write(block.text);
        }
      }
    }
  } catch (err) {
    // 忽略非 JSON 行或解析错误 (保持静默)
  }
});

// 处理进程退出
claude.on('close', (code) => {
  // 打印换行，确保命令提示符在正确位置
  console.log(''); 
  if (code !== 0) {
    console.error(`进程退出，代码: ${code}`);
  }
});

// (可选) 忽略 stderr 以保持输出整洁，或者取消注释下方代码进行调试
// claude.stderr.on('data', (data) => console.error(`[Debug]: ${data}`));
