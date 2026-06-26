import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const worksDir = path.join(process.cwd(), "public", "generated");
const dataDir = path.join(process.cwd(), "data");
const worksJsonPath = path.join(dataDir, "generated-works.json");

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function downloadImage(url: string, filePath: string) {
  const res = await fetch(url);
  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  fs.writeFileSync(filePath, buffer);
}

export async function POST(req: Request) {
  try {
    ensureDir(worksDir);
    ensureDir(dataDir);

    const body = await req.json();

    const {
      images = [],
      category = "unknown",
      scene = "",
      prompt = "",
      aspectRatio = "",
      photoStyle = "",
    } = body;

    if (!Array.isArray(images) || images.length === 0) {
      return NextResponse.json(
        { success: false, error: "没有收到图片" },
        { status: 400 }
      );
    }

    const oldWorks = fs.existsSync(worksJsonPath)
      ? JSON.parse(fs.readFileSync(worksJsonPath, "utf-8"))
      : [];

    const savedWorks = [];

    for (const imageUrl of images) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const fileName = `${category}-${id}.jpg`;
      const filePath = path.join(worksDir, fileName);
      const publicUrl = `/generated/${fileName}`;

      await downloadImage(imageUrl, filePath);

      const work = {
        id,
        category,
        scene,
        prompt,
        aspectRatio,
        photoStyle,
        imageUrl: publicUrl,
        createdAt: new Date().toISOString(),
      };

      savedWorks.push(work);
    }

    fs.writeFileSync(
      worksJsonPath,
      JSON.stringify([...savedWorks, ...oldWorks], null, 2),
      "utf-8"
    );

    return NextResponse.json({
      success: true,
      works: savedWorks,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "保存作品失败",
      },
      { status: 500 }
    );
  }
}