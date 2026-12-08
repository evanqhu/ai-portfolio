export interface Report {
  score: number;
  summary: string;
  gaps: { item: string; severity: string; advice: string }[];
  highlights: string[];
  rewrites: { original: string; rewritten: string }[];
  interviewQuestions: string[];
  extracted?: { company: string | null; title: string | null };
}

export interface HistoryItem {
  id: number;
  file_name: string;
  company: string;
  title: string;
  score: number;
  created_at: string;
}
