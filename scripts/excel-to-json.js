const XLSX = require("xlsx");
const fs = require("fs");
const path = require("path");

const excelPath = path.join(
  process.cwd(),
  "knowledge",
  "AI-SHOOT_V5_七大架构可运行知识库.xlsx"
);

const outputDir = path.join(process.cwd(), "public", "knowledge");

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const workbook = XLSX.readFile(excelPath);

const sheetMap = {
  "01_产品认知引擎": "product-library.json",
  "02_场景策略引擎": "scene-library.json",
  "03_光线系统": "light-library.json",
  "04_构图系统": "composition-library.json",
  "05_品牌情绪系统": "mood-library.json",
  "06_Prompt工厂": "prompt-library.json",
  "07_自我进化系统": "feedback-library.json",
};

Object.entries(sheetMap).forEach(([sheetName, fileName]) => {
  const sheet = workbook.Sheets[sheetName];

  if (!sheet) {
    console.log(`跳过：没有找到工作表 ${sheetName}`);
    return;
  }

  const data = XLSX.utils.sheet_to_json(sheet, {
    defval: "",
  });

  const outputPath = path.join(outputDir, fileName);

  fs.writeFileSync(outputPath, JSON.stringify(data, null, 2), "utf-8");

  console.log(`已生成：${fileName}，共 ${data.length} 条`);
});

console.log("AI-SHOOT V5 知识库 JSON 生成完成");