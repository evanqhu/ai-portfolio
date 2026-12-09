import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../api";
import type { HistoryItem } from "../types";

export default function Home() {
  const [resumeText, setResumeText] = useState("");
  const [jdText, setJdText] = useState("");
  const [company, setCompany] = useState("");
  const [title, setTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [fileMeta, setFileMeta] = useState<{ fileName: string; fileType: string; filePath: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function loadHistory() {
    try {
      const res = await fetch(apiUrl("/api/history"));
      const data = await res.json();
      setHistory(data.history ?? []);
    } catch {
      // 历史不是关键路径，静默失败
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  // 选了文件就自动上传，后端解析出的文本回填到输入框（可看可改）
  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("resume", picked);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        return;
      }
      setResumeText(data.text);
      setFileMeta({ fileName: data.file_name, fileType: data.file_type, filePath: data.file_path });
    } catch (err) {
      setError("上传失败：" + err);
    } finally {
      setUploading(false);
    }
  }

  async function analyze() {
    if (!resumeText.trim() || !jdText.trim()) {
      setError("简历和 JD 都要填才能分析哦");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(apiUrl("/api/analyze"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText, jdText, company, title, sourceUrl,
          fileName: fileMeta?.fileName,
          fileType: fileMeta?.fileType,
          filePath: fileMeta?.filePath,
        }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        return;
      }
      loadHistory();
      navigate(`/report/${data.id}`);
    } catch (err) {
      setError("请求失败：" + err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <h1>简历助手 · AI 匹配分析</h1>

      <div className="upload-row">
        <label className="upload-label">
          <input type="file" accept=".txt,.md,.docx,.pdf" onChange={handleFile} disabled={uploading} />
          {uploading ? "解析中…" : "或上传简历文件（txt / docx / pdf），自动解析填充"}
        </label>
        {fileMeta && <span className="parsed-hint">已解析：{fileMeta.fileName}（{resumeText.length} 字）</span>}
      </div>

      <div className="meta-inputs">
        <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="公司名（AI 会自动提取，可不填）" />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="岗位名（可不填）" />
        <input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="JD 链接（可选）" />
      </div>

      <div className="inputs">
        <textarea value={resumeText} onChange={(e) => setResumeText(e.target.value)} placeholder="粘贴你的简历全文，或直接上传文件…" />
        <textarea value={jdText} onChange={(e) => setJdText(e.target.value)} placeholder="粘贴目标职位 JD 全文…" />
      </div>

      <button onClick={analyze} disabled={loading || !resumeText.trim() || !jdText.trim()}>
        {loading ? "分析中…" : "开始分析"}
      </button>
      {error && <p className="error">{error}</p>}

      {history.length > 0 && (
        <section>
          <h2>历史分析（点击行查看报告）</h2>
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
                <tr key={h.id} className="history-row" onClick={() => navigate(`/report/${h.id}`)}>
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
