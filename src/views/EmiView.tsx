import React, { useState } from 'react';
import {
  CreditCard,
  Bell,
  Receipt,
  Repeat,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { EmiPlan, EmiInstallment, AutopayStatus, StoreProfile } from '../types';
import { formatINR } from '../utils/gstCalculator';

interface EmiViewProps {
  emiPlans: EmiPlan[];
  store: StoreProfile;
  onPayInstallment: (
    emiPlanId: string,
    installmentNo: number,
    mode: 'Cash' | 'UPI' | 'AutoPay',
    ref?: string
  ) => void;
  onToggleAutopay: (emiPlanId: string, status: AutopayStatus, handle?: string) => void;
  onOpenSlip: (plan: EmiPlan, inst: EmiInstallment) => void;
}

export const EmiView: React.FC<EmiViewProps> = ({
  emiPlans,
  store,
  onPayInstallment,
  onToggleAutopay,
  onOpenSlip
}) => {
  const [selectedPlanId, setSelectedPlanId] = useState<string>(emiPlans[0]?.id || '');

  const sendWhatsAppReminder = (plan: EmiPlan, inst: EmiInstallment) => {
    const msg = `Hello ${plan.customerName},\n*EMI Payment Reminder from ${store.name}*\n\nDevice: *${plan.deviceModel}* (IMEI: ${plan.imei1})\nInstallment #${inst.installmentNo} Due Date: *${inst.dueDate}*\nAmount Due: *${formatINR(inst.amount)}*\n\nPlease pay via UPI: *${store.upiId}* to avoid automatic Phone Lock.\nThank you!`;
    const phone = plan.customerPhone.replace(/\D/g, '');
    const target = phone.length === 10 ? `91${phone}` : phone;
    window.open(`https://wa.me/${target}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#081833] flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#0066FF]" />
            EMI Management, Reminders, Payment Slips & AUTOPAY
          </h1>
          <p className="text-xs text-slate-500">
            Send WhatsApp EMI reminders, manage UPI AutoPay mandates, collect installments & print EMI Payment Slips.
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {emiPlans.map((plan) => {
          const paidCount = plan.installments.filter((i) => i.status === 'Paid').length;
          const nextDue = plan.installments.find((i) => i.status !== 'Paid');
          const isExpanded = selectedPlanId === plan.id || emiPlans.length <= 3;

          return (
            <div key={plan.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Plan Header */}
              <div
                onClick={() => setSelectedPlanId(plan.id)}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50/70 border-b border-slate-200 cursor-pointer"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black bg-[#081833] text-white px-2.5 py-0.5 rounded">
                      {plan.loanCode}
                    </span>
                    <h3 className="font-black text-base text-[#081833]">{plan.customerName}</h3>
                    <span className="text-xs text-slate-500">({plan.customerPhone})</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Device: <strong>{plan.deviceModel}</strong> · IMEI:{' '}
                    <span className="font-mono">{plan.imei1}</span> · Bill: {plan.invoiceNumber}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* AUTOPAY Badge & Toggle */}
                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5">
                    <Repeat className="w-4 h-4 text-[#00C8B8]" />
                    <div className="text-xs">
                      <span className="text-slate-500 mr-1">AUTOPAY:</span>
                      <select
                        value={plan.autopayStatus}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onToggleAutopay(plan.id, e.target.value as AutopayStatus)}
                        className={`font-black bg-transparent focus:outline-none cursor-pointer ${
                          plan.autopayStatus === 'ACTIVE'
                            ? 'text-emerald-700'
                            : plan.autopayStatus === 'PENDING'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                        }`}
                      >
                        <option value="ACTIVE">ACTIVE ({plan.autopayUpiOrBank || 'UPI'})</option>
                        <option value="PENDING">PENDING MANDATE</option>
                        <option value="PAUSED">PAUSED</option>
                        <option value="NOT_ENROLLED">MANUAL</option>
                      </select>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-500">
                      Paid {paidCount}/{plan.tenureMonths} EMIs
                    </p>
                    <p className="text-sm font-black text-[#081833]">{formatINR(plan.monthlyEmi)} / mo</p>
                  </div>

                  {nextDue && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        sendWhatsAppReminder(plan, nextDue);
                      }}
                      className="bg-[#FF6B4A] hover:bg-orange-600 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5" /> Send EMI Reminder
                    </button>
                  )}
                </div>
              </div>

              {/* Installments Table */}
              {isExpanded && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-white border-b border-slate-200 text-slate-500 uppercase font-bold">
                      <tr>
                        <th className="py-2.5 px-4">EMI #</th>
                        <th className="py-2.5 px-4">Due Date</th>
                        <th className="py-2.5 px-4 text-right">Amount</th>
                        <th className="py-2.5 px-4 text-center">Status</th>
                        <th className="py-2.5 px-4">Payment Details</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {plan.installments.map((inst) => (
                        <tr key={inst.installmentNo} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-bold text-[#081833]">#{inst.installmentNo}</td>
                          <td className="py-2.5 px-4 font-mono">{inst.dueDate}</td>
                          <td className="py-2.5 px-4 text-right font-bold">{formatINR(inst.amount)}</td>
                          <td className="py-2.5 px-4 text-center">
                            {inst.status === 'Paid' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3" /> Paid
                              </span>
                            ) : inst.status === 'Overdue' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                                <AlertTriangle className="w-3 h-3" /> Overdue
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                                Due
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">
                            {inst.status === 'Paid' ? (
                              <span>
                                {inst.paymentMode} · {inst.paidDate} ({inst.receiptNo})
                              </span>
                            ) : (
                              <span className="text-slate-400">Awaiting payment</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right space-x-1.5">
                            {inst.status === 'Paid' ? (
                              <button
                                onClick={() => onOpenSlip(plan, inst)}
                                className="inline-flex items-center gap-1 bg-[#081833] text-white px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                              >
                                <Receipt className="w-3 h-3" /> Payment Slip
                              </button>
                            ) : (
                              <>
                                <button
                                  onClick={() => onPayInstallment(plan.id, inst.installmentNo, 'UPI')}
                                  className="bg-[#0066FF] hover:bg-blue-700 text-white px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                                >
                                  Collect UPI
                                </button>
                                <button
                                  onClick={() => onPayInstallment(plan.id, inst.installmentNo, 'Cash')}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                                >
                                  Cash
                                </button>
                                {plan.autopayStatus === 'ACTIVE' && (
                                  <button
                                    onClick={() => onPayInstallment(plan.id, inst.installmentNo, 'AutoPay')}
                                    className="bg-[#00C8B8] hover:bg-teal-600 text-[#081833] px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                                  >
                                    Run AutoPay
                                  </button>
                                )}
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
