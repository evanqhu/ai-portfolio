import express from "express";
import pg from "pg";
import { chatJSON } from "./lib/glm.js";

const { ZAI_API_KEY, PORT } = process.env;
// 没配 DATABASE_URL 时默认连本机同名库
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? "postgres:///resume_helper" });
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
先从 JD 文本里提取公司名和岗位名（提取不到就填 null）。
然后对比用户简历和目标职位 JD，只输出严格 JSON，不要任何多余文字，结构如下：
{
  "extracted": { "company": "<JD 中提到的公司名或 null>", "title": "<JD 中的岗位名或 null>" },
  "score": <0-100 的匹配度整数>,
  "summary": "<一句话总评>",
  "gaps": [{ "item": "<缺失的技能或经验>", "severity": "<high|medium|low>", "advice": "<补齐建议>" }],
  "highlights": ["<简历中值得强调的亮点>"],
  "rewrites": [{ "original": "<简历原文要点>", "rewritten": "<量化改写，动词开头>" }],
  "interviewQuestions": ["<针对该 JD 可能的面试题，至少 5 条>"]
}`;

// 没配 key 时的演示数据，前端可以先行开发
const MOCK_REPORT = {
  extracted: { company: "演示科技有限公司", title: "AI 应用工程师" },
  score: 72,
  summary: "演示模式：前端可以用这份固定报告联调界面。",
  gaps: [{ item: "RAG 项目经验", severity: "high", advice: "做一个小型文档问答 demo" }],
  highlights: ["三年前端经验", "有完整产品交付经历"],
  rewrites: [{ original: "负责页面开发", rewritten: "独立交付 5 个核心页面，首屏加载时间降低 40%" }],
  interviewQuestions: ["介绍一下你最满意的项目", "如何做首屏性能优化"],
};

// 一次分析的入库动作：JD、简历、报告三连
// 公司/岗位优先用户手填，其次 AI 提取（Human-in-the-loop）
async function saveAnalysis(resumeText, jdText, report, company, title, sourceUrl) {
  const jdRow = await pool.query(
    "INSERT INTO jds (company, title, content, source_url) VALUES ($1,$2,$3,$4) RETURNING id",
    [company || "未填写", title || "目标岗位", jdText, sourceUrl || null]
  );
  const resumeRow = await pool.query(
    "INSERT INTO resumes (file_name, file_type, file_path, raw_text) VALUES ($1,$2,$3,$4) RETURNING id",
    ["粘贴文本", "text", "none", resumeText]
  );
  const reportRow = await pool.query(
    "INSERT INTO reports (resume_id, jd_id, score, report) VALUES ($1,$2,$3,$4) RETURNING id",
    [resumeRow.rows[0].id, jdRow.rows[0].id, report.score ?? 0, report]
  );
  return reportRow.rows[0].id;
}

app.post("/api/analyze", async (req, res) => {
  const { resumeText, jdText, company, title, sourceUrl } = req.body ?? {};
  if (!resumeText || !jdText) {
    return res.status(400).json({ error: "resumeText 和 jdText 必填" });
  }

  if (!hasKey) {
    // 演示模式：也走完整入库流程，保证数据闭环
    try {
      await saveAnalysis(
        resumeText, jdText, MOCK_REPORT,
        company || MOCK_REPORT.extracted?.company,
        title || MOCK_REPORT.extracted?.title,
        sourceUrl
      );
      const id = await saveAnalysis(resumeText, jdText, MOCK_REPORT, company, title, sourceUrl);
      return res.json({ id, report: MOCK_REPORT, mock: true });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  // ① 入库：JD 和简历先各存一条（公司/岗位先用占位，分析完回填）
  const jdRow = await pool.query(
    "INSERT INTO jds (company, title, content, source_url) VALUES ($1,$2,$3,$4) RETURNING id",
    [company || "未填写", title || "目标岗位", jdText, sourceUrl || null]
  );
  const resumeRow = await pool.query(
    "INSERT INTO resumes (file_name, file_type, file_path, raw_text) VALUES ($1,$2,$3,$4) RETURNING id",
    ["粘贴文本", "text", "none", resumeText]
  );

  try {
    // ② 调 GLM：提取 + 分析一次完成
    const report = await chatJSON(
      ANALYZE_SYSTEM,
      `【简历】\n${resumeText}\n\n【目标职位 JD】\n${jdText}`
    );

    // ③ 回填公司/岗位：用户手填 > AI 提取 > 占位符（Human-in-the-loop）
    const finalCompany = company || report.extracted?.company || "未填写";
    const finalTitle = title || report.extracted?.title || "目标岗位";
    await pool.query(
      "UPDATE jds SET company = $1, title = $2 WHERE id = $3",
      [finalCompany, finalTitle, jdRow.rows[0].id]
    );

    // ④ 报告入库：外键关联到简历和 JD，score 提出来方便排序
    const reportRow = await pool.query(
      "INSERT INTO reports (resume_id, jd_id, score, report) VALUES ($1,$2,$3,$4) RETURNING id",
      [resumeRow.rows[0].id, jdRow.rows[0].id, report.score ?? 0, report]
    );

    res.json({ id: reportRow.rows[0].id, report, extracted: report.extracted ?? null });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// 单份报告详情：报告本体 + 当时分析的简历和 JD 原文
app.get("/api/report/:id", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.id, r.score, r.report, r.created_at,
            rs.raw_text AS resume_text, rs.file_name,
            j.company, j.title, j.content AS jd_text
     FROM reports r
     JOIN resumes rs ON rs.id = r.resume_id
     JOIN jds j ON j.id = r.jd_id
     WHERE r.id = $1`,
    [Number(req.params.id)]
  );
  if (!rows[0]) return res.status(404).json({ error: "报告不存在" });
  res.json({ report: rows[0] });
});

// 历史记录：最近 20 次分析，带简历和岗位信息
app.get("/api/history", async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT r.id, rs.file_name, j.company, j.title, r.score, r.created_at
     FROM reports r
     JOIN resumes rs ON rs.id = r.resume_id
     JOIN jds j ON j.id = r.jd_id
     ORDER BY r.created_at DESC LIMIT 20`
  );
  res.json({ history: rows });
});

const port = PORT ?? 8787;
app.listen(port, () => console.log(`resume-helper API: http://localhost:${port}`));