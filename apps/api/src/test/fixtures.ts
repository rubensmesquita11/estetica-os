import JSZip from "jszip";
import { PDFDocument, StandardFonts } from "pdf-lib";

/** PDF com páginas de texto; string vazia = página "só imagem". */
export async function makePdf(pages: string[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const text of pages) {
    const p = doc.addPage([600, 400]);
    text.split("\n").forEach((line, i) => p.drawText(line, { x: 40, y: 350 - i * 20, size: 14, font }));
    if (!text) p.drawRectangle({ x: 50, y: 50, width: 200, height: 100 });
  }
  return doc.save();
}

const PNG_1PX = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

/** PPTX mínimo; string vazia = slide só com imagem. */
export async function makePptx(slides: string[], notes: Record<number, string> = {}): Promise<Uint8Array> {
  const zip = new JSZip();
  slides.forEach((text, i) => {
    const n = i + 1;
    const paras = text
      .split("\n")
      .map((l) => `<a:p><a:r><a:t>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</a:t></a:r></a:p>`)
      .join("");
    zip.file(`ppt/slides/slide${n}.xml`, `<p:sld><p:cSld><p:spTree><p:sp><p:txBody>${paras}</p:txBody></p:sp></p:spTree></p:cSld></p:sld>`);
    const rels: string[] = [];
    if (!text) {
      rels.push(`<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${n}.png"/>`);
      zip.file(`ppt/media/image${n}.png`, PNG_1PX, { base64: true });
    }
    if (notes[n]) {
      rels.push(`<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="../notesSlides/notesSlide${n}.xml"/>`);
      zip.file(`ppt/notesSlides/notesSlide${n}.xml`, `<p:notes><a:p><a:r><a:t>${notes[n]}</a:t></a:r></a:p><a:p><a:r><a:t>${n}</a:t></a:r></a:p></p:notes>`);
    }
    zip.file(`ppt/slides/_rels/slide${n}.xml.rels`, `<Relationships>${rels.join("")}</Relationships>`);
  });
  return zip.generateAsync({ type: "uint8array" });
}
