import fs from "node:fs/promises";

// 按扩展名分发到对应解析器
// v1 支持：txt / md（fs 直读）· docx（mammoth）· pdf 文本型（pdf-parse）
// 扫描版 PDF（本质是图片）需要视觉模型，留作后续加餐
export async function extractText(filePath, fileName) {
  const ext = (fileName || filePath).toLowerCase().match(/\.(txt|md|docx|pdf)$/)?.[1];

  if (ext === "txt" || ext === "md") {
    return fs.readFile(filePath, "utf8");
  }

  if (ext === "docx") {
    const mammoth = (await import("mammoth")).default;
    const { value } = await mammoth.extractRawText({ path: filePath });
    return value;
  }

  if (ext === "pdf") {
    // pdf-parse v2 是类 API：主入口可直接 import（v2 修掉了 v1 的测试文件坑），
    // 但 exports 封锁了子路径，所以 v1 的深路径 hack 反而会报 ERR_PACKAGE_PATH_NOT_EXPORTED
    const { PDFParse } = await import("pdf-parse");
    const buf = await fs.readFile(filePath);
    const parser = new PDFParse({ data: new Uint8Array(buf) });
    const result = await parser.getText();
    await parser.destroy();
    return result.text;
  }

  throw new Error(`暂不支持该格式：${ext ?? "未知"}（v1 支持 txt / md / docx / pdf）`);
}
