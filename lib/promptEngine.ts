type Row = Record<string, any>;

function rowText(row: Row) {
  return Object.values(row).filter(Boolean).join(" ");
}

function pickRows(rows: Row[] = [], keywords: string[], limit = 5) {
  return rows
    .map((row) => {
      const text = rowText(row);
      const score = keywords.reduce((sum, key) => {
        return text.includes(key) ? sum + 1 : sum;
      }, 0);

      return { row, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.row);
}

function rowsToText(rows: Row[], fallback: string) {
  if (!rows || rows.length === 0) return fallback;

  return rows
    .map((row) => Object.values(row).filter(Boolean).join("，"))
    .join("\n");
}

export function buildPrompt(
  knowledge: any,
  category: string,
  style: string,
  scene: string
) {
  const keywords = [
    category,
    style,
    scene,
    "商业摄影",
    "场景",
    "光线",
    "构图",
    "情绪",
    "道具",
    "材质",
    "高级",
    "自然光",
  ];

  const productRows = pickRows(knowledge.product || [], keywords, 5);
  const sceneRows = pickRows(knowledge.scene || [], keywords, 8);
  const lightRows = pickRows(knowledge.light || [], keywords, 6);
  const compositionRows = pickRows(knowledge.composition || [], keywords, 6);
  const moodRows = pickRows(knowledge.mood || [], keywords, 6);
  const promptRows = pickRows(knowledge.prompt || [], keywords, 6);

  const productText = rowsToText(
    productRows,
    `产品属于${category}类，需保持产品真实外观、结构、材质、比例与品牌识别。`
  );

  const sceneText = rowsToText(
    sceneRows,
    `构建一个符合${scene}的真实商业摄影环境，加入桌面、背景、空间层次和生活化道具。`
  );

  const lightText = rowsToText(
    lightRows,
    "使用自然窗边侧光、柔和阴影、真实反射和高质感光影层次。"
  );

  const compositionText = rowsToText(
    compositionRows,
    "采用商业摄影构图，主体清晰，产品占据视觉中心，保留适当留白。"
  );

  const moodText = rowsToText(
    moodRows,
    `整体氛围符合${style}，高级、安静、克制、真实、有品牌感。`
  );

  const promptText = rowsToText(
    promptRows,
    "生成适合 Flux / Kontext 的产品商业摄影场景 Prompt。"
  );

  return `
【AI-SHOOT V5 商业摄影场景 Prompt】

你将基于上传的产品白底图，重新生成一个完整的商业摄影场景。
重点不是保留白底，而是让产品进入一个真实、高级、可用于电商与小红书的摄影环境。

【产品认知】
${productText}

【场景策略】
${sceneText}

【光线策略】
${lightText}

【构图策略】
${compositionText}

【品牌情绪】
${moodText}

【Prompt工厂参考】
${promptText}

【最终图像生成指令】

The uploaded image contains the product only.

Keep the product appearance unchanged:
shape, color, material, logo, label, texture, structure and proportions must remain faithful to the original product.

Remove the original white background completely.

Generate a brand new premium commercial photography scene for this product.

Product category:
${category}

Visual style:
${style}

Target scene:
${scene}

Scene design:
Create a real photographic environment based on the scene strategy above.
Add suitable background, tabletop surface, props, atmosphere and spatial depth.
Do not leave the product on a plain white background.

Lighting design:
Use the lighting strategy above.
Create realistic natural light, soft shadows, contact shadow, reflections and material highlights.

Composition design:
Use the composition strategy above.
Make the product the clear hero subject.
Use professional product photography framing.
Avoid cluttered props.

Brand mood:
Use the brand mood above.
The final image should feel premium, realistic, refined and commercially usable.

Negative instructions:
white background, plain background, floating product, distorted product, changed product shape, changed label, fake material, plastic texture, low resolution, blurry product, messy composition, cheap e-commerce style, over-saturated colors.

Output:
High-resolution commercial product photography.
Premium brand advertisement.
Realistic scene.
Natural atmosphere.
`.trim();
}