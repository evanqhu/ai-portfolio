#!/usr/bin/env node
// M1 · 多轮对话 CLI —— 小兰写的示范版
// 运行：npm start    退出：输入 /exit
// 每一行都值得读：多轮对话没有任何魔法，核心就是 26 行处的那个数组

import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

// npm start 里的 --env-file=.env 会把 .env 的变量注入 process.env
const { ZAI_API_KEY, GLM_BASE, GLM_MODEL } = process.env;

if (!ZAI_API_KEY) {
  console.error("没找到 ZAI_API_KEY：先 cp .env.example .env 并填入你的 key");
  process.exit(1);
}

// ★ 多轮对话的全部秘密：一个数组。
// 模型本身没有记忆，每次请求把"整段对话历史"发过去，它就显得记得你。
const messages = [
  { role: "system", content: "你是一个简洁的中文助手，回答控制在三句话以内。每次回答完后都在结尾带一个 “喵～”" },
];

let totalTokens = 0; // 本次会话累计 token

const rl = readline.createInterface({ input, output });
console.log(`已连接 ${GLM_MODEL}，直接输入开始聊天，/exit 退出\n`);

let running = true;
while (running) {
  const userText = (await rl.question("你 > ")).trim();
  if (!userText) continue;             // 空输入跳过

  // 命令分发：以 / 开头的输入是命令，不发给模型（/exit 也不例外）
  if (userText.startsWith("/")) {
    const [cmd] = userText.split(/\s+/);
    switch (cmd) {
      case "/exit":
        running = false; // switch 里的 break 只能跳出 switch，退出循环要靠标志位
        break;
      case "/clear":
        messages.splice(1); // 保留 index 0 的 system prompt，只清对话历史
        console.log(`已清空对话历史（当前 ${messages.length} 条）\n`);
        break;
      default:
        console.log(`未知命令 ${cmd}，可用：/clear /exit\n`);
    }
    continue;
  }

  // ① 把这轮用户的话追加进历史
  messages.push({ role: "user", content: userText });

  // ② 把【整个历史】发给 GLM —— 注意发的是 messages 全量，不是只有这一句
  const res = await fetch(`${GLM_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ZAI_API_KEY}`,
    },
    body: JSON.stringify({ model: GLM_MODEL, messages }),
  });

  if (!res.ok) {
    console.log("请求失败:", res.status, await res.text());
    continue;
  }

  const data = await res.json();
  const reply = data.choices[0].message.content;

  // ③ 把回复也追加进历史 —— 所以下一轮它"记得"上一轮
  messages.push({ role: "assistant", content: reply });

  // 观察：输入 token 每轮都在涨——因为整段历史被重新发送，这就是"记忆"的成本
  if (data.usage) {
    totalTokens += data.usage.total_tokens ?? 0;
    console.log(`   · tokens：输入 ${data.usage.prompt_tokens} / 输出 ${data.usage.completion_tokens} / 累计 ${totalTokens}`);
  }

  console.log(`GLM > ${reply}\n`);
}

rl.close();
console.log("下次见 🦉");
