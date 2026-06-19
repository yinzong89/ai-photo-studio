import { findByKeywords } from "./knowledgeEngine";

export function buildPrompt(
  knowledge: any,
  category: string,
  style: string,
  scene: string
) {
  const matched = findByKeywords(knowledge, [
    category,
    style,
    scene,
    "光线",
    "构图",
    "场景",
    "材质",
    "情绪",
    "爆款",
    "Prompt",
  ]);

  return `
【AI-SHOOT 商业摄影 Prompt】

产品类别：
${category}

视觉风格：
${style}

拍摄场景：
${scene}

知识库匹配参考：
${matched.join("\n\n") || "暂无精准匹配，使用通用商业摄影逻辑。"}

请生成以下内容：

1. 中文摄影方案：
描述主体、场景、道具、光线、构图、氛围。

2. 英文 AI Prompt：
适合 Flux / Midjourney / SDXL，强调真实产品、商业摄影、高级质感、自然光。

3. Negative Prompt：
避免产品变形、塑料感、廉价电商风、手部畸形、文字乱码、过度饱和、杂乱背景。

4. 光线建议：
说明主光方向、光质、阴影层次。

5. 构图建议：
说明主体位置、留白、景深、视觉动线。

6. 商业用途：
适合电商主图、小红书封面、品牌海报、详情页场景图。
`;
}