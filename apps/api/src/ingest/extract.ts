import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// Extração por página (PDF) ou por slide (PPTX), guardando o número de cada um.
// Página sem texto (slide só com imagem) vem com `visual` para ser transcrita
// pelo modelo.

export type Visual =
  | { kind: "pdf"; data: string } // PDF de 1 página, base64
  | { kind: "images"; images: { mediaType: ImageMediaType; data: string }[] };

export type ImageMediaType = "image/png" | "image/jpeg" | "image/gif" | "image/webp";

export interface ExtractedPage {
  page: number;
  text: string;
  visual?: Visual;
}

export const PDF_MIME = "application/pdf";
export const PPTX_MIME = "application/vnd.openxmlformats-officedocument.presentationml.presentation";

/** Abaixo disso a página é tratada como imagem. */
export const MIN_TEXT_CHARS = 25;

export async function extractPages(buf: Uint8Array, mime: string): Promise<ExtractedPage[]> {
  if (mime === PDF_MIME) return extractPdf(buf);
  if (mime === PPTX_MIME) return extractPptx(buf);
  throw new Error("Formato não suportado. Envie PDF ou PPTX.");
}

// ---------------------------------------------------------------- PDF
export async function extractPdf(buf: Uint8Array): Promise<ExtractedPage[]> {
  // Cópia: o pdf.js transfere (e esvazia) o buffer recebido.
  const task = getDocument({
    data: new Uint8Array(buf),
    useSystemFonts: false,
    verbosity: 0,
  });
  const pdf = await task.promise;

  const out: ExtractedPage[] = [];
  const needVisual: number[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    let text = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      text += item.str + (item.hasEOL ? "\n" : " ");
    }
    text = normalize(text);
    out.push({ page: n, text });
    if (text.length < MIN_TEXT_CHARS) needVisual.push(n);
    page.cleanup();
  }
  await task.destroy();

  if (needVisual.length) {
    const src = await PDFDocument.load(buf, { ignoreEncryption: true });
    for (const n of needVisual) {
      const single = await PDFDocument.create();
      const [copied] = await single.copyPages(src, [n - 1]);
      single.addPage(copied!);
      const bytes = await single.save();
      out[n - 1]!.visual = { kind: "pdf", data: Buffer.from(bytes).toString("base64") };
    }
  }
  return out;
}

// ---------------------------------------------------------------- PPTX
const IMAGE_TYPES: Record<string, ImageMediaType> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
};
const MAX_IMAGE_BYTES = 4_500_000;

export async function extractPptx(buf: Uint8Array): Promise<ExtractedPage[]> {
  const zip = await JSZip.loadAsync(buf);
  const slideFiles = Object.keys(zip.files)
    .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
    .sort((a, b) => slideNum(a) - slideNum(b));
  if (!slideFiles.length) throw new Error("PPTX sem slides");

  const out: ExtractedPage[] = [];
  for (const [i, file] of slideFiles.entries()) {
    const xml = await zip.file(file)!.async("string");
    let text = pptxText(xml);

    const notes = await notesFor(zip, file);
    if (notes) text += `\n\nNotas do professor: ${notes}`;
    text = normalize(text);

    const page: ExtractedPage = { page: i + 1, text };
    if (text.length < MIN_TEXT_CHARS) {
      const images = await slideImages(zip, file);
      if (images.length) page.visual = { kind: "images", images };
    }
    out.push(page);
  }
  return out;
}

function slideNum(f: string): number {
  return Number(f.match(/slide(\d+)\.xml$/)?.[1] ?? 0);
}

export function pptxText(xml: string): string {
  return xml
    .split(/<\/a:p>/)
    .map((p) => [...p.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((m) => decodeXml(m[1]!)).join(""))
    .filter((l) => l.trim())
    .join("\n");
}

async function rels(zip: JSZip, slideFile: string): Promise<{ type: string; target: string }[]> {
  const relFile = slideFile.replace(/slides\/(slide\d+\.xml)$/, "slides/_rels/$1.rels");
  const xml = await zip.file(relFile)?.async("string");
  if (!xml) return [];
  return [...xml.matchAll(/<Relationship\b[^>]*>/g)].map((m) => ({
    type: m[0].match(/Type="([^"]+)"/)?.[1] ?? "",
    target: m[0].match(/Target="([^"]+)"/)?.[1] ?? "",
  }));
}

async function notesFor(zip: JSZip, slideFile: string): Promise<string> {
  const rel = (await rels(zip, slideFile)).find((r) => r.type.endsWith("/notesSlide"));
  if (!rel) return "";
  const xml = await zip.file(resolvePath("ppt/slides", rel.target))?.async("string");
  if (!xml) return "";
  // Remove o número do slide que o PowerPoint coloca nas notas.
  return pptxText(xml).replace(/^\d+$/m, "").trim();
}

async function slideImages(zip: JSZip, slideFile: string) {
  const images: { mediaType: ImageMediaType; data: string }[] = [];
  for (const r of await rels(zip, slideFile)) {
    if (!r.type.endsWith("/image")) continue;
    const path = resolvePath("ppt/slides", r.target);
    const mediaType = IMAGE_TYPES[path.split(".").pop()!.toLowerCase()];
    const f = zip.file(path);
    if (!mediaType || !f) continue;
    const bytes = await f.async("uint8array");
    if (bytes.length > MAX_IMAGE_BYTES) continue;
    images.push({ mediaType, data: Buffer.from(bytes).toString("base64") });
    if (images.length >= 4) break;
  }
  return images;
}

function resolvePath(base: string, target: string): string {
  const parts = base.split("/");
  for (const seg of target.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg !== ".") parts.push(seg);
  }
  return parts.join("/");
}

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, "&");
}

function normalize(s: string): string {
  return s
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
