import type { Report } from "../types";

export default function ReportView({ report }: { report: Report }) {
  return (
    <div className="report">
      <div className="score-card">
        <div className={`score ${report.score >= 80 ? "good" : report.score >= 60 ? "mid" : "low"}`}>
          {report.score}
          <small> / 100 匹配度</small>
        </div>
        <p className="summary">{report.summary}</p>
      </div>

      <section>
        <h2>差距与补齐建议</h2>
        {report.gaps.map((g, i) => (
          <div key={i}>
            <span className={`badge ${g.severity}`}>{g.severity === "high" ? "高" : g.severity === "medium" ? "中" : "低"}优先级</span> {g.item} —— {g.advice}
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
  );
}
