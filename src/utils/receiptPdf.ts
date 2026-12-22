import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { AdmissionFormSubmission, Batch, PaymentRecord, SiteConfig, Student } from '../types';

export interface ReceiptDataContext {
  payment: PaymentRecord;
  student?: Student;
  batch?: Batch;
  admissionForm?: AdmissionFormSubmission;
  siteConfig: SiteConfig;
  /** Optional rendered receipt DOM element to snapshot with exact colors, fonts & logos */
  sourceElement?: HTMLElement | null;
}

const DEFAULT_LOGO_PATH = '/assets/aistudio/image_695a812f.png';

function toAbsoluteUrl(src: string): string {
  if (!src) return '';
  if (src.startsWith('data:') || src.startsWith('blob:')) return src;
  try {
    return new URL(src, window.location.href).href;
  } catch {
    return src;
  }
}

function escapeHtml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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
 * Resolves any image URL (local public asset or CORS-enabled remote image) into
 * an inline data URL so canvas snapshots and standalone new-tab receipts never
 * lose the logo or taint the canvas.
 */
export async function resolveImageToDataUrl(src: string): Promise<string> {
  if (!src) return '';
  if (src.startsWith('data:')) return src;

  const absUrl = toAbsoluteUrl(src);

  // Attempt 1: fetch -> FileReader data URL (works cleanly for same-origin assets & CORS images)
  try {
    const res = await fetch(absUrl, { mode: 'cors', credentials: 'same-origin' });
    if (res.ok) {
      const blob = await res.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
        reader.readAsDataURL(blob);
      });
      if (dataUrl.startsWith('data:')) return dataUrl;
    }
  } catch {
    // Fall through to canvas loader
  }

  // Attempt 2: Image with crossOrigin="anonymous" -> canvas PNG
  try {
    const dataUrl = await new Promise<string>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve(''), 2500);
      img.onload = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 256;
          canvas.height = img.naturalHeight || 256;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve('');
            return;
          }
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve('');
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve('');
      };
      img.src = absUrl;
    });
    if (dataUrl.startsWith('data:')) return dataUrl;
  } catch {
    // Fall through to original URL
  }

  return absUrl;
}

/**
 * Cover-crops a logo image into a crisp square data URL so circular logos render
 * with exact aspect ratio and zero stretching in html2canvas-pro snapshots.
 */
async function coverCropSquareDataUrl(src: string, size = 256): Promise<string> {
  if (!src) return '';
  return new Promise<string>((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    const timer = setTimeout(() => resolve(src), 2000);
    img.onload = () => {
      clearTimeout(timer);
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) {
          resolve(src);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        const side = Math.min(w, h);
        const sx = (w - side) / 2;
        const sy = (h - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(src);
    };
    img.src = src;
  });
}

async function waitForAllAssets(root: HTMLElement): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.catch(() => undefined),
      new Promise<void>((resolve) => setTimeout(resolve, 1500)),
    ]);
  }

  const imgs = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      if (!img.complete) {
        await Promise.race([
          new Promise<void>((resolve) => {
            const done = () => {
              img.removeEventListener('load', done);
              img.removeEventListener('error', done);
              resolve();
            };
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
          }),
          new Promise<void>((resolve) => setTimeout(resolve, 2500)),
        ]);
      }
      if (typeof img.decode === 'function') {
        await Promise.race([
          img.decode().catch(() => undefined),
          new Promise<void>((resolve) => setTimeout(resolve, 600)),
        ]);
      }
    }),
  );

  // Two animation frames so webfonts and layout fully stabilize before rasterization
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

