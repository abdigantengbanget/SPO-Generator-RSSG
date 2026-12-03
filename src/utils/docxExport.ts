import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  AlignmentType,
  BorderStyle,
  HeadingLevel,
  ImageRun,
  ShadingType,
  VerticalAlignTable,
  TableLayoutType,
  HeightRule,
  LineRuleType,
  Header,
  PageNumber,
} from "docx";
import { SpoDocument, FlowNode } from "../types/spo";
import { buildFlowchartSvgMarkup } from "./flowchartHelper";
import { formatSpoVersionLabel } from "./spoFormatHelper";
import { getInstitutionBranding } from "./institutionBranding";

const DOC_FONT = "Calibri";

const COLOR_SLATE_900 = "0F172A";
const COLOR_SLATE_800 = "1E293B";
const COLOR_SLATE_700 = "334155";
const COLOR_SLATE_500 = "64748B";
const COLOR_SLATE_400 = "94A3B8";
const COLOR_WHITE = "FFFFFF";
const BG_SLATE_50 = "F8FAFC";
const BG_GRID4_HEADER = "4472C4";
const BG_GRID4_STRIPE = "D9E1F2";

// A4 Portrait (210mm x 297mm) = 11906 x 16838 twips, 15mm (850 twips) margins => 10206 twips content width
const PAGE_WIDTH_TWIPS = 11906;
const PAGE_HEIGHT_TWIPS = 16838;
const PAGE_MARGIN_TWIPS = 850;

const BORDER_THIN_BLACK = {
  top: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  left: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  right: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
};

const BORDER_GRID4_HEADER = {
  top: { style: BorderStyle.SINGLE, size: 6, color: "4472C4" },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: "8EA9DB" },
  left: { style: BorderStyle.SINGLE, size: 6, color: "4472C4" },
  right: { style: BorderStyle.SINGLE, size: 6, color: "4472C4" },
};

const BORDER_GRID4_BODY = {
  top: { style: BorderStyle.SINGLE, size: 6, color: "8EA9DB" },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: "8EA9DB" },
  left: { style: BorderStyle.SINGLE, size: 6, color: "8EA9DB" },
  right: { style: BorderStyle.SINGLE, size: 6, color: "8EA9DB" },
};

const CELL_MARGIN_STANDARD = { top: 100, bottom: 100, left: 120, right: 120 };
const CELL_MARGIN_COMPACT = { top: 80, bottom: 80, left: 100, right: 100 };
const CELL_MARGIN_WIDE = { top: 120, bottom: 120, left: 140, right: 140 };

function makeRun(
  text: string,
  opts: {
    size?: number;
    bold?: boolean;
    italics?: boolean;
    color?: string;
    underline?: boolean;
    characterSpacing?: number;
  } = {},
): TextRun {
  return new TextRun({
    text,
    font: {
      ascii: DOC_FONT,
      hAnsi: DOC_FONT,
      cs: DOC_FONT,
      eastAsia: DOC_FONT,
    },
    size: opts.size ?? 22, // 11pt Calibri
    bold: opts.bold,
    italics: opts.italics,
    color: opts.color ?? COLOR_SLATE_800,
    underline: opts.underline ? {} : undefined,
    characterSpacing: opts.characterSpacing,
  });
}

function makeDynamicPageNumberParagraph(): Paragraph {
  const font = {
    ascii: DOC_FONT,
    hAnsi: DOC_FONT,
    cs: DOC_FONT,
    eastAsia: DOC_FONT,
  };
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 0, line: 240 },
    children: [
      new TextRun({
        children: [PageNumber.CURRENT],
        font,
        size: 24,
        color: COLOR_SLATE_900,
      }),
      new TextRun({ text: " dari ", font, size: 24, color: COLOR_SLATE_900 }),
      new TextRun({
        children: [PageNumber.TOTAL_PAGES],
        font,
        size: 24,
        color: COLOR_SLATE_900,
      }),
    ],
  });
}

function makeSectionHeading(text: string, spacingBefore = 240): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    keepNext: true,
    spacing: {
      before: spacingBefore,
      after: 110,
      line: 280,
      lineRule: LineRuleType.AUTO,
    },
    children: [
      makeRun(text.toUpperCase(), {
        size: 24, // 12pt (matches text-base)
        bold: true,
        color: COLOR_SLATE_900,
      }),
    ],
  });
}

function makeSubHeading(
  text: string,
  spacingBefore = 140,
  uppercase = false,
): Paragraph {
  return new Paragraph({
    keepNext: true,
    spacing: {
      before: spacingBefore,
      after: 90,
      line: 280,
      lineRule: LineRuleType.AUTO,
    },
    children: [
      makeRun(uppercase ? text.toUpperCase() : text, {
        size: 24, // 12pt Calibri
        bold: true,
        color: uppercase ? COLOR_SLATE_900 : COLOR_SLATE_800,
      }),
    ],
  });
}

