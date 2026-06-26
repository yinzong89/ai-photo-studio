import { NextResponse } from "next/server";

const ARK_API_URL = "https://ark.cn-beijing.volces.com/api/v3/images/generations";
function getArkSize(aspectRatio: string) {
  switch (aspectRatio) {
    case "1:1":
      return "1024x1024";
    case "3:4":
      return "960x1280";
    case "4:5":
      return "1024x1280";
    case "2:3":
      return "896x1344";
    case "9:16":
      return "768x1365";
    case "16:9":
      return "1365x768";
    case "4:3":
      return "1280x960";
    case "3:2":
      return "1344x896";
    case "21:9":
      return "1536x658";
    default:
      return "960x1280";
  }
}
async function fileToBase64DataUrl(file: File) {
  const sharp = (await import("sharp")).default;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const compressed = await sharp(buffer, { failOn: "none" })
    .rotate()
    .resize({
      width: 2200,
      height: 2200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .flatten({ background: "#ffffff" })
    .jpeg({
      quality: 82,
      mozjpeg: true,
    })
    .toBuffer();

  return `data:image/jpeg;base64,${compressed.toString("base64")}`;
}

function getImageUrls(data: any) {
  return (
    data?.data
      ?.map((item: any) => item?.url || item?.b64_json)
      .filter(Boolean) ||
    data?.images?.map((item: any) => item?.url).filter(Boolean) ||
    []
  );
}

function getArkImageModels() {
  const primary = process.env.ARK_IMAGE_MODEL || "doubao-seedream-4-0-250828";
  const fallbacks = (process.env.ARK_IMAGE_FALLBACK_MODELS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return Array.from(new Set([primary, ...fallbacks]));
}

function isModelCapacityError(message: string) {
  return /capacity|busy|rate|429|quota|overload/i.test(message);
}

function normalizeArkError(message: string) {
  if (isModelCapacityError(message)) {
    return "当前生图模型繁忙或容量已满，请稍后重试；也可以在 .env.local 配置 ARK_IMAGE_FALLBACK_MODELS 备用模型。";
  }

  return message || "火山方舟生成失败";
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.ARK_API_KEY;
    let models = getArkImageModels();

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "缺少 ARK_API_KEY，请先配置 .env.local" },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const preferredModel = String(formData.get("model") || "").trim();
    if (preferredModel) {
      models = Array.from(new Set([preferredModel, ...models]));
    }

    const prompt = String(formData.get("prompt") || "").trim();
    const aspectRatio = String(
  formData.get("aspectRatio") || "3:4"
);
    const imageCountRaw = Number(formData.get("imageCount") || 1);
    const imageCount = Math.min(Math.max(imageCountRaw || 1, 1), 4);

    const productImages = formData
      .getAll("productImages")
      .filter((item): item is File => item instanceof File);

    const fallbackImage = formData.get("productImage");
    if (productImages.length === 0 && fallbackImage instanceof File) {
      productImages.push(fallbackImage);
    }

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: "没有收到 Prompt" },
        { status: 400 }
      );
    }

    if (productImages.length === 0) {
      return NextResponse.json(
        { success: false, error: "没有收到产品图片" },
        { status: 400 }
      );
    }

    const imageDataUrls = await Promise.all(
      productImages.slice(0, 6).map((file) => fileToBase64DataUrl(file))
    );

    const finalPrompt = `
参考上传的产品白底图，保留产品本身的造型、材质、颜色、纹理、标签、Logo、比例和结构。
若上传多张产品图，它们是一组同一产品的多角度身份约束，而不是只参考第一张。
01 图权重最高，用于确定产品主身份、整体轮廓、颜色和核心设计；02-06 图共同用于校正侧面、背面、把手、底部、口沿、标签文字、厚薄比例、材质纹理和细节结构。
最终画面只能生成同一个产品，不要把不同角度误判为多个产品，不要创造第二个杯子或器物，不要改变产品类别。

不要保留原始白底。
不要输出孤立产品图。
不要让产品漂浮。
不要改变产品品类。
不要重设计产品。

根据以下商业摄影方案，为这个产品生成完整真实的商业摄影场景：

${prompt}

输出要求：
真实商业摄影，
高级品牌广告质感，
真实桌面或空间环境，
真实光影，
真实接触阴影，
产品主体清晰，
场景自然，
适合小红书、电商详情页、品牌海报使用。
`.trim();

    const allImages: string[] = [];
    const rawResults: any[] = [];
    let usedModel = models[0];

    for (let i = 0; i < imageCount; i++) {
      let generated = false;
      let lastStatus = 500;
      let lastError = "火山方舟生成失败";

      for (const model of models) {
        const payload = {
          model,
          prompt: `${finalPrompt}\n\n这是第 ${i + 1} 张生成，请在保持产品一致的前提下，变化构图、光影或道具细节。`,
          image: imageDataUrls,
          sequential_image_generation: "disabled",
          response_format: "url",
          size: getArkSize(aspectRatio),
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
        rawResults.push({ model, data });

        if (!arkRes.ok) {
          lastStatus = arkRes.status;
          lastError = data?.error?.message || data?.message || "火山方舟生成失败";
          if (isModelCapacityError(lastError) && models.length > 1) continue;

          return NextResponse.json(
            {
              success: false,
              error: normalizeArkError(lastError),
              raw: data,
              model,
            },
            { status: arkRes.status }
          );
        }

        const urls = getImageUrls(data);
        if (urls.length) {
          allImages.push(...urls);
          usedModel = model;
          generated = true;
          break;
        }

        lastError = "火山方舟没有返回图片地址";
      }

      if (!generated) {
        return NextResponse.json(
          {
            success: false,
            error: normalizeArkError(lastError),
            raw: rawResults,
          },
          { status: lastStatus }
        );
      }
    }

    if (!allImages.length) {
      return NextResponse.json({
        success: false,
        error: "火山方舟没有返回图片地址",
        raw: rawResults,
      });
    }

    return NextResponse.json({
      success: true,
      image: allImages[0],
      images: allImages,
      model: usedModel,
      imageCount,
      raw: rawResults,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "火山方舟接口调用失败",
      },
      { status: 500 }
    );
  }
}
