import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const worksJsonPath = path.join(process.cwd(), "data", "generated-works.json");

export async function GET() {
  try {
    if (!fs.existsSync(worksJsonPath)) {
      return NextResponse.json({
        success: true,
        works: [],
      });
    }

    const raw = fs.readFileSync(worksJsonPath, "utf-8").trim();
    const works = raw ? JSON.parse(raw) : [];

    return NextResponse.json({
      success: true,
      works,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "读取作品失败",
      },
      { status: 500 }
    );
  }
}