async function svgToPngBytes(
  svgString: string,
  width: number,
  height: number,
): Promise<ArrayBuffer | null> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return null;
  }

  return new Promise((resolve) => {
    try {
      const svgBlob = new Blob([svgString], {
        type: "image/svg+xml;charset=utf-8",
      });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();

      img.onload = () => {
        try {
          const scale = 2.5; // High-DPI crisp diagram output in Word
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve(null);
            return;
          }
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            async (pngBlob) => {
              URL.revokeObjectURL(url);
              if (!pngBlob) {
                resolve(null);
                return;
              }
              const buf = await pngBlob.arrayBuffer();
              resolve(buf);
            },
            "image/png",
            1.0,
          );
        } catch {
          URL.revokeObjectURL(url);
          resolve(null);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };

      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

async function svgToSlicedPngBuffers(
  svgString: string,
  width: number,
  height: number,
  nodes: FlowNode[],
  maxDocxWidth = 660,
  maxDocxHeightPerPage = 820,
): Promise<{ bytes: ArrayBuffer; targetW: number; targetH: number }[]> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return [];
  }

  return new Promise((resolve) => {
    try {
      const svgBlob = new Blob([svgString], {
        type: "image/svg+xml;charset=utf-8",
      });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();

      img.onload = async () => {
        try {
          const dpiScale = 2.5;
          const fullCanvas = document.createElement("canvas");
          fullCanvas.width = Math.round(width * dpiScale);
          fullCanvas.height = Math.round(height * dpiScale);
          const fullCtx = fullCanvas.getContext("2d");
          if (!fullCtx) {
            URL.revokeObjectURL(url);
            resolve([]);
            return;
          }
          fullCtx.fillStyle = "#ffffff";
          fullCtx.fillRect(0, 0, fullCanvas.width, fullCanvas.height);
          fullCtx.scale(dpiScale, dpiScale);
          fullCtx.drawImage(img, 0, 0, width, height);

          const widthScale = Math.min(1, maxDocxWidth / width);
          const targetW = Math.round(width * widthScale);
          const maxSliceSvgH = Math.floor(maxDocxHeightPerPage / widthScale);

          // Fits comfortably on a single A4 page at full width
          if (height <= maxSliceSvgH) {
            fullCanvas.toBlob(
              async (pngBlob) => {
                URL.revokeObjectURL(url);
                if (!pngBlob) {
                  resolve([]);
                  return;
                }
                resolve([
                  {
                    bytes: await pngBlob.arrayBuffer(),
                    targetW,
                    targetH: Math.round(height * widthScale),
                  },
                ]);
              },
              "image/png",
              1.0,
            );
            return;
          }

          // Compute safe vertical cut points strictly between node rows so no symbol is clipped
          const sortedIntervals = [...nodes]
            .map((n) => ({
              top: Math.max(44, n.y || 0),
              bottom: (n.y || 0) + (n.height || 74),
            }))
            .sort((a, b) => a.top - b.top);

          const safeGaps: number[] = [];
          for (let i = 0; i < sortedIntervals.length - 1; i++) {
            const currEnd = sortedIntervals[i].bottom;
            const nextStart = sortedIntervals[i + 1].top;
            if (nextStart - currEnd >= 12) {
              safeGaps.push(Math.round((currEnd + nextStart) / 2));
            }
          }

          const headerH = 44; // Repeat swimlane actor header bar on continuation slices
          const slices: {
            startY: number;
            endY: number;
            includeHeader: boolean;
          }[] = [];
          let cursorY = 0;

          while (cursorY < height) {
            const isFirst = slices.length === 0;
            const budget = isFirst
              ? maxSliceSvgH
              : Math.max(260, maxSliceSvgH - headerH);
            const maxAllowedEnd = cursorY + budget;

            if (maxAllowedEnd >= height - 20) {
              slices.push({
                startY: cursorY,
                endY: height,
                includeHeader: !isFirst,
              });
              break;
            }

            const candidateCut = safeGaps
              .filter((g) => g > cursorY + 120 && g <= maxAllowedEnd)
              .pop();

            const nextCut = candidateCut ?? maxAllowedEnd;
            slices.push({
              startY: cursorY,
              endY: nextCut,
              includeHeader: !isFirst,
            });
            cursorY = nextCut;
          }

          const results: {
            bytes: ArrayBuffer;
            targetW: number;
            targetH: number;
          }[] = [];
          for (const sl of slices) {
            const bodySvgH = sl.endY - sl.startY;
            const totalSliceSvgH = (sl.includeHeader ? headerH : 0) + bodySvgH;
            const sliceCanvas = document.createElement("canvas");
            sliceCanvas.width = Math.round(width * dpiScale);
            sliceCanvas.height = Math.round(totalSliceSvgH * dpiScale);
            const sCtx = sliceCanvas.getContext("2d");
            if (!sCtx) continue;
            sCtx.fillStyle = "#ffffff";
            sCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);

            let destY = 0;
            if (sl.includeHeader) {
              const headerPxH = Math.round(headerH * dpiScale);
              sCtx.drawImage(
                fullCanvas,
                0,
                0,
                sliceCanvas.width,
                headerPxH,
                0,
                0,
                sliceCanvas.width,
                headerPxH,
              );
              destY = headerPxH;
            }

            const srcY = Math.round(sl.startY * dpiScale);
            const srcH = Math.round(bodySvgH * dpiScale);
            sCtx.drawImage(
              fullCanvas,
              0,
              srcY,
              sliceCanvas.width,
              srcH,
              0,
              destY,
              sliceCanvas.width,
              srcH,
            );

            const blob = await new Promise<Blob | null>((resBlob) =>
              sliceCanvas.toBlob((b) => resBlob(b), "image/png", 1.0),
            );
            if (blob) {
              results.push({
                bytes: await blob.arrayBuffer(),
                targetW,
                targetH: Math.round(totalSliceSvgH * widthScale),
              });
            }
          }

          URL.revokeObjectURL(url);
          resolve(results);
        } catch {
          URL.revokeObjectURL(url);
          resolve([]);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve([]);
      };

      img.src = url;
    } catch {
      resolve([]);
    }
  });
}

