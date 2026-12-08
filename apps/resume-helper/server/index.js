import express from "express";
import { chatJSON } from "./lib/glm.js";

const { ZAI_API_KEY, PORT } = process.env;
// 占位符视为没配 key：进演示模式，避免把假 key 塞进请求头
const hasKey = !!ZAI_API_KEY && ZAI_API_KEY !== "your-key-here";
const app = express();
app.use(express.json({ limit: "2mb" }));

// 开发期跨域：Vite(5173) -> API(8787)
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "resume-helper" }));

const ANALYZE_SYSTEM = `你是资深的 AI 应用方向技术面试官和简历顾问。
对比用户简历和目标职位 JD，只输出严格 JSON，不要任何多余文字，结构如下：
{
  "score": <0-100 的匹配度整数>,
  "summary": "<一句话总评>",
  "gaps": [{ "item": "<缺失的技能或经验>", "severity": "<high|medium|low>", "advice": "<补齐建议>" }],
  "highlights": ["<简历中值得强调的亮点>"],
  "rewrites": [{ "original": "<简历原文要点>", "rewritten": "<量化改写，动词开头>" }],
  "interviewQuestions": ["<针对该 JD 可能的面试题，至少 5 条>"]
}`;

// 没配 key 时的演示数据，前端可以先行开发
const MOCK_REPORT = {
  score: 72,
  summary: "演示模式：前端可以用这份固定报告联调界面。",
  gaps: [{ item: "RAG 项目经验", severity: "high", advice: "做一个小型文档问答 demo" }],
  highlights: ["三年前端经验", "有完整产品交付经历"],
  rewrites: [{ original: "负责页面开发", rewritten: "独立交付 5 个核心页面，首屏加载时间降低 40%" }],
  interviewQuestions: ["介绍一下你最满意的项目", "如何做首屏性能优化"],
};

app.post("/api/analyze", async (req, res) => {
  const { resumeText, jdText } = req.body ?? {};
  if (!resumeText || !jdText) {
    return res.status(400).json({ error: "resumeText 和 jdText 必填" });
  }

  if (!hasKey) return res.json({ report: MOCK_REPORT, mock: true });

  try {
    const report = await chatJSON(
      ANALYZE_SYSTEM,
      `【简历】\n${resumeText}\n\n【目标职位 JD】\n${jdText}`
    );
    res.json({ report });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

const port = PORT ?? 8787;
app.listen(port, () => console.log(`resume-helper API: http://localhost:${port}`));
