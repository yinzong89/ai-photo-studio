const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");
const XLSX = require("xlsx");

const root = process.cwd();
const factoryRoot = path.join(root, "visual-factory");
const inboxDir = path.join(factoryRoot, "inbox");
const processedDir = path.join(factoryRoot, "processed");
const jsonDir = path.join(factoryRoot, "json");
const excelDir = path.join(factoryRoot, "excel");
const dbPath = path.join(factoryRoot, "visual-knowledge-db.json");
const manifestPath = path.join(factoryRoot, "manifest.json");
const publicKnowledgeDir = path.join(root, "public", "knowledge");
const publicVisualSummaryPath = path.join(publicKnowledgeDir, "visual-factory-summary.json");

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff", ".avif"]);
const REBUILD = process.argv.includes("--rebuild");

const CATEGORY_RULES = [
  { category: "茶器", pattern: /tea|teaware|茶|茶器|茶具|壶|盖碗|瓷|紫砂|青花|朱泥/i },
  { category: "咖啡杯", pattern: /coffee|咖啡|杯|mug|cup|拿铁|latte/i },
  { category: "香氛", pattern: /fragrance|perfume|香氛|香水|扩香/i },
  { category: "护肤品", pattern: /skincare|cream|bottle|护肤|面霜|精华|乳液|瓶/i },
  { category: "食品包装", pattern: /food|snack|package|食品|零食|包装|礼盒/i },
];

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function ensureFactory() {
  [factoryRoot, inboxDir, processedDir, jsonDir, excelDir].forEach(ensureDir);
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify({ version: "visual-knowledge-db-v1", items: [] }, null, 2), "utf-8");
  }
}

function loadDb() {
  ensureFactory();
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function saveDb(db) {
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf-8");
}

function hashFile(filePath) {
  const hash = crypto.createHash("sha1");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{Script=Han}a-z0-9]+/giu, "-")
    .replace(/^-+|-+$/g, "") || "image";
}

function getImageFiles(dir) {
  if (!fs.existsSync(dir)) return [];

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...getImageFiles(fullPath));
      continue;
    }

    if (entry.isFile() && IMAGE_EXTS.has(path.extname(entry.name).toLowerCase())) {
      files.push(fullPath);
    }
  }

  return files;
}

function getDominantTone(stats) {
  const channels = stats.channels || [];
  const r = channels[0]?.mean ?? 128;
  const g = channels[1]?.mean ?? 128;
  const b = channels[2]?.mean ?? 128;
  const brightness = (r + g + b) / 3;
  const warmth = r - b;

  if (brightness < 72) return { tone: "暗调", brightness: "low", warmth };
  if (brightness > 188) return { tone: "明亮调", brightness: "high", warmth };
  if (warmth > 16) return { tone: "暖调", brightness: "medium", warmth };
  if (warmth < -14) return { tone: "冷调", brightness: "medium", warmth };
  return { tone: "中性调", brightness: "medium", warmth };
}

function inferLighting(tone, metadata) {
  const ratio = metadata.width && metadata.height ? metadata.width / metadata.height : 1;
  if (tone.tone === "暗调") return "暗调柔光";
  if (tone.tone === "明亮调") return "通透柔光";
  if (tone.tone === "暖调") return "温润柔光";
  if (ratio > 1.2) return "空间柔光";
  return "自然柔光";
}

function inferComposition(metadata) {
  if (!metadata.width || !metadata.height) return "未知构图";
  const ratio = metadata.width / metadata.height;
  if (ratio > 1.25) return "横构图";
  if (ratio < 0.85) return "竖构图";
  return "方构图";
}

function inferCategory(filePath) {
  const relative = path.relative(inboxDir, filePath);
  const parts = relative.split(path.sep);
  const folderSignal = parts.length > 1 ? parts.slice(0, -1).join(" ") : "";
  const nameSignal = path.basename(filePath, path.extname(filePath));
  const signal = `${folderSignal} ${nameSignal}`;

  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(signal)) return rule.category;
  }

  return "未分类";
}

