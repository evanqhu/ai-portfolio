import { useEffect, useState } from "react";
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

interface HistoryItem {
  id: number;
  file_name: string;
  company: string;
  title: string;
  score: number;
  created_at: string;
}

export default function App() {
  const [resumeText, setResumeText] = useState("");
  const [jdText, setJdText] = useState("");
  const [company, setCompany] = useState("");
  const [title, setTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [mock, setMock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadHistory() {
    try {
      const res = await fetch("/api/history");
      const data = await res.json();
      setHistory(data.history ?? []);
    } catch {
      // 历史列表不是关键路径，失败就静默
    }
  }

  // 页面打开时拉一次历史
  useEffect(() => {
    loadHistory();
  }, []);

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
      // AI 提取预填：只填空着的框，手填的优先（Human-in-the-loop）
      const extracted = data.report.extracted;
      if (extracted) {
        if (!company && extracted.company) setCompany(extracted.company);
        if (!title && extracted.title) setTitle(extracted.title);
      }
      loadHistory(); // 新分析入库后刷新历史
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

      {history.length > 0 && (
        <section>
          <h2>历史分析</h2>
          <table className="history">
            <thead>
              <tr>
                <th>公司</th>
                <th>岗位</th>
                <th>分数</th>
                <th>时间</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id}>
                  <td>{h.company}</td>
                  <td>{h.title}</td>
                  <td>{h.score}</td>
                  <td>{new Date(h.created_at).toLocaleString("zh-CN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
