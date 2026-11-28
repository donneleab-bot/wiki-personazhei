// Генерация PDF через soffice (LibreOffice): DOCX → PDF на сервере.
import { writeFile, readFile, unlink, mkdir } from "fs/promises";
import { existsSync } from "fs";
import { execFile } from "child_process";
import { promisify } from "util";
import { join } from "path";
import { tmpdir } from "os";
import { randomBytes } from "crypto";

const execFileAsync = promisify(execFile);

export async function docxBufferToPdf(docxBuffer: Buffer): Promise<Buffer> {
  const tmpDir = join(tmpdir(), "wiki-pdf");
  if (!existsSync(tmpDir)) await mkdir(tmpDir, { recursive: true });
  const id = randomBytes(8).toString("hex");
  const docxPath = join(tmpDir, `char-${id}.docx`);
  const pdfPath = join(tmpDir, `char-${id}.pdf`);
  try {
    await writeFile(docxPath, docxBuffer);
    await execFileAsync("soffice", ["--headless", "--convert-to", "pdf", "--outdir", tmpDir, docxPath], { timeout: 30000 });
    if (!existsSync(pdfPath)) throw new Error("PDF не был создан");
    return await readFile(pdfPath);
  } finally {
    await unlink(docxPath).catch(() => {});
    await unlink(pdfPath).catch(() => {});
  }
}
