import React, { useState } from 'react';
import { X, Printer, Share2, Download } from 'lucide-react';
import { Invoice, StoreProfile } from '../types';
import { formatINR } from '../utils/gstCalculator';
import { cellBuddyPdf } from '../utils/pdfGenerator';
import { WhatsAppPdfModal } from './WhatsAppPdfModal';
import { WIXFOX_BRAND, getWixfoxWhatsAppLink } from '../utils/wixfoxPitch';
import cellBuddyyLogo from '../assets/cell-buddyy-logo.jpg';
import wixfoxLogo from '../assets/wixfox-logo.png';

interface InvoicePrintModalProps {
  invoice: Invoice | null;
  store: StoreProfile;
  onClose: () => void;
}

const amt = (v: unknown) => {
  const n = Number(v);
  return (Number.isFinite(n) ? n : 0).toFixed(2);
};

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({ invoice, store, onClose }) => {
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);

  if (!invoice) return null;

  const isNonGst = invoice.billingMode === 'NON_GST';

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    cellBuddyPdf.downloadInvoicePdf(invoice, store);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-auto overflow-hidden flex flex-col max-h-[95vh]">
        {/* Top Action Bar */}
        <div className="no-print bg-[#081833] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="font-bold text-sm">
              {isNonGst ? 'Non-GST Bill Preview' : 'GST Tax Invoice Preview'}: {invoice.invoiceNumber}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                isNonGst
                  ? 'bg-[#FF6B4A]/20 text-[#FF6B4A] border border-[#FF6B4A]/40'
                  : 'bg-[#00C8B8]/20 text-[#00C8B8] border border-[#00C8B8]/40'
              }`}
            >
              {isNonGst ? 'NON-GST CASH MEMO' : 'GST INVOICE'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
            <button
              onClick={() => setShowWhatsAppModal(true)}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Send PDF on WhatsApp</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-[#0066FF] hover:bg-blue-600 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button onClick={onClose} className="p-1.5 text-slate-300 hover:text-white rounded-lg cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document */}
        <div className="p-5 sm:p-8 overflow-y-auto text-slate-800 text-xs bg-white print:p-0">
          <div className="border border-slate-300 rounded-xl p-5 sm:p-6 print:border-none print:p-0">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-4 border-b-2 border-[#081833]">
              <div className="flex items-start gap-3.5">
                <img
                  src={cellBuddyyLogo}
                  alt="Cell Buddyy CRM"
                  className="w-16 h-16 rounded-xl object-contain border border-slate-200 bg-white p-1 shrink-0"
                />
                <div>
                  <h2 className="text-xl font-black text-[#081833] uppercase tracking-tight">{store.name}</h2>
                  <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full bg-[#0066FF]/10 text-[#0066FF] text-[10px] font-bold">
                    {store.tagline}
                  </span>
                  <p className="text-[11px] text-slate-600 mt-1.5 max-w-md">{store.address}</p>
                  <div className="flex flex-wrap gap-x-4 text-[11px] text-slate-700 font-medium mt-0.5">
                    <span>
                      <strong>Mo:</strong> {store.phone}
                    </span>
                    {!isNonGst && (
                      <span>
                        <strong>GSTIN:</strong> {store.gstin}
                      </span>
                    )}
                    <span>
                      <strong>State:</strong> {store.state} ({store.stateCode})
                    </span>
                  </div>
                </div>
              </div>

              <div className="sm:text-right space-y-1">
                <span
                  className={`inline-block text-white font-extrabold px-3 py-1 rounded text-xs tracking-wider uppercase ${
                    isNonGst ? 'bg-[#FF6B4A]' : 'bg-[#081833]'
                  }`}
                >
                  {invoice.type.toUpperCase()}
                </span>
                <p className="text-sm font-bold text-slate-900 mt-1">
                  Bill No: <span className="font-mono text-[#0066FF]">{invoice.invoiceNumber}</span>
                </p>
                <p className="text-[11px] text-slate-600">
                  Date: <span className="font-semibold">{invoice.date}</span>
                </p>
                <p className="text-[11px] text-slate-600">
                  Payment: <span className="font-semibold">{invoice.paymentMode}</span>
                </p>
              </div>
            </div>

            {/* Customer & KYC Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-slate-200">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">BILLED TO (CUSTOMER):</p>
                <p className="font-bold text-sm text-[#081833]">{invoice.customerName}</p>
                <p className="text-slate-600 text-[11px] mt-0.5">{invoice.customerAddress}</p>
                <p className="text-slate-700 text-[11px] mt-1">
                  <strong>Mobile:</strong> {invoice.customerPhone}
                </p>
                {invoice.customerGstin && !isNonGst && (
                  <p className="text-[#0066FF] text-[11px] font-semibold">
                    <strong>GSTIN:</strong> {invoice.customerGstin}
                  </p>
                )}
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  KYC & SUPPLY DETAILS:
                </p>
                <p className="text-slate-700 text-[11px]">
                  <strong>Aadhaar:</strong> <span className="font-mono">{invoice.customerAadhaar || 'N/A'}</span>
                </p>
                <p className="text-slate-700 text-[11px]">
                  <strong>PAN:</strong> <span className="font-mono">{invoice.customerPan || 'N/A'}</span>
                </p>
                <p className="text-slate-700 text-[11px] mt-1">
                  <strong>Billing Type:</strong>{' '}
                  {isNonGst
                    ? 'Non-GST Cash Memo (Without Tax)'
                    : invoice.isInterState
                      ? 'Inter-State GST (IGST)'
                      : 'Intra-State GST (CGST + SGST)'}
                </p>
              </div>
            </div>

            {/* Items Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#081833] text-white text-[11px] uppercase tracking-wider font-semibold">
                    <th className="py-2.5 px-3 rounded-l">#</th>
                    <th className="py-2.5 px-3">Device / Item & IMEI</th>
                    <th className="py-2.5 px-2">HSN</th>
                    <th className="py-2.5 px-2 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-right">Rate (₹)</th>
                    {!isNonGst && <th className="py-2.5 px-3 text-right">Taxable (₹)</th>}
                    {!isNonGst && <th className="py-2.5 px-2 text-center">GST</th>}
                    <th className="py-2.5 px-3 text-right rounded-r">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {invoice.items.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3 font-medium text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <p className="font-bold text-slate-900">{item.productName}</p>
                        {item.imei1 && (
                          <p className="text-[10px] font-mono text-slate-600 mt-0.5">
                            IMEI 1: {item.imei1}
                            {item.imei2 ? ` · IMEI 2: ${item.imei2}` : ''}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-[11px] text-slate-600">{item.hsnCode}</td>
                      <td className="py-2.5 px-2 text-center font-bold">{item.quantity}</td>
                      <td className="py-2.5 px-3 text-right">{amt(item.rate)}</td>
                      {!isNonGst && <td className="py-2.5 px-3 text-right">{amt(item.taxableAmount)}</td>}
                      {!isNonGst && <td className="py-2.5 px-2 text-center">{item.gstRate}%</td>}
                      <td className="py-2.5 px-3 text-right font-bold text-[#081833]">{amt(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals & Tax Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-200">
              <div className="space-y-3">
                {isNonGst ? (
                  <div className="bg-orange-50 p-2.5 rounded-lg border border-orange-200 text-[11px]">
                    <p className="font-bold text-[#FF6B4A]">Non-GST Bill / Cash Memo</p>
                    <p className="text-slate-700">Issued without GST tax calculation as per customer preference.</p>
                  </div>
                ) : (
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-[11px]">
                    <p className="font-bold text-slate-700 mb-1">GST Tax Breakup:</p>
                    {!invoice.isInterState ? (
                      <>
                        <div className="flex justify-between">
                          <span>CGST:</span>
                          <span className="font-medium">{formatINR(invoice.cgstTotal)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>SGST:</span>
                          <span className="font-medium">{formatINR(invoice.sgstTotal)}</span>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between">
                        <span>IGST:</span>
                        <span className="font-medium">{formatINR(invoice.igstTotal)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200 mt-1">
                      <span>Total GST:</span>
                      <span>{formatINR(invoice.totalGst)}</span>
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500">Amount in Words:</p>
                  <p className="font-semibold text-slate-900 italic text-[11px] bg-slate-50 p-2 rounded border border-slate-100">
                    {invoice.amountInWords}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-[12px] bg-slate-50 p-3 rounded-lg border border-slate-200">
                {!isNonGst && (
                  <>
                    <div className="flex justify-between text-slate-600">
                      <span>Taxable Total:</span>
                      <span className="font-medium">{formatINR(invoice.taxableTotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Total GST:</span>
                      <span className="font-medium">{formatINR(invoice.totalGst)}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between font-extrabold text-base text-[#081833] pt-2 border-t-2 border-slate-300">
                  <span>Grand Total:</span>
                  <span>{formatINR(invoice.grandTotal)}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 space-y-1">
                  <div className="flex justify-between text-emerald-700 font-semibold text-xs">
                    <span>Amount Paid / Down Payment:</span>
                    <span>{formatINR(invoice.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between text-[#FF6B4A] font-bold text-xs">
                    <span>Balance / EMI Financed:</span>
                    <span>{formatINR(invoice.amountDue)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bank & Signature */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-200 text-[10px] text-slate-600">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <p className="font-bold text-slate-800 uppercase mb-1">Bank & UPI Settlement:</p>
                <p>
                  Bank: <strong className="text-slate-900">{store.bankName}</strong> · A/C:{' '}
                  <strong className="font-mono text-slate-900">{store.accountNo}</strong>
                </p>
                <p>
                  IFSC: <strong className="font-mono text-slate-900">{store.ifsc}</strong> · UPI:{' '}
                  <strong className="font-mono text-[#0066FF]">{store.upiId}</strong>
                </p>
              </div>
              <div className="sm:text-right flex flex-col justify-between">
                <p className="text-slate-500">
                  1. Warranty as per brand service center terms. 2. Financed phones remain under EMI lock until NOC.
                </p>
                <div className="mt-4">
                  <p className="font-bold text-[#081833]">For, {store.name}</p>
                  <p className="text-slate-500 mt-4">Authorized Signatory</p>
                </div>
              </div>
            </div>

            {/* WixFox Digital Solutions Bottom Branding (Matching Maa Ashapura Enterprises) */}
            <div className="mt-4 pt-3 border-t border-teal-200">
              <div className="bg-slate-50 border border-teal-200/80 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={wixfoxLogo}
                    alt="WixFox Digital Solutions"
                    className="w-6 h-6 rounded object-contain shrink-0 bg-white border border-slate-200 p-0.5"
                  />
                  <p className="text-[9.5px] text-slate-600 leading-tight">
                    <strong className="uppercase tracking-wider text-[#0066FF]">{WIXFOX_BRAND.name}</strong>
                    {' · '}
                    <span className="font-semibold text-[#081833]">{WIXFOX_BRAND.headline}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-[9px]">
                  <span className="text-slate-500 hidden sm:inline">{WIXFOX_BRAND.website}</span>
                  <a
                    href={getWixfoxWhatsAppLink()}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded bg-[#081833] text-white font-bold hover:bg-[#0066FF] transition-colors whitespace-nowrap"
                  >
                    Get Software / Audit
                  </a>
                </div>
              </div>
              <p className="mt-1 text-center text-[8.5px] text-slate-400">
                Software by {WIXFOX_BRAND.name} · {WIXFOX_BRAND.location} · {WIXFOX_BRAND.phone} · {WIXFOX_BRAND.email}
              </p>
            </div>
          </div>
        </div>
      </div>

      <WhatsAppPdfModal
        isOpen={showWhatsAppModal}
        onClose={() => setShowWhatsAppModal(false)}
        invoice={invoice}
        store={store}
      />
    </div>
  );
};
