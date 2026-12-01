import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type PDFImage } from "pdf-lib";
import QRCode from "qrcode";

const NAVY = rgb(7 / 255, 20 / 255, 38 / 255);
const BLUE = rgb(36 / 255, 107 / 255, 253 / 255);
const CYAN = rgb(0, 212 / 255, 1);
const ORANGE = rgb(1, 138 / 255, 53 / 255);
const GREY = rgb(0.36, 0.42, 0.52);

/** Standard PDF fonts are WinAnsi-encoded; replace characters they cannot draw. */
function safe(text: string | null | undefined): string {
  return (text ?? "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}

async function loadLogo(doc: PDFDocument, file: string): Promise<PDFImage | null> {
  try {
    const bytes = await readFile(path.join(process.cwd(), "public", "brand", file));
    return await doc.embedPng(bytes);
  } catch {
    return null;
  }
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = safe(text).split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function centered(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color = NAVY) {
  const t = safe(text);
  const w = font.widthOfTextAtSize(t, size);
  page.drawText(t, { x: (page.getWidth() - w) / 2, y, size, font, color });
}

async function header(doc: PDFDocument, page: PDFPage, bold: PDFFont, regular: PDFFont, eventTitle: string, organizer: string) {
  const { width, height } = page.getSize();
  page.drawRectangle({ x: 0, y: height - 110, width, height: 110, color: NAVY });
  page.drawRectangle({ x: 0, y: height - 113, width, height: 3, color: CYAN });
  // Order: Sanjivani University, IEEE Region 10 SAC, IEEE Student Branch, IEEE SDG Club.
  const su = await loadLogo(doc, "su-logo.png");
  const r10 = await loadLogo(doc, "ieee-r10-sac-white.png");
  const sb = await loadLogo(doc, "ieee-sb.png");
  const sdg = await loadLogo(doc, "ieee-sdg-club.png");
  let lx = 26;
  if (su) {
    page.drawRectangle({ x: lx, y: height - 90, width: 60, height: 68, color: rgb(1, 1, 1) });
    const sw = 50;
    page.drawImage(su, { x: lx + 5, y: height - 86, width: sw, height: (sw * su.height) / su.width });
    lx += 68;
  }
  if (r10) {
    const rw = 104;
    page.drawImage(r10, { x: lx, y: height - 56 - (rw * r10.height) / r10.width / 2, width: rw, height: (rw * r10.height) / r10.width });
    lx += rw + 8;
  }
  if (sb) {
    page.drawImage(sb, { x: lx, y: height - 86, width: 60, height: 60 });
    lx += 66;
  }
  if (sdg) {
    page.drawImage(sdg, { x: lx, y: height - 86, width: 60, height: 60 });
    lx += 60;
  }
  page.drawLine({ start: { x: lx + 10, y: height - 26 }, end: { x: lx + 10, y: height - 86 }, thickness: 0.6, color: rgb(0.35, 0.45, 0.6) });

  // Title wraps in the space to the right of the logos.
  const textX = lx + 20;
  const maxW = width - 24 - textX;
  const titleLines = wrap(eventTitle, bold, 13, maxW).slice(0, 3);
  const orgLines = wrap(organizer, regular, 7.5, maxW).slice(0, 3);
  let ty = height - 32 - (titleLines.length === 1 ? 8 : 0);
  for (const line of titleLines) {
    page.drawText(line, { x: textX, y: ty, size: 13, font: bold, color: rgb(1, 1, 1) });
    ty -= 15;
  }
  ty -= 2;
  for (const line of orgLines) {
    page.drawText(line, { x: textX, y: ty, size: 7.5, font: regular, color: rgb(0.7, 0.78, 0.9) });
    ty -= 9;
  }
}

function kv(page: PDFPage, rows: [string, string][], startY: number, bold: PDFFont, regular: PDFFont) {
  let y = startY;
  for (const [k, v] of rows) {
    page.drawText(safe(k), { x: 56, y, size: 10, font: regular, color: GREY });
    const lines = wrap(v || "-", bold, 11, 330);
    lines.forEach((line, i) => page.drawText(line, { x: 220, y: y - i * 14, size: 11, font: bold, color: NAVY }));
    y -= Math.max(1, lines.length) * 14 + 10;
  }
  return y;
}

export async function registrationConfirmationPdf(input: {
  eventTitle: string; organizer: string; teamCode: string; teamName: string; category: string | null; college: string;
  status: string; submittedAt: string; members: { slot: number; role: string; name: string; email: string; emailVerified: boolean; institution: string }[];
  verifyUrl: string | null; generatedAt: string;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Registration Confirmation ${input.teamCode}`);
  const page = doc.addPage([595, 842]);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  await header(doc, page, bold, regular, input.eventTitle, input.organizer);
  page.drawText("TEAM REGISTRATION CONFIRMATION", { x: 56, y: 690, size: 15, font: bold, color: BLUE });
  let y = kv(page, [
    ["Team ID", input.teamCode], ["Team Name", input.teamName], ["Category", input.category ?? "Not assigned"],
    ["Institution", input.college], ["Registration Status", input.status], ["Submitted On", input.submittedAt],
  ], 660, bold, regular);
  y -= 6;
  page.drawText("Team Members", { x: 56, y, size: 12, font: bold, color: NAVY });
  y -= 20;
  page.drawRectangle({ x: 50, y: y - 4, width: 495, height: 18, color: rgb(0.95, 0.96, 0.98) });
  const cols = [56, 86, 150, 330, 420];
  ["#", "Role", "Name", "Email", "Institution ID"].forEach((h, i) => page.drawText(h, { x: cols[i], y, size: 9, font: bold, color: GREY }));
  y -= 20;
  for (const m of input.members) {
    page.drawText(String(m.slot), { x: cols[0], y, size: 9, font: regular, color: NAVY });
    page.drawText(m.role, { x: cols[1], y, size: 9, font: regular, color: NAVY });
    page.drawText(safe(m.name).slice(0, 32), { x: cols[2], y, size: 9, font: bold, color: NAVY });
    page.drawText(m.emailVerified ? "Verified" : "Pending", { x: cols[3], y, size: 9, font: regular, color: m.emailVerified ? rgb(0.05, 0.55, 0.3) : ORANGE });
    page.drawText(safe(m.institution), { x: cols[4], y, size: 9, font: regular, color: NAVY });
    y -= 18;
  }
  if (input.verifyUrl) {
    const png = await QRCode.toBuffer(input.verifyUrl, { margin: 1, width: 240, color: { dark: "#071426", light: "#FFFFFF" } });
    const qr = await doc.embedPng(png);
    page.drawImage(qr, { x: 56, y: 120, width: 110, height: 110 });
    page.drawText("Scan to verify this approved team", { x: 180, y: 190, size: 10, font: bold, color: NAVY });
    page.drawText(safe(input.verifyUrl), { x: 180, y: 174, size: 8, font: regular, color: GREY });
  }
  page.drawText(safe(`Generated ${input.generatedAt}. This document reflects the live registration record at the time of download.`), { x: 56, y: 60, size: 8, font: regular, color: GREY });
  return doc.save();
}

export async function submissionReceiptPdf(input: {
  eventTitle: string; organizer: string; submissionCode: string; version: number; submittedAt: string; teamCode: string;
  teamName: string; projectTitle: string; category: string | null; files: { kind: string; file_name: string }[]; generatedAt: string;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Project Submission ${input.submissionCode}`);
  const page = doc.addPage([595, 842]);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  await header(doc, page, bold, regular, input.eventTitle, input.organizer);
  page.drawText("PROJECT SUBMISSION CONFIRMATION", { x: 56, y: 690, size: 15, font: bold, color: BLUE });
  let y = kv(page, [
    ["Submission ID", input.submissionCode], ["Version", String(input.version)], ["Submitted On", input.submittedAt],
    ["Team ID", input.teamCode], ["Team Name", input.teamName], ["Project Title", input.projectTitle], ["Category", input.category ?? "-"],
  ], 660, bold, regular);
  y -= 6;
  page.drawText("Submitted documents", { x: 56, y, size: 12, font: bold, color: NAVY });
  y -= 18;
  for (const f of input.files) {
    page.drawText(safe(`${f.kind.toUpperCase()}  -  ${f.file_name}`).slice(0, 90), { x: 64, y, size: 9, font: regular, color: NAVY });
    y -= 14;
    if (y < 90) break;
  }
  page.drawText(safe(`Generated ${input.generatedAt}.`), { x: 56, y: 60, size: 8, font: regular, color: GREY });
  return doc.save();
}

export async function certificatePdf(input: {
  eventTitle: string; eventSubtitle?: string | null; organizer: string; affiliation: string; typeLabel: string; recipientName: string; teamName: string;
  projectTitle: string | null; awardText: string | null; certificateCode: string; issueDate: string;
  signatoryName: string | null; signatoryTitle: string | null; verifyUrl: string;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${input.typeLabel} - ${input.recipientName}`);
  const page = doc.addPage([842, 595]);
  const { width, height } = page.getSize();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const serif = await doc.embedFont(StandardFonts.TimesRomanBoldItalic);

  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.985, 0.988, 1) });
  page.drawRectangle({ x: 18, y: 18, width: width - 36, height: height - 36, borderColor: NAVY, borderWidth: 2 });
  page.drawRectangle({ x: 26, y: 26, width: width - 52, height: height - 52, borderColor: CYAN, borderWidth: 0.8 });
  page.drawRectangle({ x: 18, y: height - 30, width: width - 36, height: 12, color: NAVY });
  page.drawRectangle({ x: 18, y: 18, width: width - 36, height: 6, color: BLUE });

  // Order (left to right): Sanjivani University, IEEE Region 10 SAC, IEEE Student Branch, IEEE SDG Club.
  const su = await loadLogo(doc, "su-logo.png");
  const r10 = await loadLogo(doc, "ieee-r10-sac.png");
  const sb = await loadLogo(doc, "ieee-sb.png");
  const sdg = await loadLogo(doc, "ieee-sdg-club.png");
  const rowCenter = height - 98;
  const marks: { img: typeof su; w: number }[] = [
    { img: su, w: 90 }, { img: r10, w: 180 }, { img: sb, w: 82 }, { img: sdg, w: 82 },
  ];
  const present = marks.filter((m) => m.img);
  const totalW = present.reduce((sum, m) => sum + m.w, 0);
  const gap = (width - 120 - totalW) / Math.max(1, present.length - 1);
  let cx = 60;
  for (const m of present) {
    const img = m.img!;
    const h = (m.w * img.height) / img.width;
    page.drawImage(img, { x: cx, y: rowCenter - h / 2, width: m.w, height: h });
    cx += m.w + gap;
  }

  centered(page, input.typeLabel.toUpperCase(), height - 185, bold, 26, NAVY);
  centered(page, input.eventTitle, height - 208, bold, 14, BLUE);
  if (input.eventSubtitle) centered(page, input.eventSubtitle, height - 224, regular, 10.5, GREY);
  centered(page, "This is to certify that", height - 254, regular, 13, GREY);
  centered(page, input.recipientName, height - 292, serif, 34, NAVY);
  const lineW = 380;
  page.drawLine({ start: { x: (width - lineW) / 2, y: height - 302 }, end: { x: (width + lineW) / 2, y: height - 302 }, thickness: 1, color: ORANGE });
  const desc = input.awardText
    ? `of team "${input.teamName}" is recognised for "${input.awardText}"${input.projectTitle ? ` for the project "${input.projectTitle}"` : ""}.`
    : `of team "${input.teamName}" participated${input.projectTitle ? ` with the project "${input.projectTitle}"` : ""} in ${input.eventTitle}${input.eventSubtitle ? ` — ${input.eventSubtitle}` : ""}, organized by the ${input.organizer} under ${input.affiliation}.`;
  wrap(desc, regular, 13, 600).forEach((line, i) => centered(page, line, height - 335 - i * 19, regular, 13, NAVY));

  const sigY = 110;
  page.drawLine({ start: { x: width - 290, y: sigY }, end: { x: width - 80, y: sigY }, thickness: 0.8, color: NAVY });
  page.drawText(safe(input.signatoryName || "Authorized Signatory"), { x: width - 290, y: sigY - 16, size: 11, font: bold, color: NAVY });
  page.drawText(safe(input.signatoryTitle || input.organizer), { x: width - 290, y: sigY - 30, size: 9, font: regular, color: GREY });

  const png = await QRCode.toBuffer(input.verifyUrl, { margin: 1, width: 200, color: { dark: "#071426", light: "#FFFFFF" } });
  const qr = await doc.embedPng(png);
  page.drawImage(qr, { x: 60, y: 52, width: 78, height: 78 });
  page.drawText(safe(`Certificate ID: ${input.certificateCode}`), { x: 150, y: 104, size: 10, font: bold, color: NAVY });
  page.drawText(safe(`Issued: ${input.issueDate}`), { x: 150, y: 89, size: 9, font: regular, color: GREY });
  page.drawText(safe(`Verify: ${input.verifyUrl}`), { x: 150, y: 74, size: 8, font: regular, color: GREY });
  return doc.save();
}
