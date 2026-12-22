import React, { useState, useEffect } from 'react';
import { X, Send, Download, CheckCircle2, FileText, Phone } from 'lucide-react';
import { Invoice, StoreProfile } from '../types';
import { cellBuddyPdf } from '../utils/pdfGenerator';
import { formatINR } from '../utils/gstCalculator';
import { WIXFOX_BRAND } from '../utils/wixfoxPitch';

interface WhatsAppPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice;
  store: StoreProfile;
}

export const WhatsAppPdfModal: React.FC<WhatsAppPdfModalProps> = ({
  isOpen,
  onClose,
  invoice,
  store
}) => {
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<'' | 'shared' | 'downloaded'>('');

  useEffect(() => {
    if (isOpen) {
      setPhone((invoice.customerPhone || '').replace(/[^\d+]/g, ''));
      setStatus('');
    }
  }, [isOpen, invoice]);

  if (!isOpen) return null;

  const { blob, sizeKB, fileName } = cellBuddyPdf.generateInvoicePdfBlob(invoice, store);

  const captionText = `Hello ${invoice.customerName},\nPlease find attached your official *${invoice.type}* PDF from *${store.name}*.\n\nBill No: *${invoice.invoiceNumber}*\nTotal: *${formatINR(invoice.grandTotal)}* | Paid: ${formatINR(invoice.amountPaid)}\n\nSoftware by ${WIXFOX_BRAND.name} (${WIXFOX_BRAND.website})`;

  const getWaPhone = () => {
    let clean = phone.replace(/\D/g, '');
    if (clean.startsWith('0') && clean.length === 11) clean = clean.slice(1);
    if (clean.length === 10) clean = '91' + clean;
    return clean;
  };

  const handleSendPdfToWhatsApp = async () => {
    const pdfFile = new File([blob], fileName, { type: 'application/pdf' });

    // Primary: Native Share Sheet (sends actual PDF file directly to WhatsApp on mobile & Windows)
    if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
      try {
        await navigator.share({
          title: fileName,
          text: captionText,
          files: [pdfFile]
        });
        setStatus('shared');
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    // Desktop Fallback: Download the actual .pdf file + open WhatsApp chat
    cellBuddyPdf.downloadInvoicePdf(invoice, store);
    const target = getWaPhone();
    const waUrl = target.length >= 10
      ? `https://wa.me/${target}?text=${encodeURIComponent(captionText)}`
      : `https://wa.me/?text=${encodeURIComponent(captionText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setStatus('downloaded');
  };

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className="bg-[#081833] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#00C8B8]" />
            <span className="font-bold text-sm">Send Bill PDF on WhatsApp</span>
          </div>
          <button onClick={onClose} className="text-slate-300 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between">
            <div>
              <p className="font-bold text-emerald-900">{fileName}</p>
              <p className="text-emerald-700 text-[11px]">Vector PDF Ready · {sizeKB} KB</p>
            </div>
            <button
              onClick={() => cellBuddyPdf.downloadInvoicePdf(invoice, store)}
              className="bg-white border border-emerald-300 text-emerald-800 px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Save PDF
            </button>
          </div>

          <div>
            <label className="block font-bold text-slate-600 mb-1 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-[#0066FF]" /> Customer WhatsApp Number
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-sm"
            />
          </div>

          {status === 'shared' && (
            <div className="bg-emerald-50 text-emerald-800 p-2.5 rounded-xl font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> PDF shared to WhatsApp!
            </div>
          )}
          {status === 'downloaded' && (
            <div className="bg-blue-50 text-blue-900 p-2.5 rounded-xl font-semibold">
              PDF downloaded to your device & WhatsApp opened — attach <strong>{fileName}</strong> from your Downloads folder!
            </div>
          )}

          <button
            onClick={handleSendPdfToWhatsApp}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3 rounded-xl flex items-center justify-center gap-2 text-sm cursor-pointer shadow"
          >
            <Send className="w-4 h-4" />
            Send PDF File on WhatsApp
          </button>
        </div>
      </div>
    </div>
  );
};
