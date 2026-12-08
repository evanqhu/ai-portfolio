import { useState } from "react";
import "./App.css";

interface Report {
  score: number;
  summary: string;
  gaps: { item: string; severity: string; advice: string }[];
  highlights: string[];
  rewrites: { original: string; rewritten: string }[];
  interviewQuestions: string[];
  extracted?: { company: string | null; title: string | null };
}

export default function App() {
  const [resumeText, setResumeText] = useState("");
  const [jdText, setJdText] = useState("");
  const [company, setCompany] = useState("");
  const [title, setTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [mock, setMock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function analyze() {
    if (!resumeText.trim() || !jdText.trim()) {
      setError("简历和 JD 都要填才能分析哦");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, jdText, company, title, sourceUrl }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        return;
      }
      setReport(data.report);
      setMock(!!data.mock);
      // AI 提取的预填逻辑：只填空着的框，手填的优先（Human-in-the-loop）
      const extracted = data.report.extracted;
      if (extracted) {
        if (!company && extracted.company) setCompany(extracted.company);
        if (!title && extracted.title) setTitle(extracted.title);
      }
    } catch (err) {
      setError("请求失败：" + err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <h1>简历助手 · AI 匹配分析</h1>

      <div className="meta-inputs">
        <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="公司名（AI 会自动提取，可改）" />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="岗位名（AI 会自动提取，可改）" />
        <input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="JD 链接（可选）" />
      </div>

      <div className="inputs">
        <textarea value={resumeText} onChange={(e) => setResumeText(e.target.value)} placeholder="粘贴你的简历全文…" />
        <textarea value={jdText} onChange={(e) => setJdText(e.target.value)} placeholder="粘贴目标职位 JD 全文…" />
      </div>

      <button onClick={analyze} disabled={loading || !resumeText.trim() || !jdText.trim()}>
        {loading ? "分析中…" : "开始分析"}
      </button>
      {mock && <p className="mock">演示模式：后端未配置 key，返回固定示例报告</p>}
      {error && <p className="error">{error}</p>}

      {report && (
        <div className="report">
          <div className="score">
            {report.score}
            <small> / 100 匹配度</small>
          </div>
          <p>{report.summary}</p>

          <section>
            <h2>差距与补齐建议</h2>
            {report.gaps.map((g, i) => (
              <div key={i}>
                <span className={`badge ${g.severity}`}>{g.severity}</span> {g.item} —— {g.advice}
              </div>
            ))}
          </section>

          <section>
            <h2>值得强调的亮点</h2>
            <ul>
              {report.highlights.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2>简历改写建议</h2>
            {report.rewrites.map((rw, i) => (
              <div className="rewrite" key={i}>
                <del>{rw.original}</del>
                <div>→ {rw.rewritten}</div>
              </div>
            ))}
          </section>

          <section>
            <h2>可能的面试题</h2>
            <ul>
              {report.interviewQuestions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
