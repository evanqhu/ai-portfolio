import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ReportView from "../components/ReportView";
import { apiUrl } from "../api";
import type { Report } from "../types";

interface Detail {
  id: number;
  score: number;
  report: Report;
  created_at: string;
  resume_text: string;
  file_name: string;
  company: string;
  title: string;
  jd_text: string;
}

export default function ReportDetail() {
  const { id } = useParams();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(apiUrl(`/api/report/${id}`))
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else if (!cancelled) setDetail(data.report);
      })
      .catch((e) => setError(String(e)))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <div className="app"><p>加载中…</p></div>;
  if (error)
    return (
      <div className="app">
        <p className="error">{error}</p>
        <Link className="back" to="/">← 返回首页</Link>
      </div>
    );
  async function handleDelete() {
    if (!confirm("确定删除这份报告吗？删除后不可恢复。")) return;
    setDeleting(true);
    try {
      const res = await fetch(apiUrl(`/api/report/${id}`), { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "删除失败");
      navigate("/");
    } catch (err) {
      setError("删除失败：" + err);
    } finally {
      setDeleting(false);
    }
  }

  if (!detail) return null;

  return (
    <div className="app">
      <Link className="back" to="/">← 返回首页</Link>
      <h1>分析报告 #{detail.id}</h1>
      <p className="meta">
        {detail.company} · {detail.title} · {new Date(detail.created_at).toLocaleString("zh-CN")}
      </p>

      <div className="actions">
        <button className="danger" onClick={handleDelete} disabled={deleting}>
          {deleting ? "删除中…" : "删除此报告"}
        </button>
      </div>

      <ReportView report={detail.report} />

      <section>
        <h2>当时分析的简历（{detail.file_name}）</h2>
        <pre className="source-text">{detail.resume_text}</pre>
      </section>
      <section>
        <h2>当时的 JD 原文</h2>
        <pre className="source-text">{detail.jd_text}</pre>
      </section>
    </div>
  );
}
