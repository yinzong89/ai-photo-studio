import { NextResponse } from "next/server";

const ARK_API_URL = "https://ark.cn-beijing.volces.com/api/v3/responses";

async function fileToBase64DataUrl(file: File) {
  const sharp = (await import("sharp")).default;
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const compressed = await sharp(buffer, { failOn: "none" })
    .rotate()
    .resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 78, mozjpeg: true })
    .toBuffer();

  return `data:image/jpeg;base64,${compressed.toString("base64")}`;
}

function pickText(data: any) {
  if (typeof data?.output_text === "string" && data.output_text.trim()) return data.output_text.trim();
  const output = data?.output || [];
  const texts: string[] = [];

  for (const item of output) {
    for (const content of item?.content || []) {
      if (typeof content?.text === "string") texts.push(content.text);
      if (typeof content?.content === "string") texts.push(content.content);
    }
  }

  return texts.join("\n").trim();
}

function parseJson(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.ARK_API_KEY;
    const model = process.env.ARK_VISION_MODEL || "doubao-seed-1-6-vision-250815";

    if (!apiKey) {
      return NextResponse.json({ success: false, error: "缺少 ARK_API_KEY" }, { status: 500 });
    }

    const formData = await req.formData();
    const productImages = formData.getAll("productImages").filter((item): item is File => item instanceof File).slice(0, 6);
    const domainName = String(formData.get("domainName") || "").trim();
    const domainFocus = String(formData.get("domainFocus") || "").trim();
    const scene = String(formData.get("scene") || "").trim();

    if (!productImages.length) {
      return NextResponse.json({ success: false, error: "没有收到产品图" }, { status: 400 });
    }

    const imageUrls = await Promise.all(productImages.map((file) => fileToBase64DataUrl(file)));
    const prompt = `
你是商业摄影策划师、消费品视觉导演和电商品牌顾问。
请基于上传的 1-6 张同一产品白底图，反推适合该产品的商业摄影创作策略。

重要规则：
1. 这些图片是同一产品的多角度参考，用于识别产品品类、材质、结构、颜色、标签和卖点。
2. 不要把多个角度误判为多个产品。
3. 不要输出长文，不要写散文。
4. 只输出 JSON，不要 Markdown。
5. 若识别不确定，也要给出适合中小商家验证市场的稳妥方案。

当前细分知识库：${domainName || "未指定"}
知识库产品关注：${domainFocus || "材质、结构、卖点、商业转化"}
当前推荐场景：${scene || "算法推荐场景"}

JSON 格式：
{
  "productCategory": "产品品类，10字以内",
  "audience": "背后使用这个产品的人群",
  "usageScene": "使用这个产品的真实生活/商业场景",
  "environment": "适合出图的场景环境",
  "sellingPoints": "产品视觉卖点，3-6个短语",
  "sceneConcept": "一段可执行的商业摄影创作场景",
  "promptHints": "适合写入最终Prompt的关键词"
}
`.trim();

    const payload = {
      model,
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: prompt },
            ...imageUrls.map((image_url) => ({ type: "input_image", image_url })),
          ],
        },
      ],
    };

    const arkRes = await fetch(ARK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    const text = await arkRes.text();
    let data: any;

    try {
      data = JSON.parse(text);
    } catch {
      return NextResponse.json({ success: false, error: text || "视觉模型返回非 JSON" }, { status: 500 });
    }

    if (!arkRes.ok) {
      return NextResponse.json(
        { success: false, error: data?.error?.message || data?.message || "产品分析失败", raw: data },
        { status: arkRes.status },
      );
    }

    const outputText = pickText(data);
    const brief = parseJson(outputText);

    if (!brief) {
      return NextResponse.json({ success: false, error: "产品分析成功但未返回可解析 JSON", raw: data, text: outputText }, { status: 500 });
    }

    return NextResponse.json({ success: true, brief, text: outputText });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || "产品分析接口调用失败" }, { status: 500 });
  }
}
