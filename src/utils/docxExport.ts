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
  ISectionOptions,
  TabStopType,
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

const CELL_MARGIN_STANDARD = { top: 65, bottom: 65, left: 100, right: 100 };
const CELL_MARGIN_COMPACT = { top: 55, bottom: 55, left: 90, right: 90 };
const CELL_MARGIN_WIDE = { top: 75, bottom: 75, left: 110, right: 110 };

const LINE_PROSE = 360; // 1.5 spasi untuk paragraf narasi
const LINE_LIST = 276; // 1.15 spasi untuk daftar bernomor
const LINE_SUBLIST = 264; // 1.1 spasi untuk sub-poin a, b, c
const LINE_TABLE = 264; // 1.1 spasi di dalam sel tabel

type DocChild = NonNullable<ISectionOptions["children"]>[number];

function toAlphaMarker(idx: number): string {
  return String.fromCharCode(97 + (idx % 26));
}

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
        size: 22,
        color: COLOR_SLATE_900,
      }),
      new TextRun({ text: " dari ", font, size: 22, color: COLOR_SLATE_900 }),
      new TextRun({
        children: [PageNumber.TOTAL_PAGES],
        font,
        size: 22,
        color: COLOR_SLATE_900,
      }),
    ],
  });
}

function makeSectionHeading(text: string, spacingBefore = 200): Paragraph {
  const match = text.match(/^([A-F]\.)\s+(.+)$/);
  if (match) {
    return new Paragraph({
      heading: HeadingLevel.HEADING_2,
      keepNext: true,
      tabStops: [{ type: TabStopType.LEFT, position: 420 }],
      indent: { left: 420, hanging: 420 },
      spacing: {
        before: spacingBefore,
        after: 60,
        line: LINE_LIST,
        lineRule: LineRuleType.AUTO,
      },
      children: [
        makeRun(`${match[1]}\t${match[2].toUpperCase()}`, {
          size: 24, // 12pt Calibri
          bold: true,
          color: COLOR_SLATE_900,
        }),
      ],
    });
  }
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    keepNext: true,
    spacing: {
      before: spacingBefore,
      after: 60,
      line: LINE_LIST,
      lineRule: LineRuleType.AUTO,
    },
    children: [
      makeRun(text.toUpperCase(), {
        size: 24, // 12pt Calibri
        bold: true,
        color: COLOR_SLATE_900,
      }),
    ],
  });
}

