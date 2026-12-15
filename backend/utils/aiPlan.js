// Builds a short learning plan for an accepted exchange.
// Uses OpenRouter when OPENROUTER_API_KEY is set, otherwise (or on any failure) a template.

function templatePlan(a, b, aSkill, bSkill) {
  return [
    `Week 1 — Kickoff: ${a} and ${b} meet, set goals, and share tools needed for ${aSkill} and ${bSkill}.`,
    `Week 2 — ${a} teaches ${aSkill} fundamentals (60 min); ${b} teaches ${bSkill} fundamentals (60 min).`,
    `Week 3 — Hands-on: each learner completes a small practice task with feedback from their partner.`,
    `Week 4 — Mini project: build something that combines ${aSkill} and ${bSkill}, then review and mark the exchange completed.`,
  ].join('\n');
}

export async function generatePlan(fromStudent, toStudent, offeredSkill, requestedSkill) {
  const fallback = templatePlan(fromStudent.name, toStudent.name, offeredSkill, requestedSkill);
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return fallback;

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'openrouter/auto',
        max_tokens: 400,
        messages: [{
          role: 'user',
          content: `Two university students are swapping skills (no money involved). ${fromStudent.name} teaches ${offeredSkill}; ${toStudent.name} teaches ${requestedSkill}. Write a concise 4-week exchange plan as 4 lines, one per week, starting "Week N —". Plain text only.`,
        }],
      }),
    });
    if (!res.ok) throw new Error(`OpenRouter ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim() || fallback;
  } catch (err) {
    console.warn('AI plan fallback:', err.message);
    return fallback;
  }
}
