const XLSX = require("xlsx");
const fs = require("fs");
const path = require("path");

const excelPath = path.join(__dirname, "../knowledge/photography.xlsx");
const outputPath = path.join(__dirname, "../public/knowledge/photographyKnowledge.json");

function ensureDir(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function sheetToJson(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json(sheet, { defval: "" });
}

function main() {
  if (!fs.existsSync(excelPath)) {
    console.error("找不到 Excel 文件：", excelPath);
    console.error("请把 Excel 放到：knowledge/photography.xlsx");
    process.exit(1);
  }

  const workbook = XLSX.readFile(excelPath);
  const sheetNames = workbook.SheetNames;

  const result = {
    updatedAt: new Date().toISOString(),
    sheets: {},
  };

  sheetNames.forEach((sheetName) => {
    result.sheets[sheetName] = sheetToJson(workbook, sheetName);
  });

  ensureDir(outputPath);

  fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), "utf-8");

  console.log("转换成功：", outputPath);
}

main();