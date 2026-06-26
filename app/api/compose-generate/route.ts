import { NextResponse } from "next/server";

export const runtime = "nodejs";

const ARK_API_URL = "https://ark.cn-beijing.volces.com/api/v3/images/generations";

async function fileToBase64DataUrl(file: File) {
const arrayBuffer = await file.arrayBuffer();
const buffer = Buffer.from(arrayBuffer);
const mime = file.type || "image/png";
return `data:${mime};base64,${buffer.toString("base64")}`;
}

async function imageUrlToDataUrl(url: string) {
const res = await fetch(url);
if (!res.ok) throw new Error("背景图下载失败");

const contentType = res.headers.get("content-type") || "image/png";
const arrayBuffer = await res.arrayBuffer();
const buffer = Buffer.from(arrayBuffer);

return `data:${contentType};base64,${buffer.toString("base64")}`;
}

export async function POST(req: Request) {
try {
const apiKey = process.env.ARK_API_KEY;
const model = process.env.ARK_IMAGE_MODEL || "doubao-seedream-4-0-250828";


if (!apiKey) {
  return NextResponse.json(
    { success: false, error: "缺少 ARK_API_KEY，请先配置 .env.local" },
    { status: 500 }
  );
}

const formData = await req.formData();

const prompt = String(formData.get("prompt") || "").trim();
const size = String(formData.get("size") || "960x1280");
const aspectRatio = String(formData.get("aspectRatio") || "3:4");
const sceneReference = formData.get("sceneReference");

if (!prompt) {
  return NextResponse.json(
    { success: false, error: "没有收到 Prompt" },
    { status: 400 }
  );
}

let sceneReferenceDataUrl: string | null = null;

if (sceneReference instanceof File) {
  sceneReferenceDataUrl = await fileToBase64DataUrl(sceneReference);
}

const finalPrompt = `


你是一名专业商业摄影布景师。

任务：
只生成一个真实商业摄影背景场景，不要生成任何产品主体。

重要要求：

1. 画面中不要出现产品、包装、瓶子、杯子、盒子、食品、人物、文字、Logo。
2. 只生成干净真实的桌面、空间、背景、光影和道具氛围。
3. 画面中央偏下方需要预留一个自然的产品摆放区域。
4. 预留区域要有真实桌面、真实接触阴影条件和自然光线。
5. 不要让画面太满。
6. 背景服务于后续透明 PNG 产品合成。
7. 画面比例为 ${aspectRatio}。

如果上传了场景参考图：
只参考它的光线、构图、色调、材质、空间关系和氛围。
不要复制其中的主体产品或物品。

场景方案：
${prompt}

输出风格：
真实商业摄影背景，
高级品牌广告质感，
自然光影，
干净构图，
有氛围但不抢主体，
适合后续叠加透明 PNG 产品图。
`.trim();


const payload: any = {
  model,
  prompt: finalPrompt,
  sequential_image_generation: "disabled",
  response_format: "url",
  size,
  stream: false,
  watermark: false,
};

if (sceneReferenceDataUrl) {
  payload.image = [sceneReferenceDataUrl];
}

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
    {
      success: false,
      error: data?.error?.message || data?.message || "火山方舟生成失败",
      raw: data,
    },
    { status: arkRes.status }
  );
}

const backgroundUrl =
  data?.data?.[0]?.url ||
  data?.images?.[0]?.url ||
  "";

const backgroundB64 =
  data?.data?.[0]?.b64_json ||
  data?.images?.[0]?.b64_json ||
  "";

let backgroundDataUrl = "";

if (backgroundB64) {
  backgroundDataUrl = `data:image/png;base64,${backgroundB64}`;
} else if (backgroundUrl) {
  backgroundDataUrl = await imageUrlToDataUrl(backgroundUrl);
}

if (!backgroundDataUrl) {
  return NextResponse.json(
    {
      success: false,
      error: "火山方舟没有返回背景图片",
      raw: data,
    },
    { status: 500 }
  );
}

return NextResponse.json({
  success: true,
  image: backgroundDataUrl,
  images: [backgroundDataUrl],
  raw: data,
  model,
});


} catch (error: any) {
return NextResponse.json(
{
success: false,
error: error?.message || "V4透明PNG背景生成失败",
},
{ status: 500 }
);
}
}
