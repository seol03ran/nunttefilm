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
