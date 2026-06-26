import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

type ProductAsset = {
  id: string;
  name: string;
  originalName: string;
  imageUrl: string;
  fileName: string;
  size: number;
  type: string;
  createdAt: string;
};

const dataDir = path.join(process.cwd(), "data");
const publicDir = path.join(process.cwd(), "public", "studio-assets", "product-library");
const jsonPath = path.join(dataDir, "product-library.json");
const publicBasePath = "/studio-assets/product-library";

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function readAssets(): ProductAsset[] {
  if (!fs.existsSync(jsonPath)) return [];
  const raw = fs.readFileSync(jsonPath, "utf-8").trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAssets(assets: ProductAsset[]) {
  ensureDir(dataDir);
  fs.writeFileSync(jsonPath, JSON.stringify(assets, null, 2), "utf-8");
}

function safeExt(file: File) {
  const fromName = path.extname(file.name || "").toLowerCase().replace(/[^.a-z0-9]/g, "");
  if (fromName) return fromName;
  if (file.type === "image/png") return ".png";
  if (file.type === "image/webp") return ".webp";
  return ".jpg";
}

export async function GET() {
  return NextResponse.json({ success: true, assets: readAssets() });
}

export async function POST(req: Request) {
  try {
    ensureDir(publicDir);
    ensureDir(dataDir);

    const formData = await req.formData();
    const files = formData.getAll("files").filter((item): item is File => item instanceof File);

    if (!files.length) {
      return NextResponse.json({ success: false, error: "没有收到产品白底图" }, { status: 400 });
    }

    const oldAssets = readAssets();
    const savedAssets: ProductAsset[] = [];

    for (const file of files) {
      if (!file.type.startsWith("image/")) continue;

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const ext = safeExt(file);
      const fileName = `product-${id}${ext}`;
      const filePath = path.join(publicDir, fileName);
      const buffer = Buffer.from(await file.arrayBuffer());
      fs.writeFileSync(filePath, buffer);

      savedAssets.push({
        id,
        name: file.name.replace(/\.[^.]+$/, "") || "产品白底图",
        originalName: file.name || fileName,
        imageUrl: `${publicBasePath}/${fileName}`,
        fileName,
        size: file.size,
        type: file.type,
        createdAt: new Date().toISOString(),
      });
    }

    const nextAssets = [...savedAssets, ...oldAssets];
    writeAssets(nextAssets);

    return NextResponse.json({ success: true, assets: savedAssets, allAssets: nextAssets });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || "保存产品素材失败" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json();
    const id = String(body?.id || "");
    if (!id) return NextResponse.json({ success: false, error: "缺少产品素材 ID" }, { status: 400 });

    const assets = readAssets();
    const target = assets.find((asset) => asset.id === id);
    const nextAssets = assets.filter((asset) => asset.id !== id);

    if (target) {
      const filePath = path.join(publicDir, target.fileName);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    writeAssets(nextAssets);
    return NextResponse.json({ success: true, assets: nextAssets });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || "删除产品素材失败" }, { status: 500 });
  }
}