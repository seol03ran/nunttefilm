// 답변 원문은 빼고, 어느 질문에 어느 AI가 어떤 이름을 댔는지만 남깁니다.
export function slim(results) {
  return {
    source: 'GenRank.com',
    week: results[0].week_start,
    methodology: results[0].methodology_version,
    questions: results.map((r) => {
      const name = Object.fromEntries(r.models.map((m) => [m.model_id, m.name]));
      return {
        slug: r.question.slug, text: r.question.text, categories: r.question.categories,
        answers: r.responses.filter((a) => a.status === 'ok')
          .map((a) => ({ ai: name[a.model_id] ?? a.model_id, names: a.entities.map((e) => [e.name, e.slug]) })),
      };
    }),
  };
}

// 최근 4주 기록: 이름마다 [이름, 주소 이름, { AI: 언급한 주 수 }]. 한 번도 안 나온 칸은 버립니다.
export function slimHistory(r) {
  const ai = Object.fromEntries(r.models.map((m) => [m.model_id, m.name])), who = new Map(r.entities.map((e) => [e.id, e])), names = new Map();
  for (const c of r.cells_4w.cells) if (c.mentions > 0 && who.has(c.entity_id)) {
    const e = who.get(c.entity_id), row = names.get(e.id) ?? [e.name, e.slug, {}];
    row[2][ai[c.model_id] ?? c.model_id] = c.mentions; names.set(e.id, row);
  }
  return { slug: r.question.slug, from: r.cells_4w.from_week, to: r.cells_4w.to_week, weeks: Math.max(0, ...r.cells_4w.cells.map((c) => c.trials)), names: [...names.values()] };
}
