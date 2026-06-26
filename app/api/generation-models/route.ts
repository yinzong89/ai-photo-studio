import { NextResponse } from "next/server";

function getArkImageModels() {
  const primary = process.env.ARK_IMAGE_MODEL || "doubao-seedream-4-0-250828";
  const fallbacks = (process.env.ARK_IMAGE_FALLBACK_MODELS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return Array.from(new Set([primary, ...fallbacks]));
}

function getModelLabel(model: string, index: number) {
  const role = index === 0 ? "Primary" : "Fallback";
  if (/seedream-4/i.test(model)) return `${role} - Seedream 4.0`;
  if (/seedream-3/i.test(model)) return `${role} - Seedream 3.0`;
  if (/jimeng/i.test(model)) return `${role} - Jimeng Image`;
  return `${role} - ${model}`;
}

export async function GET() {
  const models = getArkImageModels().map((id, index) => ({
    id,
    label: getModelLabel(id, index),
    note: index === 0 ? "default" : "fallback",
  }));

  return NextResponse.json({ success: true, models });
}
