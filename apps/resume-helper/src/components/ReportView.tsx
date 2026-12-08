import type { Report } from "../types";

export default function ReportView({ report }: { report: Report }) {
  return (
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
  );
}
