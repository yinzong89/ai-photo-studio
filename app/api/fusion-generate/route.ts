import { NextResponse } from "next/server";

export const runtime = "nodejs";
const ARK_API_URL = "https://ark.cn-beijing.volces.com/api/v3/images/generations";

async function fileToBase64DataUrl(file: File) {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const mime = file.type || "image/png";
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.ARK_API_KEY;
    const model = process.env.ARK_IMAGE_MODEL || "doubao-seedream-4-0-250828";
    if (!apiKey) return NextResponse.json({ success:false, error:"缺少 ARK_API_KEY，请先配置 .env.local" }, { status:500 });

    const formData = await req.formData();
    const prompt = String(formData.get("prompt") || "").trim();
    const size = String(formData.get("size") || "960x1280");
    const aspectRatio = String(formData.get("aspectRatio") || "3:4");
    const productImage = formData.get("productImage");
    const sceneReference = formData.get("sceneReference");

    if (!prompt) return NextResponse.json({ success:false, error:"没有收到 Prompt" }, { status:400 });
    if (!(productImage instanceof File)) return NextResponse.json({ success:false, error:"没有收到产品图片 productImage" }, { status:400 });
    if (!(sceneReference instanceof File)) return NextResponse.json({ success:false, error:"没有收到场景参考图 sceneReference" }, { status:400 });

    const productDataUrl = await fileToBase64DataUrl(productImage);
    const sceneDataUrl = await fileToBase64DataUrl(sceneReference);

    const finalPrompt = `
你是一名专业商业摄影师、广告摄影修图师、产品视觉合成师。

输入图片说明：
第一张图 = 产品图，是最终画面的唯一产品主体。
第二张图 = 场景参考图，只用于参考空间、光线、材质、构图和氛围。

任务：
真正重新绘制一张商业摄影成片，把第一张图中的产品自然融入第二张场景中。
这不是两张图叠加，不是贴图，不是抠图合成。

核心要求：
1. 以第一张图中的产品作为唯一产品主体。
2. 删除或忽略第二张场景图里的原有产品、包装、瓶子、杯子、食品、人物、文字和 Logo。
3. 产品必须自然落在桌面、地面或合理承载面上。
4. 重新绘制产品与场景之间的受光、暗部、接触阴影、环境反光、景深和透视。
5. 产品边缘要自然融合，不要出现抠图边、贴图感、塑料感、AI味。
6. 产品比例、方向和构图要符合真实商业摄影。
7. 尽量保留第一张产品的形状、颜色、材质、包装结构和可识别特征。
8. 允许为了真实光影进行摄影级轻微重绘，但不要把产品改成别的品类。
9. 画面比例为 ${aspectRatio}。

用户生成要求：
${prompt}

输出：真实商业摄影，高级广告摄影质感，自然光影融合，真实接触阴影，产品主体清晰，场景自然，适合小红书、电商详情页、品牌海报使用。
`.trim();

    const payload = {
      model,
      prompt: finalPrompt,
      image: [productDataUrl, sceneDataUrl],
      sequential_image_generation: "disabled",
      response_format: "url",
      size,
      stream: false,
      watermark: false
    };

    const arkRes = await fetch(ARK_API_URL, {
      method: "POST",
      headers: { "Content-Type":"application/json", Authorization:`Bearer ${apiKey}` },
      body: JSON.stringify(payload)
    });
    const data = await arkRes.json();

    if (!arkRes.ok) {
      return NextResponse.json({ success:false, error:data?.error?.message || data?.message || "火山方舟真实融合生成失败", raw:data }, { status:arkRes.status });
    }

    const imageUrl = data?.data?.[0]?.url || data?.data?.[0]?.b64_json || data?.images?.[0]?.url || "";
    if (!imageUrl) return NextResponse.json({ success:false, error:"火山方舟没有返回图片", raw:data }, { status:500 });

    return NextResponse.json({ success:true, image:imageUrl, images:[imageUrl], raw:data, model });
  } catch (error:any) {
    return NextResponse.json({ success:false, error:error?.message || "真实融合生成失败" }, { status:500 });
  }
}
