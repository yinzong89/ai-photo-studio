const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");

const projectRoot = process.cwd();
const inputDir = path.join(projectRoot, "knowledge", "domains");
const outputDir = path.join(projectRoot, "public", "knowledge", "domains");
const manifestPath = path.join(outputDir, "manifest.json");

const STANDARD_SHEETS = {
  usage: "📖 使用说明",
  base: "① 基础分析总表",
  formulas: "② AI复刻公式总表",
  tagDictionary: "③-A 标签字典",
  imageTags: "③-B 图-标签关联",
  tokens: "③-C Token标准化",
  insights: "④ 爆款洞察总表",
  sceneElements: "⑤ 场景元素库",
  lighting: "⑥ 光线库",
  composition: "⑦ 构图库",
  mood: "⑧ 品牌情绪库",
  scores: "⑨ 五维评分库",
  promptBuilder: "ⓑ prompt_builder",
  outputs: "ⓐ 生成输出层",
  sceneFormulaWeights: "⑩ 场景公式权重映射",
  feedbackLoop: "ⓞ feedback_loop",
  failurePatterns: "⑪ failure_pattern_dict",
  sceneMixRecipes: "⑫ scene_mix_recipe",
  promptHistory: "ⓩ prompt_version_history",
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\.(xlsx|xls)$/i, "")
    .replace(/通用知识库|知识库|_?1\.0|v\d+(\.\d+)?/gi, "")
    .replace(/[^\p{Script=Han}a-z0-9]+/giu, "-")
    .replace(/^-+|-+$/g, "") || "domain";
}

function normalizeKey(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, "_");
}

function readSheet(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];

  return XLSX.utils.sheet_to_json(sheet, {
    defval: "",
    raw: false,
  });
}

function pickSheet(workbook, exactName) {
  if (workbook.Sheets[exactName]) return exactName;
  return workbook.SheetNames.find((name) => name.includes(exactName.replace(/[①-⑫ⓐⓑⓞⓩ📖\s-]/g, "")));
}

function byId(rows, idKey = "编号") {
  const result = {};
  for (const row of rows) {
    const id = String(row[idKey] || "").trim();
    if (!id) continue;
    if (!result[id]) result[id] = [];
    result[id].push(row);
  }
  return result;
}

function deriveDomainName(slug, baseRows) {
  const first = baseRows.find((row) => row["产品类型"] || row["产品材质"]);
  if (!first) return slug;

  const product = String(first["产品类型"] || "").trim();
  if (product.includes("茶") || product.includes("壶") || product.includes("瓷")) return "茶器";
  if (product.includes("咖啡") || product.includes("杯")) return "咖啡杯";
  return product || slug;
}

function buildSummary(domainName, mapped) {
  const baseRows = mapped.base || [];
  const insights = mapped.insights || [];
  const lighting = mapped.lighting || [];
  const composition = mapped.composition || [];
  const mood = mapped.mood || [];
  const scores = mapped.scores || [];

  const productTypes = unique(baseRows.map((row) => row["产品类型"]));
  const materials = unique(baseRows.map((row) => row["产品材质"]));
  const scenes = unique(baseRows.map((row) => row["场景类型"]));
  const styles = unique(baseRows.map((row) => row["风格"]));
  const lightNames = unique(lighting.map((row) => row["光线名称"]));
  const compositionNames = unique(composition.map((row) => row["构图名称"]));
  const moodNames = unique(mood.map((row) => row["情绪"]));

  const scoreItems = scores
    .map((row) => Number(row["分数"]))
    .filter((num) => Number.isFinite(num));
  const averageScore = scoreItems.length
    ? Math.round((scoreItems.reduce((sum, value) => sum + value, 0) / scoreItems.length) * 10) / 10
    : null;

  return {
    domainName,
    sampleCount: baseRows.length,
    productTypes,
    materials,
    scenes,
    styles,
    lighting: lightNames,
    composition: compositionNames,
    moods: moodNames,
    topInsights: insights.slice(0, 8).map((row) => row["爆款洞察"]).filter(Boolean),
    averageScore,
  };
}

function unique(values) {
  return [...new Set(values.map((value) => String(value || "").trim()).filter(Boolean))];
}

function workbookToDomain(filePath) {
  const workbook = XLSX.readFile(filePath);
  const fileName = path.basename(filePath);
  const slug = slugify(fileName);
  const mapped = {};
  const rawSheets = {};

  for (const [key, sheetName] of Object.entries(STANDARD_SHEETS)) {
    const actualSheet = pickSheet(workbook, sheetName);
    mapped[key] = actualSheet ? readSheet(workbook, actualSheet) : [];
  }

  for (const sheetName of workbook.SheetNames) {
    rawSheets[normalizeKey(sheetName)] = readSheet(workbook, sheetName);
  }

  const domainName = deriveDomainName(slug, mapped.base);

  return {
    slug,
    name: domainName,
    sourceFile: fileName,
    updatedAt: new Date().toISOString(),
    schema: "ai-shoot-domain-knowledge-v1",
    summary: buildSummary(domainName, mapped),
    indexes: {
      baseById: byId(mapped.base),
      sceneElementsById: byId(mapped.sceneElements),
      scoresById: byId(mapped.scores),
      tagsByImageId: byId(mapped.imageTags),
    },
    tables: mapped,
    rawSheets,
  };
}

function main() {
  ensureDir(inputDir);
  ensureDir(outputDir);

  const files = fs
    .readdirSync(inputDir)
    .filter((file) => /\.(xlsx|xls)$/i.test(file))
    .sort();

  const manifest = [];

  for (const file of files) {
    const fullPath = path.join(inputDir, file);
    const domain = workbookToDomain(fullPath);
    const outputPath = path.join(outputDir, `${domain.slug}.json`);

    fs.writeFileSync(outputPath, JSON.stringify(domain, null, 2), "utf-8");

    manifest.push({
      slug: domain.slug,
      name: domain.name,
      sourceFile: domain.sourceFile,
      updatedAt: domain.updatedAt,
      output: `/knowledge/domains/${domain.slug}.json`,
      sampleCount: domain.summary.sampleCount,
      sceneCount: domain.summary.scenes.length,
      lightingCount: domain.summary.lighting.length,
      compositionCount: domain.summary.composition.length,
    });

    console.log(`Imported ${file} -> ${path.basename(outputPath)} (${domain.summary.sampleCount} samples)`);
  }

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  console.log(`Done. ${manifest.length} domain workbook(s) imported.`);
}

main();