function getReceiptDisplayFields(ctx: ReceiptDataContext) {
  const { payment, student, batch, admissionForm, siteConfig } = ctx;
  const studentName = student?.name || payment.studentName || 'Student';
  const studentCode = student?.studentCode || '—';
  const classLabel =
    student?.classLevel ||
    batch?.classLabel ||
    admissionForm?.classOrCourse ||
    payment.batchName;
  const batchName = payment.batchName || student?.batchName || '—';
  const schoolOrCollege =
    student?.schoolOrCollege || admissionForm?.schoolOrCollege || '—';
  const guardianName = student?.guardianName || admissionForm?.fathersName || '—';
  const mobile = student?.mobile || admissionForm?.mobileNo || '—';
  const monthlyFee = student?.monthlyFee ?? payment.amount + (payment.discount || 0);
  const discount = payment.discount || 0;
  const paidAmount = payment.amount;
  const fullAddress = `${siteConfig.addressBuilding} (${siteConfig.addressFloor}), ${siteConfig.addressArea}`;

  return {
    studentName,
    studentCode,
    classLabel,
    batchName,
    schoolOrCollege,
    guardianName,
    mobile,
    monthlyFee,
    discount,
    paidAmount,
    fullAddress,
    rawLogoUrl: siteConfig.logoUrl || DEFAULT_LOGO_PATH,
    rawSignatureUrl: siteConfig.founderSignatureDataUrl || '',
  };
}

/**
 * Generates a fully self-contained printable HTML document for opening the official
 * receipt in a dedicated browser tab outside any sandboxed preview iframe.
 */
