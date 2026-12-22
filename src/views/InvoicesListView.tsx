import React, { useState } from 'react';
import { FileText, Printer, Search } from 'lucide-react';
import { Invoice } from '../types';
import { formatINR } from '../utils/gstCalculator';

interface InvoicesListViewProps {
  invoices: Invoice[];
  onPreviewInvoice: (inv: Invoice) => void;
}

export const InvoicesListView: React.FC<InvoicesListViewProps> = ({ invoices, onPreviewInvoice }) => {
  const [filterMode, setFilterMode] = useState<'ALL' | 'GST' | 'NON_GST'>('ALL');
  const [search, setSearch] = useState('');

  const filtered = invoices.filter((inv) => {
    const matchesMode = filterMode === 'ALL' || inv.billingMode === filterMode;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q) ||
      inv.customerPhone.includes(q);
    return matchesMode && matchesSearch;
  });

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#081833] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#0066FF]" />
            All Bills & Invoices
          </h1>
          <p className="text-xs text-slate-500">View, filter, print & WhatsApp-share GST and Non-GST bills.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search bill no / customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs w-52"
            />
          </div>
          {(['ALL', 'GST', 'NON_GST'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setFilterMode(m)}
              className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                filterMode === m ? 'bg-[#081833] text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {m === 'ALL' ? 'All' : m === 'GST' ? 'GST Only' : 'Non-GST Only'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold">
            <tr>
              <th className="py-3 px-4">Bill No & Date</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Device / IMEI</th>
              <th className="py-3 px-4 text-right">GST</th>
              <th className="py-3 px-4 text-right">Grand Total</th>
              <th className="py-3 px-4 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((inv) => (
              <tr key={inv.id} className="hover:bg-slate-50">
                <td className="py-3 px-4">
                  <p className="font-mono font-bold text-[#0066FF]">{inv.invoiceNumber}</p>
                  <p className="text-[11px] text-slate-500">{inv.date}</p>
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      inv.billingMode === 'GST'
                        ? 'bg-blue-100 text-[#0066FF]'
                        : 'bg-orange-100 text-[#FF6B4A]'
                    }`}
                  >
                    {inv.billingMode === 'GST' ? 'GST Invoice' : 'Non-GST'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <p className="font-bold text-[#081833]">{inv.customerName}</p>
                  <p className="text-[11px] text-slate-500">{inv.customerPhone}</p>
                </td>
                <td className="py-3 px-4">
                  <p className="font-medium text-slate-800">{inv.items[0]?.productName}</p>
                  {inv.items[0]?.imei1 && (
                    <p className="text-[10px] font-mono text-slate-500">IMEI: {inv.items[0].imei1}</p>
                  )}
                </td>
                <td className="py-3 px-4 text-right font-medium text-slate-600">{formatINR(inv.totalGst)}</td>
                <td className="py-3 px-4 text-right font-black text-[#081833]">{formatINR(inv.grandTotal)}</td>
                <td className="py-3 px-4 text-center">
                  <button
                    onClick={() => onPreviewInvoice(inv)}
                    className="inline-flex items-center gap-1 bg-[#081833] hover:bg-[#0066FF] text-white px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
