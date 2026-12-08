# ai-portfolio

AI 应用工程师转型作品集 —— 从多轮对话 CLI 开始，到能上线的小工具。

## 里程碑

- [ ] M1 · 多轮对话 CLI（能记住上下文的命令行聊天）
- [ ] M2 · 流式输出 + 可配置 system prompt
- [ ] M3 · 第一个真实小工具（解决自己的痛点）

## M1 运行方式

1. 填入环境变量：`cp .env.example .env`，编辑 .env 填入你的 ZAI_API_KEY
2. 启动：`npm start`（等价于 `node --env-file=.env src/chat.js`）

## 技术栈

Node (ESM) + 原生 fetch，零依赖起步。后续接 Postgres/pgvector。