async function analyzeImage(filePath) {
  const image = sharp(filePath);
  const metadata = await image.metadata();
  const stats = await image.stats();
  const hash = hashFile(filePath);
  const tone = getDominantTone(stats);
  const category = inferCategory(filePath);
  const lighting = inferLighting(tone, metadata);
  const composition = inferComposition(metadata);
  const aspectRatio = metadata.width && metadata.height ? `${metadata.width}:${metadata.height}` : "";
  const shortHash = hash.slice(0, 8);
  const ext = ".jpg";
  const autoName = `${category}-${tone.tone}-${lighting}-${composition}-${shortHash}`;
  const fileSlug = slugify(autoName);
  const categoryDir = path.join(processedDir, category);
  ensureDir(categoryDir);

  const processedPath = path.join(categoryDir, `${fileSlug}${ext}`);

  await image
    .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 92 })
    .toFile(processedPath);

  const record = {
    id: `VK_${shortHash}`,
    hash,
    originalName: path.basename(filePath),
    title: autoName,
    category,
    autoName: `${fileSlug}${ext}`,
    sourcePath: filePath,
    imagePath: processedPath,
    relativeImagePath: path.relative(root, processedPath).replace(/\\/g, "/"),
    width: metadata.width || 0,
    height: metadata.height || 0,
    aspectRatio,
    format: metadata.format || "",
    tone: tone.tone,
    lighting,
    composition,
    mood: inferMood(tone, lighting),
    materialHints: inferMaterialHints(category),
    tags: [category, tone.tone, lighting, composition].filter((value) => value && value !== "未分类"),
    promptFragments: buildPromptFragments({ category, tone: tone.tone, lighting, composition }),
    createdAt: new Date().toISOString(),
    status: category === "未分类" ? "needs-category-review" : "auto-analyzed",
  };

  const jsonPath = path.join(jsonDir, `${fileSlug}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(record, null, 2), "utf-8");

  return record;
}

function inferMood(tone, lighting) {
  if (tone.tone === "暗调") return "沉静 / 高级 / 戏剧感";
  if (lighting.includes("温润")) return "温润 / 克制 / 东方感";
  if (tone.tone === "明亮调") return "清透 / 自然 / 生活方式";
  return "真实 / 干净 / 商业感";
}

function inferMaterialHints(category) {
  if (category === "茶器") return ["陶瓷肌理", "釉面", "器型比例", "温润灰阶"];
  if (category === "咖啡杯") return ["杯口高光", "把手结构", "陶瓷触感", "生活方式"];
  if (category === "香氛") return ["玻璃反射", "液体通透", "瓶身边缘高光"];
  if (category === "护肤品") return ["瓶身反光", "膏体质感", "包装文字", "洁净感"];
  return ["真实材质", "自然高光", "接触阴影"];
}

function buildPromptFragments({ category, tone, lighting, composition }) {
  return [
    `${category}参考图`,
    `${tone}`,
    `${lighting}`,
    `${composition}`,
    "真实材质表现",
    "自然接触阴影",
    "商业摄影质感",
  ];
}

function exportExcel(items) {
  const rows = items.map((item) => ({
    ID: item.id,
    自动命名: item.title,
    分类: item.category,
    色调: item.tone,
    光线: item.lighting,
    构图: item.composition,
    情绪: item.mood,
    材质提示: item.materialHints.join(" / "),
    标签: item.tags.join(" / "),
    Prompt片段: item.promptFragments.join(" + "),
    宽度: item.width,
    高度: item.height,
    图片路径: item.relativeImagePath,
    原文件名: item.originalName,
    创建时间: item.createdAt,
    状态: item.status,
  }));

  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, sheet, "视觉知识库");
  const excelPath = path.join(excelDir, `visual-knowledge-${Date.now()}.xlsx`);
  XLSX.writeFile(workbook, excelPath);
  return excelPath;
}

function countValues(values, limit = 12) {
  const counts = new Map();
  for (const value of values.flat().filter(Boolean)) {
    counts.set(value, (counts.get(value) || 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([value, count]) => ({ value, count }));
}

function exportPublicVisualSummary(db) {
  ensureDir(publicKnowledgeDir);

  const groups = new Map();
  for (const item of db.items) {
    const category = item.category || "未分类";
    groups.set(category, [...(groups.get(category) || []), item]);
  }

  const categories = [...groups.entries()]
    .map(([category, items]) => ({
      category,
      sampleCount: items.length,
      updatedAt: items[0]?.createdAt || new Date().toISOString(),
      lighting: countValues(items.map((item) => item.lighting), 10),
      composition: countValues(items.map((item) => item.composition), 10),
      tone: countValues(items.map((item) => item.tone), 8),
      materialHints: countValues(items.map((item) => item.materialHints || []), 10),
      promptFragments: countValues(items.map((item) => item.promptFragments || []), 12),
      examples: items.slice(0, 12).map((item) => ({
        id: item.id,
        title: item.title,
        imagePath: item.relativeImagePath,
        lighting: item.lighting,
        composition: item.composition,
        tone: item.tone,
      })),
    }))
    .sort((a, b) => b.sampleCount - a.sampleCount);

  const summary = {
    version: "visual-factory-summary-v1",
    totalItems: db.items.length,
    categories,
    updatedAt: new Date().toISOString(),
  };

  fs.writeFileSync(publicVisualSummaryPath, JSON.stringify(summary, null, 2), "utf-8");
  return publicVisualSummaryPath;
}

async function main() {
  ensureFactory();

  const files = getImageFiles(inboxDir);
  const db = REBUILD ? { version: "visual-knowledge-db-v1", items: [] } : loadDb();
  const knownHashes = new Set(db.items.map((item) => item.hash));
  const newItems = [];

  for (const filePath of files) {
    const hash = hashFile(filePath);
    if (knownHashes.has(hash)) {
      console.log(`Skip duplicate: ${path.basename(filePath)}`);
      continue;
    }

    const item = await analyzeImage(filePath);
    db.items.unshift(item);
    knownHashes.add(item.hash);
    newItems.push(item);
    console.log(`Analyzed: ${item.originalName} -> ${item.autoName}`);
  }

  saveDb(db);
  const excelPath = exportExcel(db.items);
  const publicSummaryPath = exportPublicVisualSummary(db);

  const manifest = {
    version: "visual-knowledge-factory-v1",
    inboxDir,
    processedDir,
    jsonDir,
    excelPath,
    publicSummaryPath,
    totalItems: db.items.length,
    newItems: newItems.length,
    unclassifiedItems: db.items.filter((item) => item.category === "未分类").length,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");

  console.log(`Done. New: ${newItems.length}, Total: ${db.items.length}, Unclassified: ${manifest.unclassifiedItems}`);
  console.log(`Excel: ${excelPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