export async function exportToDocx(spo: SpoDocument): Promise<void> {
  const branding = getInstitutionBranding(spo.metadata?.institusi);

  // Fetch active institution logo bytes once, then build fresh Paragraph/ImageRun nodes per table
  let logoImageBytes: ArrayBuffer | null = null;
  let logoImageType: "jpg" | "png" = "png";
  try {
    const res = await fetch(branding.logoPath);
    if (res.ok) {
      let imageBytes: ArrayBuffer | null = null;
      if (branding.logoPath.toLowerCase().endsWith(".svg")) {
        const svgMarkup = await res.text();
        imageBytes = await svgToPngBytes(svgMarkup, 240, 240);
      } else {
        imageBytes = await res.arrayBuffer();
      }

      if (imageBytes) {
        const header = new Uint8Array(imageBytes.slice(0, 2));
        logoImageType =
          header[0] === 0xff && header[1] === 0xd8 ? "jpg" : "png";
        logoImageBytes = imageBytes;
      }
    }
  } catch (err) {
    console.warn("Could not load logo for docx, using text fallback", err);
  }

  const buildLogoParagraphs = (dimension = 102): Paragraph[] => {
    if (logoImageBytes) {
      return [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 0 },
          children: [
            new ImageRun({
              type: logoImageType,
              data: logoImageBytes,
              transformation: {
                width: dimension,
                height: dimension,
              },
            }),
          ],
        }),
      ];
    }

    return [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          makeRun(spo.metadata.institusi || branding.fullName, {
            bold: true,
            size: 18,
            color: COLOR_SLATE_900,
          }),
        ],
      }),
    ];
  };

  const buildKopTopRows = (logoDimension = 102): TableRow[] => [
    // Row 1: Logo (Col 1, rowSpan 2) & Judul SPO (Col 2-4, columnSpan 3)
    new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: 2246, type: WidthType.DXA },
          rowSpan: 2,
          verticalAlign: VerticalAlignTable.CENTER,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_THIN_BLACK,
          children: buildLogoParagraphs(logoDimension),
        }),
        new TableCell({
          width: { size: 7960, type: WidthType.DXA },
          columnSpan: 3,
          verticalAlign: VerticalAlignTable.CENTER,
          margins: { top: 160, bottom: 160, left: 180, right: 180 },
          borders: BORDER_THIN_BLACK,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: {
                before: 0,
                after: 0,
                line: 280,
                lineRule: LineRuleType.AUTO,
              },
              children: [
                makeRun(
                  (
                    spo.judulSpo || "STANDAR PROSEDUR OPERASIONAL"
                  ).toUpperCase(),
                  {
                    bold: true,
                    size: 28, // 14pt Calibri
                    color: COLOR_SLATE_900,
                    characterSpacing: 10,
                  },
                ),
              ],
            }),
          ],
        }),
      ],
    }),
    // Row 2: No Dokumen | No Revisi | Halaman
    new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: 2653, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          margins: CELL_MARGIN_COMPACT,
          borders: BORDER_THIN_BLACK,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 30, line: 240 },
              children: [
                makeRun("No. Dokumen", {
                  bold: true,
                  size: 24,
                  color: COLOR_SLATE_700,
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0, line: 240 },
              children: [
                makeRun(spo.metadata.noDokumen || "-", {
                  size: 24,
                  color: COLOR_SLATE_900,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 2653, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          margins: CELL_MARGIN_COMPACT,
          borders: BORDER_THIN_BLACK,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 30, line: 240 },
              children: [
                makeRun("No. Revisi", {
                  bold: true,
                  size: 24,
                  color: COLOR_SLATE_700,
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0, line: 240 },
              children: [
                makeRun(spo.metadata.noRevisi || "0", {
                  size: 24,
                  color: COLOR_SLATE_900,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 2654, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          margins: CELL_MARGIN_COMPACT,
          borders: BORDER_THIN_BLACK,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 30, line: 240 },
              children: [
                makeRun("Halaman", {
                  bold: true,
                  size: 24,
                  color: COLOR_SLATE_700,
                }),
              ],
            }),
            makeDynamicPageNumberParagraph(),
          ],
        }),
      ],
    }),
  ];

  // =========================================================================
  // KOP / HEADER TABLE HALAMAN 1 (22% | 26% | 26% | 26% = [2246, 2653, 2653, 2654])
  // =========================================================================
  const headerTable = new Table({
    width: { size: 10206, type: WidthType.DXA },
    columnWidths: [2246, 2653, 2653, 2654],
    layout: TableLayoutType.FIXED,
    borders: BORDER_THIN_BLACK,
    rows: [
      ...buildKopTopRows(102),
      // Row 3: SPO | Tanggal terbit | Ditetapkan Kepala RS
      new TableRow({
        cantSplit: true,
        height: { value: 1450, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: 2246, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.CENTER,
            margins: CELL_MARGIN_STANDARD,
            borders: BORDER_THIN_BLACK,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 0 },
                children: [
                  makeRun("SPO", {
                    bold: true,
                    size: 30, // 15pt (matches text-xl)
                    color: COLOR_SLATE_900,
                    characterSpacing: 50,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 2653, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.CENTER,
            margins: CELL_MARGIN_STANDARD,
            borders: BORDER_THIN_BLACK,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 30, line: 240 },
                children: [
                  makeRun("Tanggal terbit", {
                    bold: true,
                    size: 24,
                    color: COLOR_SLATE_700,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 240 },
                children: [
                  makeRun(spo.metadata.tanggalTerbit || "-", {
                    size: 24,
                    color: COLOR_SLATE_900,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 5307, type: WidthType.DXA },
            columnSpan: 2,
            verticalAlign: VerticalAlignTable.BOTTOM,
            margins: { top: 120, bottom: 120, left: 120, right: 120 },
            borders: BORDER_THIN_BLACK,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 20, line: 240 },
                children: [
                  makeRun("Ditetapkan,", {
                    bold: true,
                    size: 24,
                    color: COLOR_SLATE_700,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 720, line: 240 },
                children: [
                  makeRun(
                    spo.metadata.kepalaRumahSakitJabatan?.trim() ||
                      "Kepala Rumah Sakit",
                    { size: 24, color: COLOR_SLATE_800 },
                  ),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 240 },
                children: [
                  spo.metadata.kepalaRumahSakit?.trim()
                    ? makeRun(spo.metadata.kepalaRumahSakit.trim(), {
                        bold: true,
                        underline: true,
                        size: 24,
                        color: COLOR_SLATE_900,
                      })
                    : makeRun("________________________", {
                        size: 24,
                        color: COLOR_SLATE_700,
                      }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // =========================================================================
  // BODY SECTIONS A, B, C
  // =========================================================================
  const bodyParagraphs: Paragraph[] = [
    new Paragraph({ text: "", spacing: { before: 120, after: 80 } }),

    // A. PENGERTIAN
    makeSectionHeading("A. PENGERTIAN", 120),
    makeSubHeading("A.1 Definisi", 80),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 100 },
      children: [
        makeRun(
          "Untuk menyamakan persepsi operasional di seluruh unit, batasan istilah dalam prosedur ini ditetapkan sebagai berikut:",
          { size: 22, color: COLOR_SLATE_700 },
        ),
      ],
    }),
  ];

  // A.1 Definisi items
  if (spo.pengertian.definisi.length > 0) {
    spo.pengertian.definisi.forEach((def, index) => {
      bodyParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { left: 320, hanging: 240 },
          spacing: { after: 90 },
          children: [
            makeRun(`${index + 1}. `, {
              bold: true,
              size: 22,
              color: COLOR_SLATE_900,
            }),
            makeRun(`${def.istilah}: `, {
              bold: true,
              size: 22,
              color: COLOR_SLATE_900,
            }),
            makeRun(def.penjelasan, { size: 22, color: COLOR_SLATE_800 }),
          ],
        }),
      );
    });
  } else {
    bodyParagraphs.push(
      new Paragraph({
        spacing: { after: 90 },
        children: [
          makeRun("Belum ada definisi istilah yang ditambahkan.", {
            italics: true,
            size: 22,
            color: COLOR_SLATE_500,
          }),
        ],
      }),
    );
  }

  // A.2 Ruang Lingkup
  bodyParagraphs.push(
    makeSubHeading("A.2 Ruang Lingkup", 140),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 90 },
      children: [
        makeRun(
          spo.pengertian.ruangLingkup.pengantar ||
            "Prosedur ini berlaku di lingkungan Rumah Sakit dan mengikat seluruh unit pelayanan terkait:",
          { size: 22, color: COLOR_SLATE_700 },
        ),
      ],
    }),
  );

  spo.pengertian.ruangLingkup.unitList.forEach((unit, idx) => {
    bodyParagraphs.push(
      new Paragraph({
        indent: { left: 420, hanging: 240 },
        spacing: { after: 60 },
        children: [
          makeRun(`${idx + 1}. `, {
            bold: true,
            size: 22,
            color: COLOR_SLATE_900,
          }),
          makeRun(unit, { size: 22, color: COLOR_SLATE_800 }),
        ],
      }),
    );
  });

  // B. TUJUAN
  bodyParagraphs.push(
    makeSectionHeading("B. TUJUAN", 220),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 100 },
      children: [
        makeRun(
          "Prosedur ini bertujuan untuk menetapkan standar operasional dalam mengelola dan memitigasi risiko operasional dengan sasaran:",
          { size: 22, color: COLOR_SLATE_700 },
        ),
      ],
    }),
  );

  if (spo.tujuan.length > 0) {
    spo.tujuan.forEach((tuj) => {
      bodyParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { left: 420, hanging: 240 },
          spacing: { after: 90 },
          children: [
            makeRun("● ", { size: 18, color: COLOR_SLATE_900 }),
            makeRun(`${tuj.judulTujuan}: `, {
              bold: true,
              size: 22,
              color: COLOR_SLATE_900,
            }),
            makeRun(tuj.deskripsi, { size: 22, color: COLOR_SLATE_800 }),
          ],
        }),
      );
    });
  } else {
    bodyParagraphs.push(
      new Paragraph({
        spacing: { after: 90 },
        children: [
          makeRun("Belum ada sasaran tujuan yang ditambahkan.", {
            italics: true,
            size: 22,
            color: COLOR_SLATE_500,
          }),
        ],
      }),
    );
  }

  // C. KEBIJAKAN
  bodyParagraphs.push(
    makeSectionHeading("C. KEBIJAKAN", 220),
    makeSubHeading("C.1 Ketentuan Kebijakan", 80),
  );

  spo.kebijakan.ketentuan.forEach((k, idx) => {
    bodyParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { left: 320, hanging: 240 },
        spacing: { after: 90 },
        children: [
          makeRun(`${idx + 1}. `, {
            bold: true,
            size: 22,
            color: COLOR_SLATE_900,
          }),
          makeRun(k, { size: 22, color: COLOR_SLATE_800 }),
        ],
      }),
    );
  });

  bodyParagraphs.push(
    makeSubHeading(
      "C.2 Analisis Risiko & Mitigasi (Risk Register Operasional)",
      180,
    ),
  );

  // =========================================================================
  // C.2 RISK REGISTER TABLE (8% | 22% | 20% | 25% | 25% = [816, 2245, 2041, 2552, 2552])
  // Gaya Word: Grid Table 4 - Accent 1
  // =========================================================================
  const grid4HeaderShading = {
    type: ShadingType.CLEAR,
    fill: BG_GRID4_HEADER,
    color: "auto",
  };
  const grid4StripeShading = {
    type: ShadingType.CLEAR,
    fill: BG_GRID4_STRIPE,
    color: "auto",
  };
  const grid4WhiteShading = {
    type: ShadingType.CLEAR,
    fill: COLOR_WHITE,
    color: "auto",
  };

  const riskTableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: 816, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("KODE", { bold: true, size: 22, color: COLOR_WHITE }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 2245, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("PROSES / AKTIVITAS", {
                  bold: true,
                  size: 22,
                  color: COLOR_WHITE,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 2041, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("NAMA RISIKO", {
                  bold: true,
                  size: 22,
                  color: COLOR_WHITE,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 2552, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("DESKRIPSI RISIKO", {
                  bold: true,
                  size: 22,
                  color: COLOR_WHITE,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 2552, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("PENGENDALIAN RISIKO / MITIGASI", {
                  bold: true,
                  size: 22,
                  color: COLOR_WHITE,
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ];

  if (spo.kebijakan.riskRegister.length > 0) {
    spo.kebijakan.riskRegister.forEach((r, idx) => {
      const rowShading = idx % 2 === 0 ? grid4StripeShading : grid4WhiteShading;
      riskTableRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 816, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0 },
                  children: [
                    makeRun(r.kode, {
                      bold: true,
                      size: 22,
                      color: COLOR_SLATE_900,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 2245, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: [
                new Paragraph({
                  spacing: { after: 0 },
                  children: [
                    makeRun(r.proses, {
                      bold: true,
                      size: 22,
                      color: COLOR_SLATE_800,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 2041, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: [
                new Paragraph({
                  spacing: { after: 0 },
                  children: [
                    makeRun(r.namaRisiko, {
                      bold: true,
                      size: 22,
                      color: COLOR_SLATE_900,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 2552, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: [
                new Paragraph({
                  alignment: AlignmentType.JUSTIFIED,
                  spacing: { after: 0 },
                  children: [
                    makeRun(r.deskripsiRisiko, {
                      size: 22,
                      color: COLOR_SLATE_800,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 2552, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: r.mitigasi.map(
                (m, mIdx) =>
                  new Paragraph({
                    alignment: AlignmentType.JUSTIFIED,
                    indent: { left: 260, hanging: 200 },
                    spacing: { after: mIdx === r.mitigasi.length - 1 ? 0 : 50 },
                    children: [
                      makeRun(`${mIdx + 1}. `, {
                        size: 22,
                        color: COLOR_SLATE_800,
                      }),
                      makeRun(m, { size: 22, color: COLOR_SLATE_800 }),
                    ],
                  }),
              ),
            }),
          ],
        }),
      );
    });
  } else {
    riskTableRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            columnSpan: 5,
            shading: grid4StripeShading,
            margins: CELL_MARGIN_STANDARD,
            borders: BORDER_GRID4_BODY,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: [
                  makeRun("Belum ada data identifikasi risiko operasional.", {
                    italics: true,
                    size: 22,
                    color: COLOR_SLATE_500,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    );
  }

  const riskTable = new Table({
    width: { size: 10206, type: WidthType.DXA },
    columnWidths: [816, 2245, 2041, 2552, 2552],
    layout: TableLayoutType.FIXED,
    borders: BORDER_GRID4_BODY,
    rows: riskTableRows,
  });

  // =========================================================================
  // D.1 PROSEDUR PELAKSANAAN TABLE (10% | 52% | 14% | 24% = [1021, 5307, 1429, 2449])
  // Gaya Word: Grid Table 4 - Accent 1
  // =========================================================================
  const prosedurTableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: 1021, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("NO. PROSES", {
                  bold: true,
                  size: 22,
                  color: COLOR_WHITE,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 5307, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("TAHAPAN & DESKRIPSI KEGIATAN", {
                  bold: true,
                  size: 22,
                  color: COLOR_WHITE,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 1429, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("LEAD TIME", {
                  bold: true,
                  size: 22,
                  color: COLOR_WHITE,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 2449, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("PELAKSANA / FUNGSI", {
                  bold: true,
                  size: 22,
                  color: COLOR_WHITE,
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ];

  if (spo.prosedur.length > 0) {
    spo.prosedur.forEach((p, idx) => {
      const rowShading = idx % 2 === 0 ? grid4StripeShading : grid4WhiteShading;
      const stepParagraphs = [
        new Paragraph({
          spacing: { after: 70 },
          children: [
            makeRun((p.judulTahapan || "-").toUpperCase(), {
              bold: true,
              size: 22,
              color: COLOR_SLATE_900,
              characterSpacing: 8,
            }),
          ],
        }),
        ...p.langkah.map(
          (l, lIdx) =>
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              indent: { left: 260, hanging: 200 },
              spacing: { after: lIdx === p.langkah.length - 1 ? 0 : 50 },
              children: [
                makeRun(`${lIdx + 1}. `, { size: 22, color: COLOR_SLATE_800 }),
                makeRun(l, { size: 22, color: COLOR_SLATE_800 }),
              ],
            }),
        ),
      ];

      prosedurTableRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 1021, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0 },
                  children: [
                    makeRun(p.noProses, {
                      bold: true,
                      size: 22,
                      color: COLOR_SLATE_900,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 5307, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: stepParagraphs,
            }),
            new TableCell({
              width: { size: 1429, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 0 },
                  children: [
                    makeRun(p.leadTime, { size: 22, color: COLOR_SLATE_800 }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 2449, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: [
                new Paragraph({
                  spacing: { after: 0 },
                  children: [
                    makeRun(p.pelaksana, { size: 22, color: COLOR_SLATE_800 }),
                  ],
                }),
              ],
            }),
          ],
        }),
      );
    });
  } else {
    prosedurTableRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            columnSpan: 4,
            shading: grid4StripeShading,
            margins: CELL_MARGIN_STANDARD,
            borders: BORDER_GRID4_BODY,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: [
                  makeRun("Belum ada tahapan prosedur yang ditambahkan.", {
                    italics: true,
                    size: 22,
                    color: COLOR_SLATE_500,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    );
  }

  const prosedurTable = new Table({
    width: { size: 10206, type: WidthType.DXA },
    columnWidths: [1021, 5307, 1429, 2449],
    layout: TableLayoutType.FIXED,
    borders: BORDER_GRID4_BODY,
    rows: prosedurTableRows,
  });

  // =========================================================================
  // D.2 DIAGRAM ALUR PELAYANAN (FLOWCHART) IMAGE (matches SpoFlowchartDocumentEmbed)
  // =========================================================================
  const flowchartParagraphs: Paragraph[] = [
    makeSubHeading("D.2 DIAGRAM ALUR PELAYANAN (FLOWCHART):", 220, true),
  ];

  const {
    svg,
    width: svgW,
    height: svgH,
    model: flowchartModel,
  } = buildFlowchartSvgMarkup(spo);
  if (flowchartModel.nodes.length === 0) {
    flowchartParagraphs.push(
      new Paragraph({
        spacing: { before: 40, after: 140 },
        children: [
          makeRun(
            "[Diagram alur belum tersedia. Silakan lengkapi atau generate SPO terlebih dahulu.]",
            {
              italics: true,
              size: 22,
              color: COLOR_SLATE_500,
            },
          ),
        ],
      }),
    );
  } else {
    const slicedImages = await svgToSlicedPngBuffers(
      svg,
      svgW,
      svgH,
      flowchartModel.nodes,
      660,
      820,
    );
    if (slicedImages.length > 0) {
      slicedImages.forEach((imgSlice, sIdx) => {
        flowchartParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: {
              before: sIdx === 0 ? 40 : 80,
              after: sIdx === slicedImages.length - 1 ? 140 : 80,
            },
            children: [
              new ImageRun({
                type: "png",
                data: imgSlice.bytes,
                transformation: {
                  width: imgSlice.targetW,
                  height: imgSlice.targetH,
                },
              }),
            ],
          }),
        );
      });
    } else {
      flowchartModel.nodes.forEach((node, idx) => {
        flowchartParagraphs.push(
          new Paragraph({
            spacing: { after: 50 },
            children: [
              makeRun(`${idx + 1}. ${node.label}`, {
                size: 22,
                color: COLOR_SLATE_800,
              }),
            ],
          }),
        );
      });
    }
  }

  // =========================================================================
  // E. TANGGUNG JAWAB UNIT TERKAIT
  // =========================================================================
  const unitParagraphs: Paragraph[] = [
    makeSectionHeading("E. TANGGUNG JAWAB UNIT TERKAIT", 220),
  ];

  spo.tanggungJawabUnit.forEach((u, idx) => {
    unitParagraphs.push(
      new Paragraph({
        keepNext: true,
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: idx === 0 ? 40 : 120, after: 60 },
        children: [
          makeRun(`${idx + 1}. ${u.unit}:`, {
            bold: true,
            size: 22,
            color: COLOR_SLATE_900,
          }),
        ],
      }),
    );
    u.tugas.forEach((t) => {
      unitParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { left: 480, hanging: 220 },
          spacing: { after: 50 },
          children: [
            makeRun("○ ", { size: 20, color: COLOR_SLATE_500 }),
            makeRun(t, { size: 22, color: COLOR_SLATE_800 }),
          ],
        }),
      );
    });
  });

  // =========================================================================
  // F. FORMULIR & DOKUMEN PENDUKUNG
  // =========================================================================
  const formParagraphs: Paragraph[] = [
    makeSectionHeading("F. FORMULIR & DOKUMEN PENDUKUNG", 220),
    makeSubHeading("F.1 Dokumen Terkait", 80),
  ];

  if (spo.formulirPendukung.dokumenTerkait.length > 0) {
    spo.formulirPendukung.dokumenTerkait.forEach((d, idx) => {
      formParagraphs.push(
        new Paragraph({
          indent: { left: 320, hanging: 240 },
          spacing: { after: 60 },
          children: [
            makeRun(`${idx + 1}. `, {
              bold: true,
              size: 22,
              color: COLOR_SLATE_900,
            }),
            makeRun(d, { size: 22, color: COLOR_SLATE_800 }),
          ],
        }),
      );
    });
  } else {
    formParagraphs.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          makeRun("Belum ada dokumen terkait yang ditambahkan.", {
            italics: true,
            size: 22,
            color: COLOR_SLATE_500,
          }),
        ],
      }),
    );
  }

  formParagraphs.push(makeSubHeading("F.2 Riwayat Perubahan Dokumen", 160));

  // F.2 Riwayat Perubahan Table (25% | 25% | 50% = [2552, 2552, 5102])
  const riwayatHeaderShading = {
    type: ShadingType.CLEAR,
    fill: BG_SLATE_50,
    color: "auto",
  };
  const riwayatRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: 2552, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: riwayatHeaderShading,
          margins: CELL_MARGIN_WIDE,
          borders: BORDER_THIN_BLACK,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("Tanggal", {
                  bold: true,
                  size: 22,
                  color: COLOR_SLATE_900,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 2552, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: riwayatHeaderShading,
          margins: CELL_MARGIN_WIDE,
          borders: BORDER_THIN_BLACK,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("Versi Dokumen", {
                  bold: true,
                  size: 22,
                  color: COLOR_SLATE_900,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 5102, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: riwayatHeaderShading,
          margins: CELL_MARGIN_WIDE,
          borders: BORDER_THIN_BLACK,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                makeRun("Deskripsi Revisi", {
                  bold: true,
                  size: 22,
                  color: COLOR_SLATE_900,
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    ...(spo.formulirPendukung.riwayatPerubahan.length > 0
      ? spo.formulirPendukung.riwayatPerubahan.map(
          (r) =>
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  width: { size: 2552, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  margins: CELL_MARGIN_WIDE,
                  borders: BORDER_THIN_BLACK,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { after: 0 },
                      children: [
                        makeRun(r.tanggal || "-", {
                          size: 22,
                          color: COLOR_SLATE_900,
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 2552, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  margins: CELL_MARGIN_WIDE,
                  borders: BORDER_THIN_BLACK,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { after: 0 },
                      children: [
                        makeRun(r.versi || "-", {
                          size: 22,
                          color: COLOR_SLATE_900,
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 5102, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  margins: CELL_MARGIN_WIDE,
                  borders: BORDER_THIN_BLACK,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.JUSTIFIED,
                      spacing: { after: 0 },
                      children: [
                        makeRun(r.deskripsi || "-", {
                          size: 22,
                          color: COLOR_SLATE_800,
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
        )
      : [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: 2552, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                margins: CELL_MARGIN_WIDE,
                borders: BORDER_THIN_BLACK,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 0 },
                    children: [
                      makeRun(spo.metadata.tanggalTerbit || "-", {
                        size: 22,
                        color: COLOR_SLATE_900,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 2552, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                margins: CELL_MARGIN_WIDE,
                borders: BORDER_THIN_BLACK,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 0 },
                    children: [
                      makeRun(formatSpoVersionLabel(spo.metadata.noRevisi), {
                        size: 22,
                        color: COLOR_SLATE_900,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 5102, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                margins: CELL_MARGIN_WIDE,
                borders: BORDER_THIN_BLACK,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.JUSTIFIED,
                    spacing: { after: 0 },
                    children: [
                      makeRun(
                        "Penyusunan perdana dokumen Standar Prosedur Operasional (SPO).",
                        { size: 22, color: COLOR_SLATE_800 },
                      ),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ]),
  ];

  const riwayatTable = new Table({
    width: { size: 10206, type: WidthType.DXA },
    columnWidths: [2552, 2552, 5102],
    layout: TableLayoutType.FIXED,
    borders: BORDER_THIN_BLACK,
    rows: riwayatRows,
  });

  // =========================================================================
  // LEMBAR PENGESAHAN DOKUMEN TABLE (33.3% | 33.3% | 33.4% = [3402, 3402, 3402])
  // =========================================================================
  const pengesahanTable = new Table({
    width: { size: 10206, type: WidthType.DXA },
    columnWidths: [3402, 3402, 3402],
    layout: TableLayoutType.FIXED,
    borders: BORDER_THIN_BLACK,
    rows: [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 3402, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.CENTER,
            shading: riwayatHeaderShading,
            margins: CELL_MARGIN_WIDE,
            borders: BORDER_THIN_BLACK,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: [
                  makeRun("DRAFTER", {
                    bold: true,
                    size: 24,
                    color: COLOR_SLATE_900,
                    characterSpacing: 15,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 3402, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.CENTER,
            shading: riwayatHeaderShading,
            margins: CELL_MARGIN_WIDE,
            borders: BORDER_THIN_BLACK,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: [
                  makeRun("CREATOR", {
                    bold: true,
                    size: 24,
                    color: COLOR_SLATE_900,
                    characterSpacing: 15,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 3402, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.CENTER,
            shading: riwayatHeaderShading,
            margins: CELL_MARGIN_WIDE,
            borders: BORDER_THIN_BLACK,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0 },
                children: [
                  makeRun("REVIEWER", {
                    bold: true,
                    size: 24,
                    color: COLOR_SLATE_900,
                    characterSpacing: 15,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        height: { value: 2200, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: 3402, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.BOTTOM,
            margins: { top: 180, bottom: 160, left: 140, right: 140 },
            borders: BORDER_THIN_BLACK,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 40, line: 240 },
                children: [
                  spo.metadata.drafter.nama?.trim()
                    ? makeRun(spo.metadata.drafter.nama.trim(), {
                        bold: true,
                        underline: true,
                        size: 24,
                        color: COLOR_SLATE_900,
                      })
                    : makeRun("________________________", {
                        size: 24,
                        color: COLOR_SLATE_700,
                      }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 240 },
                children: [
                  makeRun(`(${spo.metadata.drafter.jabatan || "Drafter"})`, {
                    size: 24,
                    color: COLOR_SLATE_700,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 3402, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.BOTTOM,
            margins: { top: 180, bottom: 160, left: 140, right: 140 },
            borders: BORDER_THIN_BLACK,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 40, line: 240 },
                children: [
                  spo.metadata.creator.nama?.trim()
                    ? makeRun(spo.metadata.creator.nama.trim(), {
                        bold: true,
                        underline: true,
                        size: 24,
                        color: COLOR_SLATE_900,
                      })
                    : makeRun("________________________", {
                        size: 24,
                        color: COLOR_SLATE_700,
                      }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 240 },
                children: [
                  makeRun(`(${spo.metadata.creator.jabatan || "Creator"})`, {
                    size: 24,
                    color: COLOR_SLATE_700,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 3402, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.BOTTOM,
            margins: { top: 180, bottom: 160, left: 140, right: 140 },
            borders: BORDER_THIN_BLACK,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 40, line: 240 },
                children: [
                  spo.metadata.reviewer.nama?.trim()
                    ? makeRun(spo.metadata.reviewer.nama.trim(), {
                        bold: true,
                        underline: true,
                        size: 24,
                        color: COLOR_SLATE_900,
                      })
                    : makeRun("________________________", {
                        size: 24,
                        color: COLOR_SLATE_700,
                      }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 240 },
                children: [
                  makeRun(`(${spo.metadata.reviewer.jabatan || "Reviewer"})`, {
                    size: 24,
                    color: COLOR_SLATE_700,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // =========================================================================
  // KOP HEADER LANJUTAN (HALAMAN 2 DAN SETERUSNYA)
  // =========================================================================
  const continuationHeaderTable = new Table({
    width: { size: 10206, type: WidthType.DXA },
    columnWidths: [2246, 2653, 2653, 2654],
    layout: TableLayoutType.FIXED,
    borders: BORDER_THIN_BLACK,
    rows: buildKopTopRows(92),
  });

  const continuationHeader = new Header({
    children: [
      continuationHeaderTable,
      new Paragraph({
        spacing: { before: 0, after: 120, line: 240 },
        children: [makeRun("", { size: 8 })],
      }),
    ],
  });

  const doc = new Document({
    features: {
      updateFields: true,
    },
    styles: {
      default: {
        document: {
          run: {
            font: {
              ascii: DOC_FONT,
              hAnsi: DOC_FONT,
              cs: DOC_FONT,
              eastAsia: DOC_FONT,
            },
            size: 22,
            color: COLOR_SLATE_800,
          },
          paragraph: {
            spacing: { line: 312, lineRule: LineRuleType.AUTO },
          },
        },
        heading2: {
          run: {
            font: {
              ascii: DOC_FONT,
              hAnsi: DOC_FONT,
              cs: DOC_FONT,
              eastAsia: DOC_FONT,
            },
            size: 24,
            bold: true,
            color: COLOR_SLATE_900,
          },
          paragraph: {
            spacing: {
              before: 240,
              after: 110,
              line: 280,
              lineRule: LineRuleType.AUTO,
            },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          titlePage: true,
          page: {
            size: {
              width: PAGE_WIDTH_TWIPS,
              height: PAGE_HEIGHT_TWIPS,
            },
            margin: {
              top: PAGE_MARGIN_TWIPS,
              right: PAGE_MARGIN_TWIPS,
              bottom: PAGE_MARGIN_TWIPS,
              left: PAGE_MARGIN_TWIPS,
              header: PAGE_MARGIN_TWIPS,
            },
          },
        },
        headers: {
          default: continuationHeader,
        },
        children: [
          headerTable,
          ...bodyParagraphs,
          riskTable,
          makeSectionHeading("D. PROSEDUR PELAKSANAAN", 240),
          makeSubHeading("D.1 Uraian Alur Prosedur Operasional", 60),
          prosedurTable,
          ...flowchartParagraphs,
          ...unitParagraphs,
          ...formParagraphs,
          riwayatTable,
          new Paragraph({
            keepNext: true,
            alignment: AlignmentType.CENTER,
            spacing: { before: 320, after: 120 },
            children: [
              makeRun("LEMBAR PENGESAHAN DOKUMEN", {
                bold: true,
                size: 24,
                color: COLOR_SLATE_900,
                characterSpacing: 20,
              }),
            ],
          }),
          pengesahanTable,
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const safeNo = (spo.metadata.noDokumen || "DOKUMEN").replace(
    /[\/\\:*?"<>|]/g,
    "_",
  );
  const safeTitle = (spo.judulSpo || "STANDAR_PROSEDUR_OPERASIONAL")
    .substring(0, 35)
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const fileName = `SPO_${safeNo}_${safeTitle || "RS"}.docx`;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
