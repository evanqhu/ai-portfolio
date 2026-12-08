#!/usr/bin/env node
// M1 练习：多轮对话 CLI —— 你的作业，TODO 都留给你
// 运行：npm start
// 目标：退出前，模型能记住本次会话说过的所有内容

// TODO 1: 读取环境变量 ZAI_API_KEY / GLM_BASE / GLM_MODEL
//   提示：npm start 已经用 node --env-file=.env 把它们塞进 process.env

// TODO 2: 维护 messages 数组 —— 这就是"记忆"的全部秘密
//   初始放一条 { role: "system", content: "你是一个简洁的中文助手" }
//   每轮：push 用户输入 -> 把整个数组发给 API -> 把回复 push 回去

// TODO 3: 用 readline 实现循环问答（输入 /exit 退出）
//   提示：import readline from "node:readline/promises"

// TODO 4: 调 GLM 的对话接口
//   POST `${GLM_BASE}/chat/completions`
//   body: { model, messages, stream: false }
//   鉴权：Authorization: Bearer ${ZAI_API_KEY}

console.log("M1 骨架已就位 —— 打开 src/chat.js，按 TODO 实现多轮对话");
