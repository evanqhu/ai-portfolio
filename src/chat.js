#!/usr/bin/env node
// M1 · 多轮对话 CLI —— 小兰写的示范版
// 运行：npm start    退出：输入 /exit
// 每一行都值得读：多轮对话没有任何魔法，核心就是 26 行处的那个数组

import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const DEFAULT_SYSTEM_PROMPT = "你是一个简洁的中文助手，回答控制在三句话以内。"

// npm start 里的 --env-file=.env 会把 .env 的变量注入 process.env
const { ZAI_API_KEY, GLM_BASE, GLM_MODEL, SYSTEM_PROMPT } = process.env;

let systemPrompt = SYSTEM_PROMPT ?? DEFAULT_SYSTEM_PROMPT;

if (!ZAI_API_KEY) {
  console.error("没找到 ZAI_API_KEY：先 cp .env.example .env 并填入你的 key");
  process.exit(1);
}

// ★ 多轮对话的全部秘密：一个数组。
// 模型本身没有记忆，每次请求把"整段对话历史"发过去，它就显得记得你。
const messages = [
  { role: "system", content: systemPrompt },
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
    const [cmd, ...rest] = userText.split(/\s+/);
    const param = rest.join(" ");
    switch (cmd) {
      case "/exit":
        running = false; // switch 里的 break 只能跳出 switch，退出循环要靠标志位
        break;
      case "/clear":
        messages.splice(1); // 保留 index 0 的 system prompt，只清对话历史
        console.log(`已清空对话历史（当前 ${messages.length} 条）\n`);
        break;
      case "/prompt":
        if (!param) {
          console.log(`当前的系统提示词是：`, systemPrompt);
        } else {
          systemPrompt = param;
          messages[0].content = systemPrompt;
          console.log(`当前的系统提示词已修改为：`, systemPrompt);
        }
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
    body: JSON.stringify({ model: GLM_MODEL, messages, stream: true }),
  });

  if (!res.ok) {
    console.log("请求失败:", res.status, await res.text());
    continue;
  }

  // stream: true 时，响应体是陆续到达的 SSE 事件。每条事件由一个空行结束。
  let reply = "";  // 已收到的回复正文，最后整条存进对话历史。
  let usage;       // 用量可能在靠后的事件里单独发来，先记下来。
  let buffer = ""; // 上一个网络块末尾还没拼完整的事件。
  output.write("GLM > "); // write 不会自动换行，后面的文字可以直接接上。

  try {
    // 给外层循环起个名字，内层收到结束信号时可以直接退出整个读取过程。
    streamLoop:
    for await (const chunk of res.body.pipeThrough(new TextDecoderStream())) {
      // TextDecoderStream 把字节转成文本，也能拼好被拆到两个网络块里的中文字符。
      // 网络块可能装着多条事件，也可能只有半条。先和上次留下的文本拼起来。
      buffer += chunk;
      const events = buffer.split(/\r?\n\r?\n/); // 按空行切分，兼容 LF 和 CRLF。
      // 最后一段后面没有空行，留到下一块再处理。如果恰好以空行结尾，它就是空字符串。
      buffer = events.pop();

      for (const event of events) {
        // SSE 把正文放在 data: 行里。去掉前缀和紧跟的一个空格，多行用换行符拼回去。
        const payload = event
          .split(/\r?\n/)
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).replace(/^ /, ""))
          .join("\n");

        // 没有正文的事件直接跳过。[DONE] 是结束标记，要在 JSON.parse 之前处理。
        if (!payload) continue;
        if (payload === "[DONE]") break streamLoop;

        const data = JSON.parse(payload);
        if (data.error) throw new Error(data.error.message ?? "服务端返回错误");

        // delta.content 是本次新增的文字。有些事件只带角色、结束原因或用量。
        // 例如先收到「你」，再收到「好」，终端会逐段显示，reply 最后是「你好」。
        const text = data.choices?.[0]?.delta?.content;
        if (text) {
          output.write(text);
          reply += text;
        }
        if (data.usage) usage = data.usage;
      }
    }
  } catch (error) {
    // 已显示的片段会留在终端。continue 回到输入提示，跳过下面保存助手回复的代码。
    console.error(`\n读取流式响应失败：${error.message}\n`);
    continue;
  }

  output.write("\n"); // 回复片段都写完了，现在手动换行。

  // ③ reply 已经拼成完整回复，下一轮请求会把它和其他历史消息一起发给 GLM。
  messages.push({ role: "assistant", content: reply });

  if (usage) {
    totalTokens += usage.total_tokens ?? 0;
    console.log(`   · tokens：输入 ${usage.prompt_tokens} / 输出 ${usage.completion_tokens} / 累计 ${totalTokens}`);
  }
  console.log();
}

rl.close();
console.log("下次见 🦉");
