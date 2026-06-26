import { NextResponse } from "next/server";

export const runtime = "nodejs";

const ARK_API_URL = "https://ark.cn-beijing.volces.com/api/v3/images/generations";

const SIZE_MAP: Record<string, string> = {
  original: "960x1280",
  xhs43: "960x1280",
  xhs45: "1024x1280",
  square: "1024x1024",
  story: "768x1365",
  wide: "1365x768",
};

async function fileToBase64DataUrl(file: File) {
  const sharp = (await import("sharp")).default;
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const compressed = await sharp(buffer)
    .resize({ width: 2200, height: 2200, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 92 })
    .toBuffer();

  return `data:image/jpeg;base64,${compressed.toString("base64")}`;
}

function getImageUrl(data: any) {
  return data?.data?.[0]?.url || data?.data?.[0]?.b64_json || data?.images?.[0]?.url || "";
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.ARK_API_KEY;
    const model = process.env.ARK_IMAGE_MODEL || "doubao-seedream-4-0-250828";

    if (!apiKey) {
      return NextResponse.json({ success: false, error: "Missing ARK_API_KEY" }, { status: 500 });
    }

    const formData = await req.formData();
    const image = formData.get("image");
    const styleName = String(formData.get("styleName") || "自然社交美照");
    const styleReason = String(formData.get("styleReason") || "");
    const categoryName = String(formData.get("categoryName") || "人像美照");
    const strength = String(formData.get("strength") || "72");
    const socialSize = String(formData.get("socialSize") || "xhs43");
    const size = SIZE_MAP[socialSize] || SIZE_MAP.xhs43;

    if (!(image instanceof File)) {
      return NextResponse.json({ success: false, error: "No image file received" }, { status: 400 });
    }

    const imageDataUrl = await fileToBase64DataUrl(image);
    const finalPrompt = `
你是一名专业人像修图师和小红书内容审美顾问。
请基于上传照片进行真实 AI 后期修图，不要改变人物身份、五官结构、发型、服装款式、年龄、体型和关键背景关系。

照片类型：${categoryName}
目标风格：${styleName}
风格说明：${styleReason}
修图强度：${strength}/100

修图要求：
1. 保留真实人物，不要网红脸，不要改变脸型和五官比例。
2. 优化曝光、肤色、对比、色温、暗部层次和整体影调。
3. 适度改善皮肤质感，但保留真实纹理，避免磨皮塑料感。
4. 根据目标风格统一画面色彩和氛围。
5. 如果是风景、美食、孩童或生活照片，以真实记录为主，不要过度商业化。
6. 输出适合小红书、朋友圈、头像或日常社媒发布的高清照片。
7. 不添加文字、水印、边框、贴纸或额外人物。
`.trim();

    const payload = {
      model,
      prompt: finalPrompt,
      image: [imageDataUrl],
      sequential_image_generation: "disabled",
      response_format: "url",
      size,
      stream: false,
      watermark: false,
    };

    const arkRes = await fetch(ARK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await arkRes.json();
    if (!arkRes.ok) {
      return NextResponse.json(
        { success: false, error: data?.error?.message || data?.message || "AI retouch failed", raw: data },
        { status: arkRes.status },
      );
    }

    const imageUrl = getImageUrl(data);
    if (!imageUrl) {
      return NextResponse.json({ success: false, error: "AI did not return an image", raw: data }, { status: 500 });
    }

    return NextResponse.json({ success: true, image: imageUrl, model, size, raw: data });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || "AI retouch request failed" }, { status: 500 });
  }
}
