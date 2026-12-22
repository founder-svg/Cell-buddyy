import React from 'react';
import {
  IndianRupee,
  Smartphone,
  CreditCard,
  Lock,
  AlertTriangle,
  FileText,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';
import { StockItem, Customer, Invoice, EmiPlan, PhoneLockDevice } from '../types';
import { formatINR } from '../utils/gstCalculator';

interface DashboardViewProps {
  stock: StockItem[];
  customers: Customer[];
  invoices: Invoice[];
  emiPlans: EmiPlan[];
  lockDevices: PhoneLockDevice[];
  onNavigate: (tab: string) => void;
  onPreviewInvoice: (inv: Invoice) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stock,
  customers,
  invoices,
  emiPlans,
  lockDevices,
  onNavigate,
  onPreviewInvoice
}) => {
  const totalSales = invoices.reduce((s, i) => s + i.grandTotal, 0);
  const inStockCount = stock.filter((s) => s.status === 'In Stock').length;
  const inStockValue = stock
    .filter((s) => s.status === 'In Stock')
    .reduce((s, i) => s + i.purchasePrice, 0);
  const overdueInstallments = emiPlans.reduce(
    (cnt, p) => cnt + p.installments.filter((i) => i.status === 'Overdue').length,
    0
  );
  const lockedCount = lockDevices.filter((d) => d.lockStatus === 'LOCKED').length;
  const autopayCount = emiPlans.filter((p) => p.autopayStatus === 'ACTIVE').length;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="cb-gradient-bg rounded-2xl p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#00C8B8]/20 text-[#00C8B8] text-xs font-bold border border-[#00C8B8]/30 mb-2">
            Cell Buddyy CRM · GST/Non-GST + EMI + Phone Lock Key
          </span>
          <h1 className="text-2xl font-black tracking-tight">Mobile Store Command Center</h1>
          <p className="text-slate-300 text-sm mt-1">
            Manage IMEI stock, GST & Non-GST billing, Customer Aadhaar/PAN KYC, EMI AutoPay & Remote Phone Lock Keys.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            onClick={() => onNavigate('new-bill')}
            className="bg-[#00C8B8] hover:bg-teal-400 text-[#081833] font-black px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 transition-all cursor-pointer shadow"
          >
            <FileText className="w-4 h-4" />
            New GST / Non-GST Bill
          </button>
          <button
            onClick={() => onNavigate('phone-lock')}
            className="bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 transition-all cursor-pointer"
          >
            <Lock className="w-4 h-4 text-[#FF6B4A]" />
            Phone Lock Keys ({lockDevices.length})
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Total Billing</span>
            <div className="p-2 rounded-xl bg-blue-50 text-[#0066FF]">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#081833] mt-2">{formatINR(totalSales)}</p>
          <p className="text-xs text-slate-500 mt-1">{invoices.length} invoices (GST + Non-GST)</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">IMEI Stock Available</span>
            <div className="p-2 rounded-xl bg-teal-50 text-[#00C8B8]">
              <Smartphone className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#081833] mt-2">{inStockCount} Units</p>
          <p className="text-xs text-slate-500 mt-1">Purchase Value: {formatINR(inStockValue)}</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Active EMI & AutoPay</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#081833] mt-2">{emiPlans.length} Loans</p>
          <p className="text-xs text-emerald-700 font-semibold mt-1">
            {autopayCount} AutoPay Active · {overdueInstallments} Overdue
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Phone Lock System</span>
            <div className="p-2 rounded-xl bg-orange-50 text-[#FF6B4A]">
              <Lock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#081833] mt-2">{lockDevices.length} Enrolled</p>
          <p className="text-xs text-[#FF6B4A] font-semibold mt-1">
            {lockedCount} Locked · {customers.length} KYC Customers
          </p>
        </div>
      </div>

      {/* Two-Column Quick Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Bills */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-[#081833]">Recent Bills (GST & Non-GST)</h2>
            <button
              onClick={() => onNavigate('invoices')}
              className="text-xs font-bold text-[#0066FF] hover:underline flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {invoices.slice(0, 5).map((inv) => (
              <div key={inv.id} className="px-5 py-3 flex items-center justify-between hover:bg-slate-50">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#081833]">{inv.customerName}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        inv.billingMode === 'GST'
                          ? 'bg-blue-100 text-[#0066FF]'
                          : 'bg-orange-100 text-[#FF6B4A]'
                      }`}
                    >
                      {inv.billingMode === 'GST' ? 'GST' : 'Non-GST'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono">
                    {inv.invoiceNumber} · {inv.date}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-black text-sm text-[#081833]">{formatINR(inv.grandTotal)}</p>
                  <button
                    onClick={() => onPreviewInvoice(inv)}
                    className="text-[11px] font-bold text-[#0066FF] hover:underline cursor-pointer"
                  >
                    Print / PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Phone Lock & Overdue Alerts */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-[#081833]">EMI Lock & Risk Monitor</h2>
            <button
              onClick={() => onNavigate('phone-lock')}
              className="text-xs font-bold text-[#0066FF] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Manage Keys <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {lockDevices.slice(0, 5).map((dev) => (
              <div key={dev.id} className="px-5 py-3 flex items-center justify-between hover:bg-slate-50">
                <div>
                  <p className="font-bold text-sm text-[#081833]">
                    {dev.customerName} — {dev.deviceBrand} {dev.deviceModel}
                  </p>
                  <p className="text-xs text-slate-500 font-mono">
                    IMEI: {dev.imei1} · Key: <strong className="text-[#0066FF]">{dev.lockKey}</strong>
                  </p>
                </div>
                <div>
                  {dev.lockStatus === 'LOCKED' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                      <Lock className="w-3 h-3" /> Locked
                    </span>
                  ) : dev.lockStatus === 'REMINDER_SENT' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                      <AlertTriangle className="w-3 h-3" /> Overdue Alert
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                      <CheckCircle2 className="w-3 h-3" /> Unlocked
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