function makeSubHeading(
  text: string,
  spacingBefore = 120,
  uppercase = false,
  leftIndent = 420,
): Paragraph {
  const match = text.match(/^([A-F]\.\d+)\s+(.+)$/);
  if (match && leftIndent) {
    const labelText = uppercase ? match[2].toUpperCase() : match[2];
    return new Paragraph({
      keepNext: true,
      tabStops: [{ type: TabStopType.LEFT, position: 900 }],
      indent: { left: 900, hanging: 900 - leftIndent },
      spacing: {
        before: spacingBefore,
        after: 50,
        line: LINE_LIST,
        lineRule: LineRuleType.AUTO,
      },
      children: [
        makeRun(`${match[1]}\t${labelText}`, {
          size: 24, // 12pt Calibri
          bold: true,
          color: uppercase ? COLOR_SLATE_900 : COLOR_SLATE_800,
        }),
      ],
    });
  }
  return new Paragraph({
    keepNext: true,
    indent: leftIndent ? { left: leftIndent } : undefined,
    spacing: {
      before: spacingBefore,
      after: 50,
      line: LINE_LIST,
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

function makeSubSubHeading(
  text: string,
  spacingBefore = 100,
  leftIndent = 900,
): Paragraph {
  const match = text.match(/^([A-F]\.\d+\.\d+)\s+(.+)$/);
  if (match && leftIndent) {
    return new Paragraph({
      keepNext: true,
      tabStops: [{ type: TabStopType.LEFT, position: 1540 }],
      indent: { left: 1540, hanging: 1540 - leftIndent },
      spacing: {
        before: spacingBefore,
        after: 50,
        line: LINE_SUBLIST,
        lineRule: LineRuleType.AUTO,
      },
      children: [
        makeRun(`${match[1]}\t${match[2]}`, {
          size: 22, // 11pt Calibri bold
          bold: true,
          color: COLOR_SLATE_900,
        }),
      ],
    });
  }
  return new Paragraph({
    keepNext: true,
    indent: leftIndent ? { left: leftIndent } : undefined,
    spacing: {
      before: spacingBefore,
      after: 50,
      line: LINE_SUBLIST,
      lineRule: LineRuleType.AUTO,
    },
    children: [
      makeRun(text, {
        size: 22, // 11pt Calibri bold
        bold: true,
        color: COLOR_SLATE_900,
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
          const scale = 2.5;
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

          const headerH = 44;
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
  const isNonKlinis = spo.jenisSpo === "non_klinis";
  const branding = getInstitutionBranding(spo.metadata?.institusi);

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
                  size: 22,
                  color: COLOR_SLATE_700,
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0, line: 240 },
              children: [
                makeRun(spo.metadata.noDokumen || "-", {
                  size: 22,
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
                  size: 22,
                  color: COLOR_SLATE_700,
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0, line: 240 },
              children: [
                makeRun(spo.metadata.noRevisi || "0", {
                  size: 22,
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
                  size: 22,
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

  const kopControlParagraphs: Paragraph[] = [];
  if (spo.metadata.kodeFormulir?.trim()) {
    kopControlParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: {
          before: 0,
          after: spo.metadata.revisiFormulir?.trim() ? 0 : 60,
          line: 220,
        },
        children: [
          makeRun(spo.metadata.kodeFormulir.trim(), {
            size: 18,
            color: COLOR_SLATE_700,
          }),
        ],
      }),
    );
  }
  if (spo.metadata.revisiFormulir?.trim()) {
    kopControlParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 0, after: 60, line: 220 },
        children: [
          makeRun(spo.metadata.revisiFormulir.trim(), {
            italics: true,
            size: 18,
            color: COLOR_SLATE_700,
          }),
        ],
      }),
    );
  }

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
      // Row 3: STANDAR PROSEDUR OPERASIONAL (SPO) | Tanggal terbit | Ditetapkan Kepala RS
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
                spacing: { before: 0, after: 20, line: 240 },
                children: [
                  makeRun("STANDAR PROSEDUR", {
                    bold: true,
                    size: 22,
                    color: COLOR_SLATE_900,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 20, line: 240 },
                children: [
                  makeRun("OPERASIONAL", {
                    bold: true,
                    size: 22,
                    color: COLOR_SLATE_900,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 0, line: 240 },
                children: [
                  makeRun("(SPO)", {
                    bold: true,
                    size: 22,
                    color: COLOR_SLATE_900,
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
                  makeRun("Tanggal Terbit", {
                    bold: true,
                    size: 22,
                    color: COLOR_SLATE_700,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 240 },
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
                    size: 22,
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
                    { size: 22, color: COLOR_SLATE_800 },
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
                        size: 22,
                        color: COLOR_SLATE_900,
                      })
                    : makeRun("________________________", {
                        size: 22,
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

  // =========================================================================
  // BODY SECTIONS A, B, C
  // =========================================================================
  const bodyParagraphs: Paragraph[] = [
    new Paragraph({ text: "", spacing: { before: 80, after: 40 } }),

    // A. PENGERTIAN
    makeSectionHeading("A. PENGERTIAN", 80),
    makeSubHeading("A.1 Definisi", 60),
  ];

  const hasDefinisiNarasi = Boolean(spo.pengertian.definisiNarasi?.trim());
  const hasDefinisiItems = (spo.pengertian.definisi || []).length > 0;

  if (hasDefinisiNarasi) {
    bodyParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { left: 900 },
        spacing: { after: 80, line: LINE_PROSE, lineRule: LineRuleType.AUTO },
        children: [
          makeRun(spo.pengertian.definisiNarasi!.trim(), {
            size: 22,
            color: COLOR_SLATE_800,
          }),
        ],
      }),
    );
  }

  if (hasDefinisiItems) {
    spo.pengertian.definisi.forEach((def, index) => {
      bodyParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { left: 1180, hanging: 280 },
          spacing: { after: 90, line: LINE_LIST, lineRule: LineRuleType.AUTO },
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
  }

  if (!hasDefinisiNarasi && !hasDefinisiItems) {
    bodyParagraphs.push(
      new Paragraph({
        indent: { left: 900 },
        spacing: { after: 80, line: LINE_PROSE, lineRule: LineRuleType.AUTO },
        children: [
          makeRun("Belum ada definisi yang ditambahkan.", {
            italics: true,
            size: 22,
            color: COLOR_SLATE_500,
          }),
        ],
      }),
    );
  }

  // A.2 Ruang Lingkup (a., b., c.)
  bodyParagraphs.push(
    makeSubHeading("A.2 Ruang Lingkup", 120),
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { left: 900 },
      spacing: { after: 60, line: LINE_PROSE, lineRule: LineRuleType.AUTO },
      children: [
        makeRun(
          spo.pengertian.ruangLingkup.pengantar ||
            (isNonKlinis
              ? "Ruang lingkup prosedur operasional ini mencakup:"
              : "SPO ini mengatur seluruh rangkaian proses pelayanan di lingkungan Rumah Sakit, meliputi:"),
          { size: 22, color: COLOR_SLATE_800 },
        ),
      ],
    }),
  );

  spo.pengertian.ruangLingkup.unitList.forEach((unit, idx) => {
    bodyParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { left: 1420, hanging: 260 },
        spacing: { after: 30, line: LINE_SUBLIST, lineRule: LineRuleType.AUTO },
        children: [
          makeRun(`${toAlphaMarker(idx)}. `, {
            bold: true,
            size: 22,
            color: COLOR_SLATE_900,
          }),
          makeRun(unit, { size: 22, color: COLOR_SLATE_800 }),
        ],
      }),
    );
  });

  if (spo.pengertian.ruangLingkup.penutup?.trim()) {
    bodyParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { left: 900 },
        spacing: {
          before: 60,
          after: 80,
          line: LINE_PROSE,
          lineRule: LineRuleType.AUTO,
        },
        children: [
          makeRun(spo.pengertian.ruangLingkup.penutup.trim(), {
            size: 22,
            color: COLOR_SLATE_800,
          }),
        ],
      }),
    );
  }

  // B. TUJUAN
  if (isNonKlinis) {
    bodyParagraphs.push(makeSectionHeading("B. TUJUAN", 180));
    if (spo.tujuan.length > 0) {
      spo.tujuan.forEach((tuj, idx) => {
        bodyParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            tabStops: [{ type: TabStopType.LEFT, position: 700 }],
            indent: { left: 700, hanging: 280 },
            spacing: {
              after: 90,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
            children: [
              makeRun(`${idx + 1}.\t`, {
                bold: true,
                size: 22,
                color: COLOR_SLATE_900,
              }),
              ...(tuj.judulTujuan?.trim()
                ? [
                    makeRun(`${tuj.judulTujuan}: `, {
                      bold: true,
                      size: 22,
                      color: COLOR_SLATE_900,
                    }),
                  ]
                : []),
              makeRun(tuj.deskripsi, { size: 22, color: COLOR_SLATE_800 }),
            ],
          }),
        );
      });
    } else if ((spo.tujuanKhusus || []).length > 0) {
      spo.tujuanKhusus!.forEach((item, idx) => {
        bodyParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            tabStops: [{ type: TabStopType.LEFT, position: 700 }],
            indent: { left: 700, hanging: 280 },
            spacing: {
              after: 90,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
            children: [
              makeRun(`${idx + 1}.\t`, {
                bold: true,
                size: 22,
                color: COLOR_SLATE_900,
              }),
              makeRun(item, { size: 22, color: COLOR_SLATE_800 }),
            ],
          }),
        );
      });
    } else {
      bodyParagraphs.push(
        new Paragraph({
          indent: { left: 420 },
          spacing: { after: 80, line: LINE_PROSE, lineRule: LineRuleType.AUTO },
          children: [
            makeRun("Belum ada tujuan yang ditambahkan.", {
              italics: true,
              size: 22,
              color: COLOR_SLATE_500,
            }),
          ],
        }),
      );
    }
  } else {
    bodyParagraphs.push(
      makeSectionHeading("B. TUJUAN", 180),
      makeSubHeading("B.1 Tujuan Umum", 60),
    );

    if (spo.tujuanUmum?.trim()) {
      bodyParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { left: 900 },
          spacing: { after: 80, line: LINE_PROSE, lineRule: LineRuleType.AUTO },
          children: [
            makeRun(spo.tujuanUmum.trim(), {
              size: 22,
              color: COLOR_SLATE_800,
            }),
          ],
        }),
      );
    } else {
      bodyParagraphs.push(
        new Paragraph({
          indent: { left: 900 },
          spacing: { after: 80, line: LINE_PROSE, lineRule: LineRuleType.AUTO },
          children: [
            makeRun("Belum ada tujuan umum yang ditambahkan.", {
              italics: true,
              size: 22,
              color: COLOR_SLATE_500,
            }),
          ],
        }),
      );
    }

    bodyParagraphs.push(makeSubHeading("B.2 Tujuan Khusus", 100));

    const tujuanKhususList = spo.tujuanKhusus || [];
    if (tujuanKhususList.length > 0) {
      tujuanKhususList.forEach((item, idx) => {
        bodyParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { left: 1180, hanging: 280 },
            spacing: {
              after: 90,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
            children: [
              makeRun(`${idx + 1}. `, {
                bold: true,
                size: 22,
                color: COLOR_SLATE_900,
              }),
              makeRun(item, { size: 22, color: COLOR_SLATE_800 }),
            ],
          }),
        );
      });
    } else if (spo.tujuan.length > 0) {
      spo.tujuan.forEach((tuj, idx) => {
        bodyParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { left: 1180, hanging: 280 },
            spacing: {
              after: 90,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
            children: [
              makeRun(`${idx + 1}. `, {
                bold: true,
                size: 22,
                color: COLOR_SLATE_900,
              }),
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
          indent: { left: 900 },
          spacing: { after: 80, line: LINE_PROSE, lineRule: LineRuleType.AUTO },
          children: [
            makeRun("Belum ada tujuan khusus yang ditambahkan.", {
              italics: true,
              size: 22,
              color: COLOR_SLATE_500,
            }),
          ],
        }),
      );
    }
  }

  // C. KEBIJAKAN
  if (isNonKlinis) {
    bodyParagraphs.push(
      makeSectionHeading("C. KEBIJAKAN", 180),
      makeSubHeading("C.1 Ketentuan Kebijakan", 60),
    );

    if (spo.kebijakan.ketentuan.length > 0) {
      spo.kebijakan.ketentuan.forEach((k, idx) => {
        bodyParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { left: 1180, hanging: 280 },
            spacing: {
              after: 90,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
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
    }

    bodyParagraphs.push(
      makeSubHeading("C.2 Risiko & Mitigasi (Risk Register Operasional)", 140),
    );
  } else {
    bodyParagraphs.push(
      makeSectionHeading("C. KEBIJAKAN", 180),
      makeSubHeading("C.1 Pedoman", 60),
    );

    const pedomanList = spo.kebijakan.pedoman || [];
    if (pedomanList.length > 0) {
      pedomanList.forEach((ped, idx) => {
        bodyParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { left: 1180, hanging: 280 },
            spacing: {
              after: 90,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
            children: [
              makeRun(`${idx + 1}. `, {
                bold: true,
                size: 22,
                color: COLOR_SLATE_900,
              }),
              makeRun(ped, { size: 22, color: COLOR_SLATE_800 }),
            ],
          }),
        );
      });
    } else {
      bodyParagraphs.push(
        new Paragraph({
          indent: { left: 900 },
          spacing: { after: 80, line: LINE_PROSE, lineRule: LineRuleType.AUTO },
          children: [
            makeRun("Belum ada pedoman acuan yang ditambahkan.", {
              italics: true,
              size: 22,
              color: COLOR_SLATE_500,
            }),
          ],
        }),
      );
    }

    bodyParagraphs.push(makeSubHeading("C.2 Kebijakan", 100));

    if (spo.kebijakan.ketentuan.length > 0) {
      spo.kebijakan.ketentuan.forEach((k, idx) => {
        bodyParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { left: 1180, hanging: 280 },
            spacing: {
              after: 90,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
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
    }

    bodyParagraphs.push(
      makeSubHeading("C.3 Risiko & Mitigasi (Risk Register Operasional)", 140),
    );
  }

  // =========================================================================
  // C.3 RISK REGISTER TABLE (Full margin width 10206 = [919, 2143, 2041, 2552, 2551])
  // Gaya Word: Grid Table 4 - Accent 1
  // =========================================================================
  const riskTableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: 919, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: {
                after: 0,
                line: LINE_TABLE,
                lineRule: LineRuleType.AUTO,
              },
              children: [
                makeRun("Kode", { bold: true, size: 22, color: COLOR_WHITE }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 2143, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: {
                after: 0,
                line: LINE_TABLE,
                lineRule: LineRuleType.AUTO,
              },
              children: [
                makeRun("Proses / Aktivitas", {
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
              spacing: {
                after: 0,
                line: LINE_TABLE,
                lineRule: LineRuleType.AUTO,
              },
              children: [
                makeRun("Nama Risiko", {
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
              spacing: {
                after: 0,
                line: LINE_TABLE,
                lineRule: LineRuleType.AUTO,
              },
              children: [
                makeRun("Deskripsi Risiko", {
                  bold: true,
                  size: 22,
                  color: COLOR_WHITE,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 2551, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: grid4HeaderShading,
          margins: CELL_MARGIN_STANDARD,
          borders: BORDER_GRID4_HEADER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: {
                after: 0,
                line: LINE_TABLE,
                lineRule: LineRuleType.AUTO,
              },
              children: [
                makeRun("Pengendalian Risiko / Mitigasi", {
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
              width: { size: 919, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: {
                    after: 0,
                    line: LINE_TABLE,
                    lineRule: LineRuleType.AUTO,
                  },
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
              width: { size: 2143, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: [
                new Paragraph({
                  spacing: {
                    after: 0,
                    line: LINE_TABLE,
                    lineRule: LineRuleType.AUTO,
                  },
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
                  spacing: {
                    after: 0,
                    line: LINE_TABLE,
                    lineRule: LineRuleType.AUTO,
                  },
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
                  spacing: {
                    after: 0,
                    line: LINE_TABLE,
                    lineRule: LineRuleType.AUTO,
                  },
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
              width: { size: 2551, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.TOP,
              shading: rowShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_BODY,
              children: r.mitigasi.map(
                (m, mIdx) =>
                  new Paragraph({
                    alignment: AlignmentType.JUSTIFIED,
                    indent: { left: 260, hanging: 200 },
                    spacing: {
                      after: mIdx === r.mitigasi.length - 1 ? 0 : 30,
                      line: LINE_TABLE,
                      lineRule: LineRuleType.AUTO,
                    },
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
                spacing: {
                  after: 0,
                  line: LINE_TABLE,
                  lineRule: LineRuleType.AUTO,
                },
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
    columnWidths: [919, 2143, 2041, 2552, 2551],
    layout: TableLayoutType.FIXED,
    borders: BORDER_GRID4_BODY,
    rows: riskTableRows,
  });

  // =========================================================================
  // SECTION D: PROSEDUR
  // =========================================================================
  const persiapanDocChildren: DocChild[] = isNonKlinis
    ? [makeSectionHeading("D. PROSEDUR OPERASIONAL", 200)]
    : [
        makeSectionHeading("D. PROSEDUR PELAKSANAAN", 200),
        makeSubHeading("D.1 Persiapan", 60),
        makeSubSubHeading("D.1.1 Persiapan Pasien", 60),
      ];

  const persiapan = spo.persiapan;
  if (!isNonKlinis) {
    if (persiapan && persiapan.persiapanPasien.length > 0) {
      persiapan.persiapanPasien.forEach((item, idx) => {
        persiapanDocChildren.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { left: 1820, hanging: 280 },
            spacing: {
              after: item.subPoin && item.subPoin.length > 0 ? 40 : 90,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
            children: [
              makeRun(`${idx + 1}. `, {
                bold: true,
                size: 22,
                color: COLOR_SLATE_900,
              }),
              makeRun(item.teks, { size: 22, color: COLOR_SLATE_800 }),
            ],
          }),
        );
        if (item.subPoin && item.subPoin.length > 0) {
          item.subPoin.forEach((sub, sIdx) => {
            persiapanDocChildren.push(
              new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                indent: { left: 2080, hanging: 260 },
                spacing: {
                  after: sIdx === item.subPoin!.length - 1 ? 80 : 30,
                  line: LINE_SUBLIST,
                  lineRule: LineRuleType.AUTO,
                },
                children: [
                  makeRun(`${toAlphaMarker(sIdx)}. `, {
                    size: 22,
                    color: COLOR_SLATE_900,
                  }),
                  makeRun(sub, { size: 22, color: COLOR_SLATE_800 }),
                ],
              }),
            );
          });
        }
      });
    } else {
      persiapanDocChildren.push(
        new Paragraph({
          indent: { left: 1540 },
          spacing: { after: 70, line: LINE_LIST, lineRule: LineRuleType.AUTO },
          children: [
            makeRun("Belum ada butir persiapan pasien.", {
              italics: true,
              size: 22,
              color: COLOR_SLATE_500,
            }),
          ],
        }),
      );
    }

    persiapanDocChildren.push(
      makeSubSubHeading("D.1.2 Persiapan Petugas", 100),
    );

    const pp = persiapan?.persiapanPetugas;
    const hasAnyPetugas =
      Boolean(pp?.pengantar?.trim()) ||
      (pp?.daftarPetugas || []).length > 0 ||
      Boolean(pp?.catatanTambahan?.trim()) ||
      (pp?.tabelKompetensi || []).length > 0;

    if (hasAnyPetugas && pp) {
      if (pp.pengantar?.trim()) {
        persiapanDocChildren.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { left: 1540 },
            spacing: {
              after: 70,
              line: LINE_PROSE,
              lineRule: LineRuleType.AUTO,
            },
            children: [
              makeRun(pp.pengantar.trim(), {
                size: 22,
                color: COLOR_SLATE_800,
              }),
            ],
          }),
        );
      }
      (pp.daftarPetugas || []).forEach((pt, idx) => {
        persiapanDocChildren.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { left: 1820, hanging: 280 },
            spacing: {
              after: 70,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
            children: [
              makeRun(`${idx + 1}. `, {
                bold: true,
                size: 22,
                color: COLOR_SLATE_900,
              }),
              makeRun(pt, { size: 22, color: COLOR_SLATE_800 }),
            ],
          }),
        );
      });
      if (pp.catatanTambahan?.trim()) {
        persiapanDocChildren.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { left: 1540 },
            spacing: {
              before: 30,
              after: 70,
              line: LINE_PROSE,
              lineRule: LineRuleType.AUTO,
            },
            children: [
              makeRun(pp.catatanTambahan.trim(), {
                size: 22,
                color: COLOR_SLATE_800,
              }),
            ],
          }),
        );
      }
      if (pp.tabelKompetensi && pp.tabelKompetensi.length > 0) {
        if (pp.tabelKompetensiTitle?.trim()) {
          persiapanDocChildren.push(
            new Paragraph({
              keepNext: true,
              indent: { left: 1540 },
              spacing: {
                before: 40,
                after: 60,
                line: LINE_LIST,
                lineRule: LineRuleType.AUTO,
              },
              children: [
                makeRun(pp.tabelKompetensiTitle.trim(), {
                  bold: true,
                  size: 22,
                  color: COLOR_SLATE_900,
                }),
              ],
            }),
          );
        }

        // 4 columns indented Level 3 (1540 twips): width 8666 twips = [780, 1213, 3640, 3033]
        const compRows: TableRow[] = [
          new TableRow({
            tableHeader: true,
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: 780, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.CENTER,
                shading: grid4HeaderShading,
                margins: CELL_MARGIN_STANDARD,
                borders: BORDER_GRID4_HEADER,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: {
                      after: 0,
                      line: LINE_TABLE,
                      lineRule: LineRuleType.AUTO,
                    },
                    children: [
                      makeRun("Derajat", {
                        bold: true,
                        size: 22,
                        color: COLOR_WHITE,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 1213, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.CENTER,
                shading: grid4HeaderShading,
                margins: CELL_MARGIN_STANDARD,
                borders: BORDER_GRID4_HEADER,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: {
                      after: 0,
                      line: LINE_TABLE,
                      lineRule: LineRuleType.AUTO,
                    },
                    children: [
                      makeRun("Klasifikasi", {
                        bold: true,
                        size: 22,
                        color: COLOR_WHITE,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 3640, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.CENTER,
                shading: grid4HeaderShading,
                margins: CELL_MARGIN_STANDARD,
                borders: BORDER_GRID4_HEADER,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: {
                      after: 0,
                      line: LINE_TABLE,
                      lineRule: LineRuleType.AUTO,
                    },
                    children: [
                      makeRun("Kriteria Pasien", {
                        bold: true,
                        size: 22,
                        color: COLOR_WHITE,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 3033, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.CENTER,
                shading: grid4HeaderShading,
                margins: CELL_MARGIN_STANDARD,
                borders: BORDER_GRID4_HEADER,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: {
                      after: 0,
                      line: LINE_TABLE,
                      lineRule: LineRuleType.AUTO,
                    },
                    children: [
                      makeRun("Petugas Pendamping", {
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
          ...pp.tabelKompetensi.map((row, idx) => {
            const rowShading =
              idx % 2 === 0 ? grid4StripeShading : grid4WhiteShading;
            return new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  width: { size: 780, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  shading: rowShading,
                  margins: CELL_MARGIN_STANDARD,
                  borders: BORDER_GRID4_BODY,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
                      children: [
                        makeRun(row.derajat, {
                          bold: true,
                          size: 22,
                          color: COLOR_SLATE_900,
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 1213, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  shading: rowShading,
                  margins: CELL_MARGIN_STANDARD,
                  borders: BORDER_GRID4_BODY,
                  children: [
                    new Paragraph({
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
                      children: [
                        makeRun(row.klasifikasi, {
                          size: 22,
                          color: COLOR_SLATE_800,
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 3640, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  shading: rowShading,
                  margins: CELL_MARGIN_STANDARD,
                  borders: BORDER_GRID4_BODY,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.JUSTIFIED,
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
                      children: [
                        makeRun(row.kriteriaPasien, {
                          size: 22,
                          color: COLOR_SLATE_800,
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 3033, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  shading: rowShading,
                  margins: CELL_MARGIN_STANDARD,
                  borders: BORDER_GRID4_BODY,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.JUSTIFIED,
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
                      children: [
                        makeRun(row.petugasPendamping, {
                          size: 22,
                          color: COLOR_SLATE_800,
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            });
          }),
        ];

        persiapanDocChildren.push(
          new Table({
            indent: { size: 1540, type: WidthType.DXA },
            width: { size: 8666, type: WidthType.DXA },
            columnWidths: [780, 1213, 3640, 3033],
            layout: TableLayoutType.FIXED,
            borders: BORDER_GRID4_BODY,
            rows: compRows,
          }),
        );
      }
    } else {
      persiapanDocChildren.push(
        new Paragraph({
          indent: { left: 1540 },
          spacing: { after: 70, line: LINE_LIST, lineRule: LineRuleType.AUTO },
          children: [
            makeRun("Belum ada butir persiapan petugas.", {
              italics: true,
              size: 22,
              color: COLOR_SLATE_500,
            }),
          ],
        }),
      );
    }

    persiapanDocChildren.push(makeSubSubHeading("D.1.3 Persiapan Tempat", 110));
    if (persiapan && persiapan.persiapanTempat.length > 0) {
      persiapan.persiapanTempat.forEach((tm, idx) => {
        persiapanDocChildren.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { left: 1820, hanging: 280 },
            spacing: {
              after: 80,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
            children: [
              makeRun(`${idx + 1}. `, {
                bold: true,
                size: 22,
                color: COLOR_SLATE_900,
              }),
              makeRun(tm, { size: 22, color: COLOR_SLATE_800 }),
            ],
          }),
        );
      });
    } else {
      persiapanDocChildren.push(
        new Paragraph({
          indent: { left: 1540 },
          spacing: { after: 70, line: LINE_LIST, lineRule: LineRuleType.AUTO },
          children: [
            makeRun("Belum ada butir persiapan tempat.", {
              italics: true,
              size: 22,
              color: COLOR_SLATE_500,
            }),
          ],
        }),
      );
    }

    persiapanDocChildren.push(
      makeSubSubHeading("D.1.4 Persiapan BMHP/Alkes", 110),
    );
    if (persiapan && persiapan.persiapanAlkes.length > 0) {
      persiapan.persiapanAlkes.forEach((alk, idx) => {
        persiapanDocChildren.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { left: 1820, hanging: 280 },
            spacing: {
              after: 80,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
            children: [
              makeRun(`${idx + 1}. `, {
                bold: true,
                size: 22,
                color: COLOR_SLATE_900,
              }),
              makeRun(alk, { size: 22, color: COLOR_SLATE_800 }),
            ],
          }),
        );
      });
    } else {
      persiapanDocChildren.push(
        new Paragraph({
          indent: { left: 1540 },
          spacing: { after: 70, line: LINE_LIST, lineRule: LineRuleType.AUTO },
          children: [
            makeRun("Belum ada butir persiapan BMHP/Alkes.", {
              italics: true,
              size: 22,
              color: COLOR_SLATE_500,
            }),
          ],
        }),
      );
    }
  } // end if (!isNonKlinis)

  // =========================================================================
  // URAIAN ALUR PROSEDUR
  // Non-Klinis (D.1, 4 col): [1020, 5306, 1633, 2247]
  // Klinis     (D.2, 3 col): [1225, 6532, 2449]
  // Gaya Word: Grid Table 4 - Accent 1
  // =========================================================================
  const prosedurColumnWidths = isNonKlinis
    ? [1020, 5306, 1633, 2247]
    : [1225, 6532, 2449];
  const prosedurTableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: isNonKlinis
        ? [
            new TableCell({
              width: { size: 1020, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.CENTER,
              shading: grid4HeaderShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_HEADER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: {
                    after: 0,
                    line: LINE_TABLE,
                    lineRule: LineRuleType.AUTO,
                  },
                  children: [
                    makeRun("No.", {
                      bold: true,
                      size: 22,
                      color: COLOR_WHITE,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 5306, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.CENTER,
              shading: grid4HeaderShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_HEADER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: {
                    after: 0,
                    line: LINE_TABLE,
                    lineRule: LineRuleType.AUTO,
                  },
                  children: [
                    makeRun("Tahapan & Rincian Aktivitas", {
                      bold: true,
                      size: 22,
                      color: COLOR_WHITE,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 1633, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.CENTER,
              shading: grid4HeaderShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_HEADER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: {
                    after: 0,
                    line: LINE_TABLE,
                    lineRule: LineRuleType.AUTO,
                  },
                  children: [
                    makeRun("Lead Time", {
                      bold: true,
                      size: 22,
                      color: COLOR_WHITE,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 2247, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.CENTER,
              shading: grid4HeaderShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_HEADER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: {
                    after: 0,
                    line: LINE_TABLE,
                    lineRule: LineRuleType.AUTO,
                  },
                  children: [
                    makeRun("Petugas Pelaksana", {
                      bold: true,
                      size: 22,
                      color: COLOR_WHITE,
                    }),
                  ],
                }),
              ],
            }),
          ]
        : [
            new TableCell({
              width: { size: 1225, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.CENTER,
              shading: grid4HeaderShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_HEADER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: {
                    after: 0,
                    line: LINE_TABLE,
                    lineRule: LineRuleType.AUTO,
                  },
                  children: [
                    makeRun("No.", {
                      bold: true,
                      size: 22,
                      color: COLOR_WHITE,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 6532, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.CENTER,
              shading: grid4HeaderShading,
              margins: CELL_MARGIN_STANDARD,
              borders: BORDER_GRID4_HEADER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: {
                    after: 0,
                    line: LINE_TABLE,
                    lineRule: LineRuleType.AUTO,
                  },
                  children: [
                    makeRun("DESKRIPSI", {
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
                  spacing: {
                    after: 0,
                    line: LINE_TABLE,
                    lineRule: LineRuleType.AUTO,
                  },
                  children: [
                    makeRun("Petugas Pelaksana", {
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
          spacing: { after: 0, line: LINE_TABLE, lineRule: LineRuleType.AUTO },
          children: [
            makeRun(p.judulTahapan || "-", {
              bold: true,
              size: 22,
              color: COLOR_SLATE_900,
            }),
          ],
        }),
        ...p.langkah.map(
          (l, lIdx) =>
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: {
                after: lIdx === p.langkah.length - 1 ? 0 : 30,
                line: LINE_TABLE,
                lineRule: LineRuleType.AUTO,
              },
              children: [makeRun(l, { size: 22, color: COLOR_SLATE_800 })],
            }),
        ),
      ];

      prosedurTableRows.push(
        new TableRow({
          cantSplit: true,
          children: isNonKlinis
            ? [
                new TableCell({
                  width: { size: 1020, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  shading: rowShading,
                  margins: CELL_MARGIN_STANDARD,
                  borders: BORDER_GRID4_BODY,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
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
                  width: { size: 5306, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  shading: rowShading,
                  margins: CELL_MARGIN_STANDARD,
                  borders: BORDER_GRID4_BODY,
                  children: stepParagraphs,
                }),
                new TableCell({
                  width: { size: 1633, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  shading: rowShading,
                  margins: CELL_MARGIN_STANDARD,
                  borders: BORDER_GRID4_BODY,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
                      children: [
                        makeRun(p.leadTime?.trim() || "-", {
                          bold: true,
                          size: 22,
                          color: COLOR_SLATE_800,
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 2247, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  shading: rowShading,
                  margins: CELL_MARGIN_STANDARD,
                  borders: BORDER_GRID4_BODY,
                  children: [
                    new Paragraph({
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
                      children: [
                        makeRun(p.pelaksana, {
                          size: 22,
                          color: COLOR_SLATE_800,
                        }),
                      ],
                    }),
                  ],
                }),
              ]
            : [
                new TableCell({
                  width: { size: 1225, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  shading: rowShading,
                  margins: CELL_MARGIN_STANDARD,
                  borders: BORDER_GRID4_BODY,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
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
                  width: { size: 6532, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  shading: rowShading,
                  margins: CELL_MARGIN_STANDARD,
                  borders: BORDER_GRID4_BODY,
                  children: stepParagraphs,
                }),
                new TableCell({
                  width: { size: 2449, type: WidthType.DXA },
                  verticalAlign: VerticalAlignTable.TOP,
                  shading: rowShading,
                  margins: CELL_MARGIN_STANDARD,
                  borders: BORDER_GRID4_BODY,
                  children: [
                    new Paragraph({
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
                      children: [
                        makeRun(p.pelaksana, {
                          size: 22,
                          color: COLOR_SLATE_800,
                        }),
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
            columnSpan: isNonKlinis ? 4 : 3,
            shading: grid4StripeShading,
            margins: CELL_MARGIN_STANDARD,
            borders: BORDER_GRID4_BODY,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: {
                  after: 0,
                  line: LINE_TABLE,
                  lineRule: LineRuleType.AUTO,
                },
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
    columnWidths: prosedurColumnWidths,
    layout: TableLayoutType.FIXED,
    borders: BORDER_GRID4_BODY,
    rows: prosedurTableRows,
  });

  // =========================================================================
  // FLOWCHART PROSEDUR IMAGE (D.2 Non-Klinis / D.3 Klinis)
  // =========================================================================
  const flowchartParagraphs: Paragraph[] = [
    makeSubHeading(
      isNonKlinis ? "D.2 FLOWCHART PROSEDUR:" : "D.3 FLOWCHART PROSEDUR:",
      180,
      true,
    ),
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
        indent: { left: 900 },
        spacing: {
          before: 40,
          after: 120,
          line: LINE_LIST,
          lineRule: LineRuleType.AUTO,
        },
        children: [
          makeRun(
            `[Diagram alur belum tersedia. Silakan lengkapi tabel ${isNonKlinis ? "D.1" : "D.2"} atau generate SPO terlebih dahulu.]`,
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
      630,
      820,
    );
    if (slicedImages.length > 0) {
      slicedImages.forEach((imgSlice, sIdx) => {
        flowchartParagraphs.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            indent: { left: 420 },
            spacing: {
              before: sIdx === 0 ? 40 : 80,
              after: sIdx === slicedImages.length - 1 ? 120 : 80,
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
            indent: { left: 1180, hanging: 280 },
            spacing: {
              after: 50,
              line: LINE_LIST,
              lineRule: LineRuleType.AUTO,
            },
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
  // E. TANGGUNG JAWAB UNIT TERKAIT (1., 2. at Level 2 -> a., b., c. at Level 3)
  // =========================================================================
  const unitParagraphs: Paragraph[] = [
    makeSectionHeading("E. TANGGUNG JAWAB UNIT TERKAIT", 180),
  ];

  spo.tanggungJawabUnit.forEach((u, idx) => {
    unitParagraphs.push(
      new Paragraph({
        keepNext: true,
        alignment: AlignmentType.JUSTIFIED,
        tabStops: [{ type: TabStopType.LEFT, position: 740 }],
        indent: { left: 740, hanging: 320 },
        spacing: {
          before: idx === 0 ? 40 : 120,
          after: 40,
          line: LINE_LIST,
          lineRule: LineRuleType.AUTO,
        },
        children: [
          makeRun(`${idx + 1}.\t${u.unit}`, {
            bold: true,
            size: 22,
            color: COLOR_SLATE_900,
          }),
        ],
      }),
    );
    u.tugas.forEach((t, tIdx) => {
      unitParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { left: 1000, hanging: 260 },
          spacing: {
            after: 30,
            line: LINE_SUBLIST,
            lineRule: LineRuleType.AUTO,
          },
          children: [
            makeRun(`${toAlphaMarker(tIdx)}. `, {
              size: 22,
              color: COLOR_SLATE_900,
            }),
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
    makeSectionHeading("F. FORMULIR & DOKUMEN PENDUKUNG", 180),
    makeSubHeading("F.1 Dokumen Terkait", 60),
  ];

  if (spo.formulirPendukung.dokumenTerkait.length > 0) {
    spo.formulirPendukung.dokumenTerkait.forEach((d, idx) => {
      formParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { left: 1180, hanging: 280 },
          spacing: { after: 70, line: LINE_LIST, lineRule: LineRuleType.AUTO },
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
        indent: { left: 900 },
        spacing: { after: 60, line: LINE_LIST, lineRule: LineRuleType.AUTO },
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

  formParagraphs.push(makeSubHeading("F.2 Riwayat Dokumen", 140));

  // F.2 Riwayat Dokumen Table (Full margin width 10206 = [2552, 2552, 5102])
  const riwayatHeaderShading = {
    type: ShadingType.CLEAR,
    fill: COLOR_WHITE,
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
              spacing: {
                after: 0,
                line: LINE_TABLE,
                lineRule: LineRuleType.AUTO,
              },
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
              spacing: {
                after: 0,
                line: LINE_TABLE,
                lineRule: LineRuleType.AUTO,
              },
              children: [
                makeRun("Dokumen Versi", {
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
              spacing: {
                after: 0,
                line: LINE_TABLE,
                lineRule: LineRuleType.AUTO,
              },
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
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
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
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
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
                      spacing: {
                        after: 0,
                        line: LINE_TABLE,
                        lineRule: LineRuleType.AUTO,
                      },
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
                    spacing: {
                      after: 0,
                      line: LINE_TABLE,
                      lineRule: LineRuleType.AUTO,
                    },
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
                    spacing: {
                      after: 0,
                      line: LINE_TABLE,
                      lineRule: LineRuleType.AUTO,
                    },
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
                    spacing: {
                      after: 0,
                      line: LINE_TABLE,
                      lineRule: LineRuleType.AUTO,
                    },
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
                    size: 22,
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
                    size: 22,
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
                    size: 22,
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
                        size: 22,
                        color: COLOR_SLATE_900,
                      })
                    : makeRun("________________________", {
                        size: 22,
                        color: COLOR_SLATE_700,
                      }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 240 },
                children: [
                  makeRun(`(${spo.metadata.drafter.jabatan || "Drafter"})`, {
                    size: 22,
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
                        size: 22,
                        color: COLOR_SLATE_900,
                      })
                    : makeRun("________________________", {
                        size: 22,
                        color: COLOR_SLATE_700,
                      }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 240 },
                children: [
                  makeRun(`(${spo.metadata.creator.jabatan || "Creator"})`, {
                    size: 22,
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
                        size: 22,
                        color: COLOR_SLATE_900,
                      })
                    : makeRun("________________________", {
                        size: 22,
                        color: COLOR_SLATE_700,
                      }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 240 },
                children: [
                  makeRun(`(${spo.metadata.reviewer.jabatan || "Reviewer"})`, {
                    size: 22,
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
            spacing: { line: LINE_TABLE, lineRule: LineRuleType.AUTO },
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
              before: 200,
              after: 60,
              line: LINE_LIST,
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
          ...kopControlParagraphs,
          headerTable,
          ...bodyParagraphs,
          riskTable,
          ...persiapanDocChildren,
          makeSubHeading(
            isNonKlinis
              ? "D.1 Uraian Alur Prosedur Operasional"
              : "D.2 Uraian Alur Prosedur Pelaksanaan",
            isNonKlinis ? 80 : 140,
          ),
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
