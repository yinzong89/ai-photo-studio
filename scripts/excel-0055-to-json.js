const XLSX = require("xlsx");
const fs = require("fs");
const path = require("path");

const excelPath = path.join(process.cwd(), "0055.xlsx");
const outputDir = path.join(process.cwd(), "public", "knowledge");

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const workbook = XLSX.readFile(excelPath);

const sheetMap = {
  "① 基础分析总表": "product-library.json",
  "⑤ 场景元素库": "scene-library.json",
  "⑥ 光线库": "light-library.json",
  "⑦ 构图库": "composition-library.json",
  "⑧ 品牌情绪库": "mood-library.json",
};

Object.entries(sheetMap).forEach(([sheetName, fileName]) => {
  const sheet = workbook.Sheets[sheetName];

  if (!sheet) {
    console.log(`跳过：没有找到工作表 ${sheetName}`);
    return;
  }

  const data = XLSX.utils.sheet_to_json(sheet, { defval: "" });
  const outputPath = path.join(outputDir, fileName);

  fs.writeFileSync(outputPath, JSON.stringify(data, null, 2), "utf-8");

  console.log(`已生成：${fileName}，共 ${data.length} 条`);
});

console.log("0055 细分知识库 JSON 生成完成");