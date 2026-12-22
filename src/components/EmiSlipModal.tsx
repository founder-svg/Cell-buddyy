import React from 'react';
import { X, Printer, Download, CheckCircle2 } from 'lucide-react';
import { EmiPlan, EmiInstallment, StoreProfile } from '../types';
import { formatINR } from '../utils/gstCalculator';
import { cellBuddyPdf } from '../utils/pdfGenerator';
import { WIXFOX_BRAND } from '../utils/wixfoxPitch';
import cellBuddyyLogo from '../assets/cell-buddyy-logo.jpg';
import wixfoxLogo from '../assets/wixfox-logo.png';

interface EmiSlipModalProps {
  plan: EmiPlan | null;
  installment: EmiInstallment | null;
  store: StoreProfile;
  onClose: () => void;
}

export const EmiSlipModal: React.FC<EmiSlipModalProps> = ({ plan, installment, store, onClose }) => {
  if (!plan || !installment) return null;

  const handleDownloadPdf = () => {
    const { blob, fileName } = cellBuddyPdf.generateEmiSlipPdfBlob(plan, installment, store);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
        <div className="no-print bg-[#081833] text-white px-4 py-3 flex items-center justify-between">
          <span className="font-bold text-sm">EMI Payment Slip · {installment.receiptNo || `EMI #${installment.installmentNo}`}</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              PDF
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 bg-[#0066FF] hover:bg-blue-600 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button onClick={onClose} className="p-1 text-slate-300 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 text-xs text-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b-2 border-[#081833] pb-3">
            <div className="flex items-center gap-2.5">
              <img src={cellBuddyyLogo} alt="Cell Buddyy" className="w-11 h-11 rounded-lg object-contain border p-0.5" />
              <div>
                <h3 className="font-black text-base text-[#081833]">{store.name}</h3>
                <p className="text-[10px] text-slate-500">{store.phone} · {store.city}</p>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                <CheckCircle2 className="w-3 h-3" /> EMI PAID
              </span>
              <p className="font-mono font-bold text-[#0066FF] mt-1">{installment.receiptNo}</p>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Customer Name:</span>
              <span className="font-bold text-slate-900">{plan.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Mobile:</span>
              <span className="font-semibold">{plan.customerPhone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Loan / Bill Ref:</span>
              <span className="font-mono font-semibold">{plan.loanCode} ({plan.invoiceNumber})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Device & IMEI:</span>
              <span className="font-semibold">{plan.deviceModel} · {plan.imei1}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Installment No:</span>
              <span className="font-bold">#{installment.installmentNo} of {plan.tenureMonths}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Mode / Ref:</span>
              <span className="font-semibold">{installment.paymentMode} ({installment.transactionRef})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Paid Date:</span>
              <span className="font-semibold">{installment.paidDate}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-black text-[#081833]">
              <span>Amount Received:</span>
              <span className="text-emerald-700">{formatINR(installment.amount)}</span>
            </div>
          </div>

          {/* WixFox Footer Branding */}
          <div className="pt-2 border-t border-teal-200 flex items-center justify-between gap-2 text-[9px] text-slate-500">
            <div className="flex items-center gap-1.5">
              <img src={wixfoxLogo} alt="WixFox" className="w-4 h-4 rounded object-contain" />
              <span>
                Powered by <strong className="text-[#0066FF]">{WIXFOX_BRAND.name}</strong>
              </span>
            </div>
            <span>{WIXFOX_BRAND.website} · {WIXFOX_BRAND.phone}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
