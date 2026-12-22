import { ExamRecord, ExamScoreEntry, SiteConfig } from '../types';

export interface ResultSheetPdfContext {
  exam: ExamRecord;
  siteConfig: SiteConfig;
  calculateGrade: (obtained: number, total: number) => { percent: number; grade: string; gpa: string };
}

function asciiSafe(input: string): string {
  return input
    .replace(/৳/g, 'BDT ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapePdfText(input: string): string {
  return asciiSafe(input)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates an A4 PDF (v1.4) for an Official Result Sheet directly in the browser.
 */
export function downloadResultSheetPdf(ctx: ResultSheetPdfContext): void {
  const { exam, siteConfig, calculateGrade } = ctx;
  const sortedScores: ExamScoreEntry[] = [...exam.scores].sort(
    (a, b) => b.obtainedMarks - a.obtainedMarks,
  );
  const addressLine = `${siteConfig.addressBuilding} (${siteConfig.addressFloor}), ${siteConfig.addressArea}`;

  const ops: string[] = [];

  // Outer card frame
  ops.push('0.82 0.87 0.94 RG 1 w 36 36 523 770 re S');

  // Header band
  ops.push('0.043 0.369 0.843 rg 36 720 523 86 re f');
  ops.push('0.961 0.620 0.043 rg 36 715 523 5 re f');

  ops.push('BT 1 1 1 rg /F2 18 Tf 54 776 Td (' + escapePdfText(siteConfig.centreName.toUpperCase()) + ') Tj ET');
  ops.push('BT 0.88 0.95 1 rg /F1 9.5 Tf 54 758 Td (' + escapePdfText(addressLine) + ') Tj ET');
  ops.push(
    'BT 0.88 0.95 1 rg /F1 9.5 Tf 54 743 Td (' +
      escapePdfText(`Official WhatsApp: ${siteConfig.officialWhatsapp}  |  Exam Date: ${exam.examDate}`) +
      ') Tj ET',
  );

  // Badge
  ops.push('1 1 1 rg 394 748 148 40 re f');
  ops.push('BT 0.043 0.369 0.843 rg /F2 9.5 Tf 406 772 Td (OFFICIAL RESULT SHEET) Tj ET');
  ops.push(
    'BT 0.059 0.090 0.165 rg /F2 9.5 Tf 406 756 Td (' +
      escapePdfText(exam.batchName) +
      ') Tj ET',
  );

  // Exam title & metadata
  ops.push('BT 0.059 0.090 0.165 rg /F2 13 Tf 54 688 Td (' + escapePdfText(exam.title) + ') Tj ET');
  ops.push(
    'BT 0.35 0.42 0.52 rg /F1 9.5 Tf 54 672 Td (' +
      escapePdfText(
        `Batch: ${exam.batchName}  |  Subject: ${exam.subject}  |  Total: ${exam.totalMarks}  |  Pass: ${exam.passMarks}`,
      ) +
      ') Tj ET',
  );

  // Table header
  let y = 650;
  ops.push(`0.93 0.96 0.99 rg 54 ${y - 22} 487 22 re f`);
  ops.push(`0.75 0.82 0.91 RG 0.8 w 54 ${y - 22} 487 22 re S`);
  ops.push(`BT 0.06 0.12 0.25 rg /F2 8.5 Tf 62 ${y - 14} Td (MERIT) Tj ET`);
  ops.push(`BT 0.06 0.12 0.25 rg /F2 8.5 Tf 105 ${y - 14} Td (STUDENT ID) Tj ET`);
  ops.push(`BT 0.06 0.12 0.25 rg /F2 8.5 Tf 192 ${y - 14} Td (STUDENT NAME) Tj ET`);
  ops.push(`BT 0.06 0.12 0.25 rg /F2 8.5 Tf 355 ${y - 14} Td (MARKS) Tj ET`);
  ops.push(`BT 0.06 0.12 0.25 rg /F2 8.5 Tf 420 ${y - 14} Td (%) Tj ET`);
  ops.push(`BT 0.06 0.12 0.25 rg /F2 8.5 Tf 462 ${y - 14} Td (GRADE / GPA) Tj ET`);
  y -= 22;

  const maxRows = 20;
  sortedScores.slice(0, maxRows).forEach((sc, idx) => {
    const g = calculateGrade(sc.obtainedMarks, exam.totalMarks);
    if (idx % 2 === 1) {
      ops.push(`0.98 0.99 1 rg 54 ${y - 22} 487 22 re f`);
    }
    ops.push(`0.88 0.91 0.95 RG 0.5 w 54 ${y - 22} 487 22 re S`);
    ops.push(`BT 0.12 0.16 0.23 rg /F2 9 Tf 62 ${y - 14} Td (#${idx + 1}) Tj ET`);
    ops.push(`BT 0.25 0.31 0.40 rg /F1 8.5 Tf 105 ${y - 14} Td (` + escapePdfText(sc.studentCode) + ') Tj ET');
    ops.push(`BT 0.06 0.09 0.16 rg /F2 9 Tf 192 ${y - 14} Td (` + escapePdfText(sc.studentName.slice(0, 26)) + ') Tj ET');
    ops.push(
      `BT 0.06 0.09 0.16 rg /F2 9 Tf 355 ${y - 14} Td (` +
        escapePdfText(`${sc.obtainedMarks}/${exam.totalMarks}`) +
        ') Tj ET',
    );
    ops.push(`BT 0.20 0.25 0.33 rg /F1 9 Tf 420 ${y - 14} Td (${g.percent}%) Tj ET`);
    ops.push(
      `BT 0.043 0.369 0.843 rg /F2 9 Tf 462 ${y - 14} Td (` +
        escapePdfText(`${g.grade} (${g.gpa})`) +
        ') Tj ET',
    );
    y -= 22;
  });

  // Footer signature
  ops.push('0.85 0.89 0.95 RG 0.7 w 54 132 487 0 re S');
  ops.push(
    'BT 0.39 0.45 0.55 rg /F1 8.5 Tf 54 112 Td (' +
      escapePdfText(`Issued by ${siteConfig.centreName} · ${siteConfig.ownerName} (${siteConfig.ownerQualification})`) +
      ') Tj ET',
  );
  ops.push('0.12 0.16 0.23 RG 1 w 365 96 170 0 re S');
  ops.push('BT 0.06 0.09 0.16 rg /F2 9.5 Tf 365 80 Td (' + escapePdfText(siteConfig.ownerName) + ') Tj ET');
  ops.push('BT 0.043 0.369 0.843 rg /F1 8.5 Tf 365 68 Td (Director Signature) Tj ET');

  const streamContent = ops.join('\n');
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeTitle = exam.title.replace(/[^a-zA-Z0-9_-]/g, '_');
  a.href = url;
  a.download = `The_English_Nest_Result_Sheet_${safeTitle}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
