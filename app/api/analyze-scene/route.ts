import { NextResponse } from "next/server";

const ARK_API_URL = "https://ark.cn-beijing.volces.com/api/v3/responses";

async function fileToBase64DataUrl(file: File) {
  const sharp = (await import("sharp")).default;
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const compressed = await sharp(buffer, { failOn: "none" })
    .rotate()
    .resize({
      width: 1400,
      height: 1400,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 78 })
    .toBuffer();

  return `data:image/jpeg;base64,${compressed.toString("base64")}`;
}

function pickText(data: any) {
  if (typeof data?.output_text === "string" && data.output_text.trim()) {
    return data.output_text.trim();
  }

  const output = data?.output || [];
  const texts: string[] = [];

  for (const item of output) {
    const content = item?.content || [];
    for (const c of content) {
      if (typeof c?.text === "string") texts.push(c.text);
      if (typeof c?.content === "string") texts.push(c.content);
    }
  }

  return texts.join("\n").trim();
}

function normalizeSceneCoreDescription(text: string) {
  const cleaned = text.replace(/\n{2,}/g, "\n").trim();
  const match = cleaned.match(/【场景核心描述】\s*([^\n]+)/);

  if (match?.[1]) {
    return `【场景核心描述】${match[1].trim()}`;
  }

  const firstLine = cleaned
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean);

  if (!firstLine) return "";
  return `【场景核心描述】${firstLine.replace(/^【.*?】/, "").trim()}`;
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.ARK_API_KEY;
    const model = process.env.ARK_VISION_MODEL || "doubao-seed-1-6-vision-250815";

    if (!apiKey) {
      return NextResponse.json({ success: false, error: "缺少 ARK_API_KEY" }, { status: 500 });
    }

    const formData = await req.formData();
    const scene = String(formData.get("scene") || "").trim();
    const category = String(formData.get("category") || "").trim();
    const image = formData.get("referenceImage");

    if (!(image instanceof File)) {
      return NextResponse.json({ success: false, error: "没有收到参考场景图" }, { status: 400 });
    }

    const imageDataUrl = await fileToBase64DataUrl(image);
    const prompt = `
You are a commercial photography scene analyst.
Analyze the uploaded reference image only as a SCENE reference.

Do not describe or copy the subject, product, person, animal, brand, text, logo, or story in the reference image.
Do not infer product selling points, audience, product category, or usage strategy.
Only extract the environment that can guide commercial photography scene generation.

Output exactly one item in Chinese:
【场景核心描述】用 1 句中文描述场景环境、空间关系、主要表面材质、光线质感、色彩情绪和构图感，80 个汉字以内。

Target scene direction: ${scene}
Product category context: ${category}

The output must not include other sections, bullet points, analysis labels, or explanations.
`.trim();

    const payload = {
      model,
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: prompt },
            { type: "input_image", image_url: imageDataUrl },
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
      return NextResponse.json({ success: false, error: text || "火山方舟返回非 JSON" }, { status: 500 });
    }

    if (!arkRes.ok) {
      return NextResponse.json(
        {
          success: false,
          error: data?.error?.message || data?.message || data?.error || "参考图分析失败",
          raw: data,
        },
        { status: arkRes.status },
      );
    }

    const analysis = normalizeSceneCoreDescription(pickText(data));

    if (!analysis) {
      return NextResponse.json(
        { success: false, error: "参考图分析成功但没有返回文本内容", raw: data },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true, analysis });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "参考图分析接口调用失败" },
      { status: 500 },
    );
  }
}