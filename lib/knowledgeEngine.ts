export function findRows(knowledge: any, keyword: string, limit = 6) {
  const result: string[] = [];

  Object.values(knowledge.sheets)
    .flat()
    .forEach((row: any) => {
      const text = JSON.stringify(row);
      if (text.includes(keyword)) {
        result.push(text);
      }
    });

  return result.slice(0, limit);
}

export function findByKeywords(knowledge: any, keywords: string[], limit = 12) {
  const result: string[] = [];

  Object.values(knowledge.sheets)
    .flat()
    .forEach((row: any) => {
      const text = JSON.stringify(row);
      const score = keywords.filter((k) => text.includes(k)).length;

      if (score > 0) {
        result.push(text);
      }
    });

  return result.slice(0, limit);
}