-- resume-helper 数据模型 v1
-- 设计：胡老师（2026-12-08） · 整理成 DDL：小兰
-- 说明：reports 是 resumes 和 jds 的连接表——一次分析 = 一份简历 × 一个 JD

CREATE TABLE resumes (
  id           SERIAL PRIMARY KEY,
  file_name    TEXT NOT NULL,
  file_type    TEXT NOT NULL,             -- pdf / docx
  file_path    TEXT NOT NULL,             -- 原始文件存磁盘，表里记路径
  raw_text     TEXT,                      -- 从原文件解析出的纯文本
  uploaded_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE jds (
  id           SERIAL PRIMARY KEY,
  company      TEXT NOT NULL,             -- 公司
  title        TEXT NOT NULL,             -- 岗位名
  content      TEXT NOT NULL,             -- JD 全文
  source_url   TEXT,                      -- 可选：来自哪个招聘页
  collected_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reports (
  id          SERIAL PRIMARY KEY,
  resume_id   INTEGER NOT NULL REFERENCES resumes(id),
  jd_id       INTEGER NOT NULL REFERENCES jds(id),
  score       INTEGER NOT NULL,          -- 0-100，单独成列：要按分排序筛选
  report      JSONB NOT NULL,            -- gaps/highlights/rewrites/questions 整包
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
