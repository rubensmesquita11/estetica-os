import { describe, expect, it } from "vitest";
import { extractPages, PDF_MIME, PPTX_MIME, pptxText } from "./extract.js";
import { makePdf, makePptx } from "../test/fixtures.js";

describe("extractPdf", () => {
  it("extrai texto por página e marca página sem texto como visual", async () => {
    const pdf = await makePdf([
      "Insuficiencia cardiaca: definicao\nSindrome clinica de baixo debito",
      "",
      "Tratamento: betabloqueador e espironolactona",
    ]);
    const pages = await extractPages(pdf, PDF_MIME);
    expect(pages.map((p) => p.page)).toEqual([1, 2, 3]);
    expect(pages[0]!.text).toContain("Sindrome clinica");
    expect(pages[0]!.visual).toBeUndefined();
    expect(pages[1]!.visual?.kind).toBe("pdf");
    expect(pages[2]!.text).toContain("espironolactona");
  });

  it("aguenta 40 páginas rápido", async () => {
    const pdf = await makePdf(Array.from({ length: 40 }, (_, i) => `Slide ${i + 1}: conteudo de fisiologia renal numero ${i}`));
    const t = Date.now();
    const pages = await extractPages(pdf, PDF_MIME);
    expect(pages).toHaveLength(40);
    expect(Date.now() - t).toBeLessThan(5000);
  });
});

describe("extractPptx", () => {
  it("extrai por slide, com notas, e imagens de slide sem texto", async () => {
    const pptx = await makePptx(["Asma: inflamacao cronica das vias aereas & broncoespasmo", "", "DPOC"], { 3: "Cai muito na prova" });
    const pages = await extractPages(pptx, PPTX_MIME);
    expect(pages).toHaveLength(3);
    expect(pages[0]!.text).toContain("& broncoespasmo");
    expect(pages[1]!.visual).toEqual({ kind: "images", images: [expect.objectContaining({ mediaType: "image/png" })] });
    expect(pages[2]!.text).toContain("Notas do professor: Cai muito na prova");
  });

  it("ordena slide10 depois de slide9", () => {
    expect(pptxText("<a:p><a:r><a:t>A</a:t></a:r><a:r><a:t>B</a:t></a:r></a:p><a:p><a:r><a:t>C</a:t></a:r></a:p>")).toBe("AB\nC");
  });

  it("recusa formato desconhecido", async () => {
    await expect(extractPages(new Uint8Array([1, 2]), "text/plain")).rejects.toThrow("Formato");
  });
});
