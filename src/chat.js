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
  { role: "system", content: "你是一个简洁的中文助手，回答控制在三句话以内。" },
];

const rl = readline.createInterface({ input, output });
console.log(`已连接 ${GLM_MODEL}，直接输入开始聊天，/exit 退出\n`);

while (true) {
  const userText = await rl.question("你 > ");
  if (!userText.trim()) continue;      // 空输入跳过
  if (userText === "/exit") break;     // 退出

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

  console.log(`GLM > ${reply}\n`);
}

rl.close();
console.log("下次见 🦉");
