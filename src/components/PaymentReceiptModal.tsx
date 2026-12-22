import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  MapPin,
  Phone,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AdmissionFormSubmission, Batch, PaymentRecord, SiteConfig, Student } from '../types';
import { printPrintableElement } from '../utils/printHandler';
import {
  buildStandaloneReceiptHtml,
  downloadOfficialReceiptPdf,
  resolveImageToDataUrl,
} from '../utils/receiptPdf';

interface PaymentReceiptModalProps {
  payment: PaymentRecord;
  student?: Student;
  batch?: Batch;
  admissionForm?: AdmissionFormSubmission;
  siteConfig: SiteConfig;
  autoPrint?: boolean;
  onClose: () => void;
}

export const PaymentReceiptModal: React.FC<PaymentReceiptModalProps> = ({
  payment,
  student,
  batch,
  admissionForm,
  siteConfig,
  autoPrint = false,
  onClose,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [printBlockedNotice, setPrintBlockedNotice] = useState(false);
  const [savingPdf, setSavingPdf] = useState(false);
  const [pdfSavedMsg, setPdfSavedMsg] = useState(false);
  const [newTabUrl, setNewTabUrl] = useState('');

  // Pre-build standalone HTML Blob URL with inlined logo & signature for instant New Tab printing
  useEffect(() => {
    let active = true;
    const urlsToRevoke: string[] = [];

    const ctx = { payment, student, batch, admissionForm, siteConfig };
    const createBlobUrl = (html: string) => {
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      urlsToRevoke.push(url);
      return url;
    };

    // Immediately set a synchronous fallback URL using absolute asset paths
    const initialUrl = createBlobUrl(buildStandaloneReceiptHtml(ctx));
    setNewTabUrl(initialUrl);

    // Upgrade in background to inlined data URLs so the new tab works offline and with exact logo
    const logoPath = siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png';
    const sigPath = siteConfig.founderSignatureDataUrl || '';
    void Promise.all([
      resolveImageToDataUrl(logoPath),
      sigPath ? resolveImageToDataUrl(sigPath) : Promise.resolve(''),
    ]).then(([resolvedLogo, resolvedSig]) => {
      if (!active) return;
      const upgradedUrl = createBlobUrl(
        buildStandaloneReceiptHtml(ctx, resolvedLogo, resolvedSig),
      );
      setNewTabUrl(upgradedUrl);
    });

    return () => {
      active = false;
      urlsToRevoke.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [payment, student, batch, admissionForm, siteConfig]);

  const handlePrint = useCallback(() => {
    setPrintBlockedNotice(false);
    void printPrintableElement(sheetRef.current, {
      documentTitle: `Receipt-${payment.receiptNo}`,
      onBlocked: () => setPrintBlockedNotice(true),
    });
  }, [payment.receiptNo]);

  useEffect(() => {
    if (!autoPrint) return;
    let cancelled = false;
    const rafId = requestAnimationFrame(() => {
      if (cancelled) return;
      void printPrintableElement(sheetRef.current, {
        documentTitle: `Receipt-${payment.receiptNo}`,
        onBlocked: () => {
          if (!cancelled) setPrintBlockedNotice(true);
        },
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [autoPrint, payment.receiptNo]);

  const studentName = student?.name || payment.studentName;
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
  const fullAddress = `${siteConfig.addressBuilding} (${siteConfig.addressFloor}), ${siteConfig.addressArea}`;

  const logoSrc = siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png';
  const logoIsDataUrl = logoSrc.startsWith('data:');
  const sigSrc = siteConfig.founderSignatureDataUrl || '';
  const sigIsDataUrl = sigSrc.startsWith('data:');

  const handleSavePdf = async () => {
    if (savingPdf) return;
    setSavingPdf(true);
    setPdfSavedMsg(false);
    try {
      await downloadOfficialReceiptPdf({
        payment,
        student,
        batch,
        admissionForm,
        siteConfig,
        sourceElement: sheetRef.current,
      });
      setPdfSavedMsg(true);
      setTimeout(() => setPdfSavedMsg(false), 2800);
    } finally {
      setSavingPdf(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-pop w-full max-w-3xl my-auto space-y-3"
      >
        {/* Action Bar (hidden during print) */}
        <div className="no-print bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              PAID &amp; CONFIRMED
            </span>
            <span className="font-mono-tabular text-xs font-bold text-slate-700">
              {payment.receiptNo}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              PRINT RECEIPT
            </button>
            <button
              type="button"
              onClick={() => void handleSavePdf()}
              disabled={savingPdf}
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-70 text-white text-xs font-bold shadow-xs"
            >
              {savingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {savingPdf ? 'SAVING PDF...' : pdfSavedMsg ? 'PDF DOWNLOADED' : 'SAVE AS PDF'}
            </button>
            {newTabUrl && (
              <a
                href={newTabUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold shadow-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Receipt in New Tab
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt modal"
              className="w-8 h-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {printBlockedNotice && (
          <div className="no-print bg-amber-50 border border-amber-300 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950 shadow-sm">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Print dialog was blocked or unavailable in this preview frame.</p>
                <p className="text-amber-800 mt-0.5">
                  Click <strong>Retry Print</strong>, use <strong>Open Receipt in New Tab</strong> to print outside this frame, or click <strong>Save as PDF</strong>.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrint}
                className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold"
              >
                Retry Print
              </button>
              {newTabUrl && (
                <a
                  href={newTabUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-blue-300 hover:bg-blue-50 text-blue-800 font-bold"
                >
                  <ExternalLink className="w-3 h-3" />
                  Open in New Tab
                </a>
              )}
              <button
                type="button"
                onClick={() => void handleSavePdf()}
                disabled={savingPdf}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-70 text-white font-bold"
              >
                {savingPdf ? 'Saving...' : 'Save as PDF'}
              </button>
            </div>
          </div>
        )}

        {/* Printable Official Payment Receipt Sheet */}
        <div
          ref={sheetRef}
          id="official-payment-receipt-sheet"
          className="receipt-exact-colors bg-white border border-blue-200 rounded-2xl overflow-hidden shadow-2xl"
        >
          {/* Branded Header */}
          <div className="receipt-exact-colors bg-gradient-to-r from-blue-800 via-blue-700 to-sky-600 text-white px-6 sm:px-8 py-6 border-b-4 border-amber-400">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  data-receipt-img="logo"
                  src={logoSrc}
                  alt={siteConfig.centreName}
                  crossOrigin={logoIsDataUrl ? undefined : 'anonymous'}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  className="w-16 h-16 rounded-full object-cover bg-white border-2 border-amber-300 shrink-0"
                />
                <div>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight uppercase">
                    {siteConfig.centreName}
                  </h2>
                  <p className="text-xs text-blue-100 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{fullAddress}</span>
                  </p>
                  <p className="text-xs text-blue-100 font-mono-tabular flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3 shrink-0" />
                    <span>Official WhatsApp: {siteConfig.officialWhatsapp}</span>
                  </p>
                </div>
              </div>

              <div className="receipt-exact-colors bg-white text-slate-900 rounded-xl px-4 py-2.5 text-left sm:text-right shrink-0 shadow-xs border border-blue-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  Official Payment Receipt
                </p>
                <p className="font-mono-tabular text-base font-extrabold text-slate-900 mt-0.5">
                  {payment.receiptNo}
                </p>
                <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-emerald-700">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  PAID &amp; CONFIRMED
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Student & Saved Admission Details Grid */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700 border-b border-slate-200 pb-1.5 mb-3">
                Student &amp; Admission Profile
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Student Name</p>
                  <p className="font-bold text-slate-900">{studentName}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Student ID</p>
                  <p className="font-mono-tabular font-bold text-blue-800">{studentCode}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Class / Program</p>
                  <p className="font-semibold text-slate-900">{classLabel}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Batch</p>
                  <p className="font-semibold text-slate-900">{batchName}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">School / College</p>
                  <p className="font-semibold text-slate-900">{schoolOrCollege}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Guardian &amp; Mobile</p>
                  <p className="font-semibold text-slate-900">
                    {guardianName} · <span className="font-mono-tabular">{mobile}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Breakdown Table */}
            <div className="receipt-exact-colors rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                    <th className="py-2.5 px-4">Fee &amp; Transaction Summary</th>
                    <th className="py-2.5 px-4 text-right">Details / Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 px-4 text-slate-600">Billing Month</td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                      {payment.month} {payment.year}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-slate-600">Payment Date</td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                      {payment.paidAt}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-slate-600">Payment Method</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-slate-900">
                      {payment.method}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-slate-600">Monthly Fee</td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                      ৳{monthlyFee.toLocaleString()}
                    </td>
                  </tr>
                  {(payment.discount || 0) > 0 && (
                    <tr>
                      <td className="py-2.5 px-4 text-slate-600">Discount / Concession</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-amber-700">
                        − ৳{payment.discount.toLocaleString()}
                      </td>
                    </tr>
                  )}
                  <tr className="bg-emerald-50/70">
                    <td className="py-3 px-4 font-bold text-emerald-950">Paid Amount</td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-lg font-extrabold text-emerald-800">
                      ৳{payment.amount.toLocaleString()}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-slate-600">Receipt No. &amp; Status</td>
                    <td className="py-2.5 px-4 text-right">
                      <span className="font-mono-tabular font-bold text-blue-800 mr-2">
                        {payment.receiptNo}
                      </span>
                      <span className="receipt-exact-colors inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold">
                        PAID &amp; CONFIRMED
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {payment.note && (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
                <strong className="text-slate-800">Remarks:</strong> {payment.note}
              </p>
            )}

            {/* Authorized Signature Footer */}
            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="text-xs text-slate-500 space-y-1">
                <p className="font-semibold text-slate-700">
                  {siteConfig.centreName} · Official Tuition Receipt
                </p>
                <p>
                  {fullAddress}
                </p>
                <p className="font-mono-tabular">
                  WhatsApp Support: {siteConfig.officialWhatsapp}
                </p>
              </div>

              <div className="text-center w-56 sm:ml-auto">
                {sigSrc ? (
                  <img
                    data-receipt-img="signature"
                    src={sigSrc}
                    alt={`Authorized signature of ${siteConfig.ownerName}`}
                    crossOrigin={sigIsDataUrl ? undefined : 'anonymous'}
                    loading="eager"
                    className="max-h-12 mx-auto mb-1 object-contain"
                  />
                ) : (
                  <div className="h-8 flex items-end justify-center pb-1">
                    <span className="font-display italic text-base font-bold text-blue-950/80">
                      {siteConfig.ownerName}
                    </span>
                  </div>
                )}
                <div className="border-t-2 border-slate-800 pt-1.5">
                  <p className="text-xs font-extrabold text-slate-900">
                    {siteConfig.ownerName}
                  </p>
                  <p className="text-[11px] font-bold text-blue-800">
                    Director / Founder · {siteConfig.centreName}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Authorized Signature ({siteConfig.ownerQualification})
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
