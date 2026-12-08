// 极简 GLM 客户端：非流式调用，要求模型输出严格 JSON
const { ZAI_API_KEY, GLM_BASE, GLM_MODEL } = process.env;

export async function chatJSON(systemPrompt, userPrompt) {
  const res = await fetch(`${GLM_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ZAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: GLM_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: false,
    }),
  });

  if (!res.ok) throw new Error(`GLM ${res.status}: ${await res.text()}`);

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content ?? "";

  // 模型偶尔会用代码块包裹 JSON，剥掉外壳再解析
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  return JSON.parse(cleaned);
}