export function buildStandaloneReceiptHtml(
  ctx: ReceiptDataContext,
  resolvedLogoUrl?: string,
  resolvedSignatureUrl?: string,
): string {
  const { payment, siteConfig } = ctx;
  const fields = getReceiptDisplayFields(ctx);
  const logoSrc = resolvedLogoUrl || toAbsoluteUrl(fields.rawLogoUrl);
  const sigSrc = resolvedSignatureUrl ?? (fields.rawSignatureUrl ? toAbsoluteUrl(fields.rawSignatureUrl) : '');
  const safeTitle = escapeHtml(`Receipt ${payment.receiptNo} — ${siteConfig.centreName}`);

  const discountRow =
    fields.discount > 0
      ? `
        <tr>
          <td class="label-cell">Discount / Concession</td>
          <td class="val-cell mono amber">&minus; &#2547;${escapeHtml(fields.discount.toLocaleString())}</td>
        </tr>`
      : '';

  const noteBlock = payment.note
    ? `<p class="remarks"><strong>Remarks:</strong> ${escapeHtml(payment.note)}</p>`
    : '';

  const signatureBlock = sigSrc
    ? `<img src="${escapeHtml(sigSrc)}" alt="Authorized signature of ${escapeHtml(siteConfig.ownerName)}" class="sig-img" />`
    : `<div class="sig-script">${escapeHtml(siteConfig.ownerName)}</div>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Outfit:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #f1f5f9;
      color: #0f172a;
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .page-shell {
      max-width: 820px;
      margin: 24px auto;
      padding: 0 16px 36px;
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 12px 16px;
      margin-bottom: 14px;
      box-shadow: 0 8px 24px -12px rgba(15, 23, 42, 0.16);
    }
    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .status-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 8px;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #065f46;
      font-size: 12px;
      font-weight: 700;
    }
    .receipt-code {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      font-weight: 700;
      color: #334155;
    }
    .toolbar-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: none;
      border-radius: 10px;
      padding: 9px 15px;
      font-size: 12px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
    }
    .btn-print {
      background: #1d4ed8;
      color: #ffffff;
    }
    .btn-print:hover {
      background: #1e40af;
    }
    .btn-pdf {
      background: #f59e0b;
      color: #ffffff;
    }
    .btn-pdf:hover {
      background: #d97706;
    }
    .btn-close {
      background: #f8fafc;
      color: #334155;
      border: 1px solid #cbd5e1;
    }
    .receipt-card {
      background: #ffffff;
      border: 1px solid #bfdbfe;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 45px -20px rgba(15, 23, 42, 0.25);
    }
    .receipt-header {
      background: linear-gradient(90deg, #1e40af 0%, #1d4ed8 52%, #0284c7 100%);
      color: #ffffff;
      padding: 24px 32px;
      border-bottom: 4px solid #fbbf24;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand-group {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .logo-img {
      width: 64px;
      height: 64px;
      border-radius: 9999px;
      object-fit: cover;
      background: #ffffff;
      border: 2px solid #fcd34d;
      flex-shrink: 0;
    }
    .centre-title {
      margin: 0;
      font-family: 'Outfit', sans-serif;
      font-size: 24px;
      font-weight: 800;
      letter-spacing: -0.02em;
      text-transform: uppercase;
      line-height: 1.15;
    }
    .header-meta {
      margin: 4px 0 0;
      font-size: 12px;
      color: #dbeafe;
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .mono {
      font-family: 'JetBrains Mono', monospace;
      font-variant-numeric: tabular-nums;
    }
    .header-badge {
      background: #ffffff;
      color: #0f172a;
      border-radius: 12px;
      padding: 10px 16px;
      text-align: right;
      flex-shrink: 0;
    }
    .header-badge-label {
      margin: 0;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #1d4ed8;
    }
    .header-badge-no {
      margin: 2px 0 0;
      font-size: 16px;
      font-weight: 800;
      color: #0f172a;
    }
    .header-badge-status {
      margin-top: 4px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      font-weight: 700;
      color: #047857;
    }
    .receipt-body {
      padding: 24px 32px 28px;
    }
    .section-title {
      margin: 0 0 12px;
      padding-bottom: 6px;
      border-bottom: 1px solid #e2e8f0;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #1d4ed8;
    }
    .profile-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px 24px;
      margin-bottom: 24px;
    }
    .field-label {
      margin: 0;
      font-size: 11px;
      font-weight: 600;
      color: #64748b;
    }
    .field-val {
      margin: 2px 0 0;
      font-size: 13.5px;
      font-weight: 700;
      color: #0f172a;
      word-break: break-word;
    }
    .field-val.blue {
      color: #1e40af;
    }
    .table-wrap {
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      overflow: hidden;
      margin-bottom: 20px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13.5px;
    }
    thead tr {
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      font-size: 12px;
      font-weight: 700;
      color: #475569;
    }
    th, td {
      padding: 10px 16px;
      text-align: left;
    }
    th:last-child, td:last-child {
      text-align: right;
    }
    tbody tr + tr {
      border-top: 1px solid #f1f5f9;
    }
    .label-cell {
      color: #475569;
    }
    .val-cell {
      font-weight: 700;
      color: #0f172a;
    }
    .val-cell.amber {
      color: #b45309;
    }
    .paid-row {
      background: #ecfdf5;
    }
    .paid-row .label-cell {
      color: #064e3b;
      font-weight: 700;
    }
    .paid-amount {
      font-size: 18px;
      font-weight: 800;
      color: #065f46;
    }
    .pill-confirmed {
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border-radius: 6px;
      background: #d1fae5;
      color: #065f46;
      font-size: 11px;
      font-weight: 700;
      margin-left: 8px;
    }
    .remarks {
      margin: 0 0 20px;
      padding: 10px 14px;
      border-radius: 10px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      font-size: 12px;
      color: #475569;
    }
    .remarks strong {
      color: #1e293b;
    }
    .footer {
      padding-top: 24px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 24px;
    }
    .footer-info {
      font-size: 12px;
      color: #64748b;
      line-height: 1.55;
    }
    .footer-info strong {
      color: #334155;
    }
    .sig-box {
      width: 224px;
      text-align: center;
      margin-left: auto;
    }
    .sig-img {
      max-height: 48px;
      max-width: 180px;
      margin: 0 auto 4px;
      display: block;
      object-fit: contain;
    }
    .sig-script {
      height: 32px;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding-bottom: 4px;
      font-family: 'Outfit', sans-serif;
      font-style: italic;
      font-size: 16px;
      font-weight: 700;
      color: rgba(23, 37, 84, 0.8);
    }
    .sig-line {
      border-top: 2px solid #1e293b;
      padding-top: 6px;
    }
    .sig-name {
      margin: 0;
      font-size: 12px;
      font-weight: 800;
      color: #0f172a;
    }
    .sig-role {
      margin: 2px 0 0;
      font-size: 11px;
      font-weight: 700;
      color: #1e40af;
    }
    .sig-qual {
      margin: 2px 0 0;
      font-size: 10px;
      color: #64748b;
    }
    @media print {
      @page {
        size: A4 portrait;
        margin: 8mm;
      }
      html, body {
        background: #ffffff !important;
      }
      .no-print {
        display: none !important;
      }
      .page-shell {
        max-width: 194mm;
        margin: 0 auto;
        padding: 0;
      }
      .receipt-card {
        box-shadow: none;
        border: 1px solid #bfdbfe;
      }
    }
  </style>
</head>
<body>
  <div class="page-shell">
    <div class="toolbar no-print">
      <div class="toolbar-left">
        <span class="status-chip">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
          PAID &amp; CONFIRMED
        </span>
        <span class="receipt-code">${escapeHtml(payment.receiptNo)}</span>
      </div>
      <div class="toolbar-actions">
        <button type="button" class="btn btn-print" onclick="window.print()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/></svg>
          PRINT RECEIPT
        </button>
        <button type="button" class="btn btn-pdf" onclick="window.print()">
          SAVE AS PDF (via Print)
        </button>
        <button type="button" class="btn btn-close" onclick="window.close()">
          Close Tab
        </button>
      </div>
    </div>

    <div class="receipt-card">
      <div class="receipt-header">
        <div class="brand-group">
          <img src="${escapeHtml(logoSrc)}" alt="${escapeHtml(siteConfig.centreName)}" class="logo-img" />
          <div>
            <h1 class="centre-title">${escapeHtml(siteConfig.centreName)}</h1>
            <p class="header-meta">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              <span>${escapeHtml(fields.fullAddress)}</span>
            </p>
            <p class="header-meta mono">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              <span>Official WhatsApp: ${escapeHtml(siteConfig.officialWhatsapp)}</span>
            </p>
          </div>
        </div>

        <div class="header-badge">
          <p class="header-badge-label">Official Payment Receipt</p>
          <p class="header-badge-no mono">${escapeHtml(payment.receiptNo)}</p>
          <span class="header-badge-status">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>
            PAID &amp; CONFIRMED
          </span>
        </div>
      </div>

      <div class="receipt-body">
        <p class="section-title">Student &amp; Admission Profile</p>
        <div class="profile-grid">
          <div>
            <p class="field-label">Student Name</p>
            <p class="field-val">${escapeHtml(fields.studentName)}</p>
          </div>
          <div>
            <p class="field-label">Student ID</p>
            <p class="field-val blue mono">${escapeHtml(fields.studentCode)}</p>
          </div>
          <div>
            <p class="field-label">Class / Program</p>
            <p class="field-val">${escapeHtml(fields.classLabel)}</p>
          </div>
          <div>
            <p class="field-label">Batch</p>
            <p class="field-val">${escapeHtml(fields.batchName)}</p>
          </div>
          <div>
            <p class="field-label">School / College</p>
            <p class="field-val">${escapeHtml(fields.schoolOrCollege)}</p>
          </div>
          <div>
            <p class="field-label">Guardian &amp; Mobile</p>
            <p class="field-val">${escapeHtml(fields.guardianName)} &middot; <span class="mono">${escapeHtml(fields.mobile)}</span></p>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fee &amp; Transaction Summary</th>
                <th>Details / Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="label-cell">Billing Month</td>
                <td class="val-cell">${escapeHtml(payment.month)} ${escapeHtml(String(payment.year))}</td>
              </tr>
              <tr>
                <td class="label-cell">Payment Date</td>
                <td class="val-cell mono">${escapeHtml(payment.paidAt)}</td>
              </tr>
              <tr>
                <td class="label-cell">Payment Method</td>
                <td class="val-cell">${escapeHtml(payment.method)}</td>
              </tr>
              <tr>
                <td class="label-cell">Monthly Fee</td>
                <td class="val-cell mono">&#2547;${escapeHtml(fields.monthlyFee.toLocaleString())}</td>
              </tr>
              ${discountRow}
              <tr class="paid-row">
                <td class="label-cell">Paid Amount</td>
                <td class="paid-amount mono">&#2547;${escapeHtml(fields.paidAmount.toLocaleString())}</td>
              </tr>
              <tr>
                <td class="label-cell">Receipt No. &amp; Status</td>
                <td class="val-cell">
                  <span class="mono" style="color:#1e40af;">${escapeHtml(payment.receiptNo)}</span>
                  <span class="pill-confirmed">PAID &amp; CONFIRMED</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        ${noteBlock}

        <div class="footer">
          <div class="footer-info">
            <div><strong>${escapeHtml(siteConfig.centreName)} &middot; Official Tuition Receipt</strong></div>
            <div>${escapeHtml(fields.fullAddress)}</div>
            <div class="mono">WhatsApp Support: ${escapeHtml(siteConfig.officialWhatsapp)}</div>
          </div>

          <div class="sig-box">
            ${signatureBlock}
            <div class="sig-line">
              <p class="sig-name">${escapeHtml(siteConfig.ownerName)}</p>
              <p class="sig-role">Director / Founder &middot; ${escapeHtml(siteConfig.centreName)}</p>
              <p class="sig-qual">Authorized Signature (${escapeHtml(siteConfig.ownerQualification)})</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Fallback pure-TypeScript vector PDF 1.4 generator if raster snapshot fails.
 */
function downloadFallbackVectorPdf(ctx: ReceiptDataContext): void {
  const { payment, siteConfig } = ctx;
  const fields = getReceiptDisplayFields(ctx);
  const billingMonth = `${payment.month} ${payment.year}`;
  const guardianInfo = `${fields.guardianName} (${fields.mobile})`;
  const ops: string[] = [];

  ops.push('0.75 0.86 0.99 RG 1 w 36 36 523 770 re S');
  ops.push('0.114 0.306 0.847 rg 36 720 523 86 re f');
  ops.push('0.984 0.749 0.141 rg 36 715 523 5 re f');
  ops.push('BT 1 1 1 rg /F2 19 Tf 54 776 Td (' + escapePdfText(siteConfig.centreName.toUpperCase()) + ') Tj ET');
  ops.push('BT 0.86 0.92 1 rg /F1 9.5 Tf 54 758 Td (' + escapePdfText(fields.fullAddress) + ') Tj ET');
  ops.push(
    'BT 0.86 0.92 1 rg /F1 9.5 Tf 54 743 Td (' +
      escapePdfText(`Official WhatsApp: ${siteConfig.officialWhatsapp}  |  ${siteConfig.email}`) +
      ') Tj ET',
  );
  ops.push('1 1 1 rg 390 746 152 44 re f');
  ops.push('BT 0.114 0.306 0.847 rg /F2 8.5 Tf 401 774 Td (OFFICIAL PAYMENT RECEIPT) Tj ET');
  ops.push('BT 0.059 0.090 0.165 rg /F2 10.5 Tf 401 757 Td (' + escapePdfText(payment.receiptNo) + ') Tj ET');

  ops.push('0.925 0.992 0.961 rg 54 674 487 28 re f');
  ops.push('0.063 0.725 0.506 RG 0.8 w 54 674 487 28 re S');
  ops.push(
    'BT 0.024 0.373 0.275 rg /F2 10 Tf 68 684 Td (' +
      escapePdfText(`STATUS: PAID & CONFIRMED   |   RECEIPT NO: ${payment.receiptNo}   |   METHOD: ${payment.method.toUpperCase()}`) +
      ') Tj ET',
  );

  ops.push('BT 0.114 0.306 0.847 rg /F2 10 Tf 54 648 Td (STUDENT & ADMISSION PROFILE) Tj ET');
  ops.push('0.85 0.89 0.95 RG 0.7 w 54 642 487 0 re S');

  const profileRows: Array<[string, string, string, string]> = [
    ['Student Name', fields.studentName, 'Student ID', fields.studentCode],
    ['Class / Level', fields.classLabel, 'Assigned Batch', fields.batchName],
    ['School / College', fields.schoolOrCollege, 'Guardian / Mobile', guardianInfo],
  ];
  let y = 620;
  profileRows.forEach(([l1, v1, l2, v2]) => {
    ops.push(`BT 0.39 0.45 0.55 rg /F1 8.5 Tf 54 ${y} Td (` + escapePdfText(l1) + ') Tj ET');
    ops.push(`BT 0.06 0.09 0.16 rg /F2 10 Tf 54 ${y - 13} Td (` + escapePdfText(v1.slice(0, 36)) + ') Tj ET');
    ops.push(`BT 0.39 0.45 0.55 rg /F1 8.5 Tf 315 ${y} Td (` + escapePdfText(l2) + ') Tj ET');
    ops.push(`BT 0.06 0.09 0.16 rg /F2 10 Tf 315 ${y - 13} Td (` + escapePdfText(v2.slice(0, 34)) + ') Tj ET');
    ops.push(`0.93 0.95 0.98 RG 0.5 w 54 ${y - 21} 487 0 re S`);
    y -= 38;
  });

  y -= 10;
  ops.push(`BT 0.114 0.306 0.847 rg /F2 10 Tf 54 ${y} Td (MONTHLY FEE & PAYMENT BREAKDOWN) Tj ET`);
  y -= 12;
  ops.push(`0.94 0.96 0.99 rg 54 ${y - 22} 487 22 re f`);
  ops.push(`0.82 0.87 0.94 RG 0.7 w 54 ${y - 22} 487 22 re S`);
  ops.push(`BT 0.12 0.16 0.23 rg /F2 9 Tf 64 ${y - 14} Td (DESCRIPTION) Tj ET`);
  ops.push(`BT 0.12 0.16 0.23 rg /F2 9 Tf 380 ${y - 14} Td (DETAILS / AMOUNT) Tj ET`);
  y -= 22;

  const feeRows: Array<[string, string, boolean?]> = [
    ['Billing Month', billingMonth],
    ['Payment Date', payment.paidAt],
    ['Payment Method', payment.method],
    ['Monthly Tuition Fee', `BDT ${fields.monthlyFee.toLocaleString()}`],
    ['Discount / Concession', fields.discount > 0 ? `BDT ${fields.discount.toLocaleString()}` : 'BDT 0'],
    ['Paid Amount (Confirmed)', `BDT ${fields.paidAmount.toLocaleString()}`, true],
    ['Payment Status', 'PAID & CONFIRMED', true],
  ];
  feeRows.forEach(([label, val, highlight]) => {
    if (highlight) ops.push(`0.94 0.99 0.96 rg 54 ${y - 24} 487 24 re f`);
    ops.push(`0.88 0.91 0.95 RG 0.5 w 54 ${y - 24} 487 24 re S`);
    ops.push(`BT ${highlight ? '0.02 0.37 0.27' : '0.20 0.25 0.33'} rg /F${highlight ? '2' : '1'} 9.5 Tf 64 ${y - 15} Td (` + escapePdfText(label) + ') Tj ET');
    ops.push(`BT ${highlight ? '0.02 0.37 0.27' : '0.06 0.09 0.16'} rg /F2 10 Tf 380 ${y - 15} Td (` + escapePdfText(val) + ') Tj ET');
    y -= 24;
  });

  if (payment.note) {
    y -= 18;
    ops.push(`BT 0.39 0.45 0.55 rg /F1 8.5 Tf 54 ${y} Td (` + escapePdfText(`Note: ${payment.note}`) + ') Tj ET');
  }

  ops.push('0.85 0.89 0.95 RG 0.7 w 54 148 487 0 re S');
  ops.push('BT 0.39 0.45 0.55 rg /F1 8.5 Tf 54 128 Td (' + escapePdfText(`${siteConfig.centreName} - Official Tuition Receipt`) + ') Tj ET');
  ops.push('BT 0.39 0.45 0.55 rg /F1 8.5 Tf 54 114 Td (' + escapePdfText(`Campus: ${fields.fullAddress}`) + ') Tj ET');
  ops.push('0.12 0.16 0.23 RG 1 w 355 104 176 0 re S');
  ops.push('BT 0.06 0.09 0.16 rg /F2 10 Tf 355 88 Td (' + escapePdfText(siteConfig.ownerName) + ') Tj ET');
  ops.push('BT 0.114 0.306 0.847 rg /F1 8.5 Tf 355 75 Td (' + escapePdfText(`Director / Founder - ${siteConfig.centreName}`) + ') Tj ET');
  ops.push('BT 0.39 0.45 0.55 rg /F1 8 Tf 355 63 Td (' + escapePdfText(siteConfig.ownerQualification) + ') Tj ET');

  const streamContent = ops.join('\n');
  const objects = [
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
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const cleanReceipt = payment.receiptNo.replace(/[^a-zA-Z0-9_-]/g, '_');
  a.href = url;
  a.download = `The_English_Nest_Receipt_${cleanReceipt}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Generates a high-DPI A4 PDF preserving exact royal blue gradient header,
 * amber/gold divider, emerald status badges, borders, webfonts, circular logo,
 * and authorized signature with zero clipping or blur.
 */
export async function downloadOfficialReceiptPdf(ctx: ReceiptDataContext): Promise<void> {
  const { payment, sourceElement } = ctx;
  const cleanReceipt = payment.receiptNo.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `The_English_Nest_Receipt_${cleanReceipt}.pdf`;

  if (!sourceElement) {
    downloadFallbackVectorPdf(ctx);
    return;
  }

  const fields = getReceiptDisplayFields(ctx);
  let offscreenHost: HTMLDivElement | null = null;

  try {
    // Pre-resolve logo (cover-cropped crisp square) & signature into inline data URLs
    const [rawLogoDataUrl, resolvedSigDataUrl] = await Promise.all([
      resolveImageToDataUrl(fields.rawLogoUrl),
      fields.rawSignatureUrl ? resolveImageToDataUrl(fields.rawSignatureUrl) : Promise.resolve(''),
    ]);
    const squareLogoDataUrl = rawLogoDataUrl
      ? await coverCropSquareDataUrl(rawLogoDataUrl, 256)
      : '';

    // Clone the rendered receipt into a clean fixed-width A4 offscreen host
    offscreenHost = document.createElement('div');
    offscreenHost.setAttribute('aria-hidden', 'true');
    offscreenHost.style.position = 'fixed';
    offscreenHost.style.left = '-12000px';
    offscreenHost.style.top = '0';
    offscreenHost.style.width = '794px';
    offscreenHost.style.background = '#ffffff';
    offscreenHost.style.padding = '0';
    offscreenHost.style.margin = '0';
    offscreenHost.style.zIndex = '-1';
    offscreenHost.style.pointerEvents = 'none';

    const clone = sourceElement.cloneNode(true) as HTMLElement;
    clone.id = 'receipt-pdf-snapshot-clone';
    clone.classList.add('receipt-exact-colors');
    clone.style.width = '794px';
    clone.style.maxWidth = '794px';
    clone.style.margin = '0';
    clone.style.boxShadow = 'none';
    clone.style.transform = 'none';
    clone.style.animation = 'none';
    clone.style.backgroundColor = '#ffffff';
    clone.style.setProperty('-webkit-print-color-adjust', 'exact', 'important');
    clone.style.setProperty('print-color-adjust', 'exact', 'important');

    // Replace logo & signature imgs inside clone with CORS-safe inline data URLs
    const logoImg = clone.querySelector('img[data-receipt-img="logo"]') as HTMLImageElement | null;
    if (logoImg && squareLogoDataUrl) {
      logoImg.removeAttribute('crossorigin');
      logoImg.src = squareLogoDataUrl;
    }

    const sigImg = clone.querySelector('img[data-receipt-img="signature"]') as HTMLImageElement | null;
    if (sigImg && resolvedSigDataUrl) {
      if (resolvedSigDataUrl.startsWith('data:')) {
        sigImg.removeAttribute('crossorigin');
      } else {
        sigImg.crossOrigin = 'anonymous';
      }
      sigImg.src = resolvedSigDataUrl;
    }

    offscreenHost.appendChild(clone);
    document.body.appendChild(offscreenHost);

    // Wait for fonts & every image inside clone to finish loading + decoding
    await waitForAllAssets(clone);

    const rect = clone.getBoundingClientRect();
    const targetWidth = Math.ceil(rect.width) || 794;
    const targetHeight = Math.ceil(rect.height);
    const scale = Math.max(2.5, Math.min(3, (window.devicePixelRatio || 2) * 1.25));

    const canvas = await html2canvas(clone, {
      scale,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      logging: false,
      width: targetWidth,
      height: targetHeight,
      windowWidth: 1080,
      windowHeight: Math.max(targetHeight + 120, 900),
      scrollX: 0,
      scrollY: 0,
      imageTimeout: 5000,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
    const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
    const marginX = 10;
    const marginY = 12;
    const maxW = pageWidth - marginX * 2;
    const maxH = pageHeight - marginY * 2;

    const aspect = canvas.width / canvas.height;
    let renderW = maxW;
    let renderH = renderW / aspect;

    if (renderH > maxH) {
      renderH = maxH;
      renderW = renderH * aspect;
    }

    const x = (pageWidth - renderW) / 2;
    const y = marginY;

    pdf.addImage(imgData, 'PNG', x, y, renderW, renderH, undefined, 'FAST');
    pdf.save(filename);
  } catch {
    // Graceful fallback ensures a valid PDF always downloads even in strict environments
    downloadFallbackVectorPdf(ctx);
  } finally {
    if (offscreenHost && offscreenHost.parentNode) {
      offscreenHost.parentNode.removeChild(offscreenHost);
    }
  }
}
