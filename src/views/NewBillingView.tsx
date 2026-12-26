import React, { useState, useMemo } from 'react';
import {
  FileText,
  Plus,
  Trash2,
  ShieldCheck,
  Lock,
  Smartphone,
  CheckCircle2,
  UserPlus,
  Users
} from 'lucide-react';
import {
  BillingMode,
  Customer,
  StockItem,
  Invoice,
  InvoiceItem,
  PaymentMode,
  AutopayStatus,
  StoreProfile
} from '../types';
import { calculateLineGST, formatINR, numberToWordsINR } from '../utils/gstCalculator';

interface NewBillingViewProps {
  store: StoreProfile;
  stock: StockItem[];
  customers: Customer[];
  invoiceCount: number;
  onAddCustomer: (c: Omit<Customer, 'id' | 'createdAt'>) => Customer;
  onCreateInvoice: (
    invoice: Invoice,
    soldStockItems: Array<{ stockId: string; quantity: number }>,
    emiSetup?: {
      downPayment: number;
      tenureMonths: number;
      interestRateMonthly: number;
      autopayStatus: AutopayStatus;
      autopayUpiOrBank?: string;
      enablePhoneLock: boolean;
    }
  ) => void;
  onPreviewInvoice: (inv: Invoice) => void;
}

interface DraftLine {
  id: string;
  stockId?: string;
  productName: string;
  imei1: string;
  imei2: string;
  hsnCode: string;
  quantity: number;
  rate: number;
  discount: number;
  gstRate: number;
}

export const NewBillingView: React.FC<NewBillingViewProps> = ({
  store,
  stock,
  customers,
  invoiceCount,
  onAddCustomer,
  onCreateInvoice,
  onPreviewInvoice
}) => {
  const [billingMode, setBillingMode] = useState<BillingMode>('GST');
  const [partyMode, setPartyMode] = useState<'EXISTING' | 'NEW'>('EXISTING');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(customers[0]?.id || '');

  // New Custom Party fields (auto-registered in Party module on billing)
  const [newPartyName, setNewPartyName] = useState('');
  const [newPartyPhone, setNewPartyPhone] = useState('');
  const [newPartyAddress, setNewPartyAddress] = useState('');
  const [newPartyCity, setNewPartyCity] = useState('Gandhidham');
  const [newPartyAadhaar, setNewPartyAadhaar] = useState('');
  const [newPartyPan, setNewPartyPan] = useState('');
  const [newPartyGstin, setNewPartyGstin] = useState('');

  const [isInterState, setIsInterState] = useState(false);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [billDate, setBillDate] = useState(new Date().toISOString().slice(0, 10));

  // EMI Options
  const [downPayment, setDownPayment] = useState(10000);
  const [tenureMonths, setTenureMonths] = useState(6);
  const [interestRateMonthly, setInterestRateMonthly] = useState(1.5);
  const [autopayStatus, setAutopayStatus] = useState<AutopayStatus>('ACTIVE');
  const [autopayHandle, setAutopayHandle] = useState('');
  const [enablePhoneLock, setEnablePhoneLock] = useState(true);

  const availableStock = useMemo(() => stock.filter((s) => (s.quantity || 0) > 0), [stock]);

  const [lines, setLines] = useState<DraftLine[]>([
    {
      id: `l-${Date.now()}`,
      stockId: availableStock[0]?.id,
      productName: availableStock[0]
        ? `${availableStock[0].brand} ${availableStock[0].model} (${availableStock[0].variant})`
        : 'Smartphone',
      imei1: '',
      imei2: '',
      hsnCode: availableStock[0]?.hsnCode || '8517',
      quantity: 1,
      rate: availableStock[0]?.salePrice || 20000,
      discount: 0,
      gstRate: availableStock[0]?.gstRate || 18
    }
  ]);

  const [savedSuccess, setSavedSuccess] = useState<Invoice | null>(null);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || customers[0];

  const handleSelectStock = (lineId: string, stockId: string) => {
    const stk = availableStock.find((s) => s.id === stockId);
    if (!stk) return;
    // In GST mode, if salePrice is MRP-inclusive, compute base rate = salePrice / (1 + gst/100)
    const baseRate =
      billingMode === 'GST' ? Number((stk.salePrice / (1 + stk.gstRate / 100)).toFixed(2)) : stk.salePrice;

    setLines((prev) =>
      prev.map((l) =>
        l.id === lineId
          ? {
              ...l,
              stockId: stk.id,
              productName: `${stk.brand} ${stk.model} (${stk.variant})`,
              hsnCode: stk.hsnCode,
              rate: baseRate,
              gstRate: stk.gstRate
            }
          : l
      )
    );
  };

  const handleAddLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `l-${Date.now()}-${Math.random()}`,
        productName: '',
        imei1: '',
        imei2: '',
        hsnCode: '8517',
        quantity: 1,
        rate: 0,
        discount: 0,
        gstRate: 18
      }
    ]);
  };

  const computedLines: InvoiceItem[] = useMemo(() => {
    const isNonGst = billingMode === 'NON_GST';
    return lines.map((l) => {
      const calc = calculateLineGST(l.quantity, l.rate, l.discount, l.gstRate, isInterState, isNonGst);
      return {
        id: l.id,
        stockId: l.stockId,
        productName: l.productName || 'Mobile / Accessory',
        imei1: l.imei1 || undefined,
        imei2: l.imei2 || undefined,
        hsnCode: l.hsnCode || '8517',
        quantity: l.quantity,
        rate: l.rate,
        discount: l.discount,
        gstRate: isNonGst ? 0 : l.gstRate,
        taxableAmount: calc.taxableAmount,
        cgstAmount: calc.cgstAmount,
        sgstAmount: calc.sgstAmount,
        igstAmount: calc.igstAmount,
        lineTotal: calc.totalAmount
      };
    });
  }, [lines, billingMode, isInterState]);

  const totals = useMemo(() => {
    const taxableTotal = computedLines.reduce((s, i) => s + i.taxableAmount, 0);
    const cgstTotal = computedLines.reduce((s, i) => s + i.cgstAmount, 0);
    const sgstTotal = computedLines.reduce((s, i) => s + i.sgstAmount, 0);
    const igstTotal = computedLines.reduce((s, i) => s + i.igstAmount, 0);
    const totalGst = computedLines.reduce((s, i) => s + i.cgstAmount + i.sgstAmount + i.igstAmount, 0);
    const rawGrand = taxableTotal + totalGst;
    const grandTotal = Math.round(rawGrand);
    const roundOff = Number((grandTotal - rawGrand).toFixed(2));
    return { taxableTotal, cgstTotal, sgstTotal, igstTotal, totalGst, roundOff, grandTotal };
  }, [computedLines]);

  const loanAmount = Math.max(0, totals.grandTotal - downPayment);
  const estimatedEmi =
    tenureMonths > 0
      ? Math.ceil((loanAmount + (loanAmount * interestRateMonthly * tenureMonths) / 100) / tenureMonths)
      : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let activeCustomer = selectedCustomer;
    if (partyMode === 'NEW') {
      if (!newPartyName.trim() || !newPartyPhone.trim()) return;
      activeCustomer = onAddCustomer({
        name: newPartyName.trim(),
        phone: newPartyPhone.trim(),
        address: newPartyAddress.trim() || 'Walk-in Customer',
        city: newPartyCity.trim() || store.city,
        state: store.state,
        stateCode: store.stateCode,
        aadhaarNumber: newPartyAadhaar.trim() || 'N/A',
        panNumber: newPartyPan.trim().toUpperCase() || 'N/A',
        gstin: newPartyGstin.trim().toUpperCase() || undefined,
        kycVerified: Boolean(newPartyAadhaar.trim() && newPartyPan.trim())
      });
      setSelectedCustomerId(activeCustomer.id);
      setPartyMode('EXISTING');
      setNewPartyName('');
      setNewPartyPhone('');
      setNewPartyAddress('');
      setNewPartyAadhaar('');
      setNewPartyPan('');
      setNewPartyGstin('');
    }

    if (!activeCustomer) return;

    const isNonGst = billingMode === 'NON_GST';
    const prefix = isNonGst ? 'CB-NG' : 'CB-GST';
    const invNum = `${prefix}-2026-${String(invoiceCount + 1).padStart(3, '0')}`;
    const isEmi = paymentMode === 'EMI Finance';

    const newInv: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: invNum,
      billingMode,
      type: isNonGst ? 'Cash Memo' : 'Tax Invoice',
      date: billDate,
      dueDate: billDate,
      customerId: activeCustomer.id,
      customerName: activeCustomer.name,
      customerPhone: activeCustomer.phone,
      customerAddress: activeCustomer.address,
      customerState: activeCustomer.state,
      customerStateCode: activeCustomer.stateCode,
      customerGstin: activeCustomer.gstin,
      customerAadhaar: activeCustomer.aadhaarNumber,
      customerPan: activeCustomer.panNumber,
      isInterState,
      items: computedLines,
      taxableTotal: totals.taxableTotal,
      cgstTotal: totals.cgstTotal,
      sgstTotal: totals.sgstTotal,
      igstTotal: totals.igstTotal,
      totalGst: totals.totalGst,
      roundOff: totals.roundOff,
      grandTotal: totals.grandTotal,
      amountInWords: numberToWordsINR(totals.grandTotal),
      paymentMode,
      amountPaid: isEmi ? downPayment : totals.grandTotal,
      amountDue: isEmi ? loanAmount : 0,
      status: isEmi ? 'EMI Active' : 'Paid'
    };

    const soldStockItems = lines
      .filter((l) => Boolean(l.stockId))
      .map((l) => ({ stockId: l.stockId as string, quantity: l.quantity || 1 }));

    onCreateInvoice(
      newInv,
      soldStockItems,
      isEmi
        ? {
            downPayment,
            tenureMonths,
            interestRateMonthly,
            autopayStatus,
            autopayUpiOrBank: autopayHandle || `${activeCustomer.phone}@upi`,
            enablePhoneLock
          }
        : undefined
    );

    setSavedSuccess(newInv);
    onPreviewInvoice(newInv);
  };

  return (
    <div className="space-y-6">
      {/* Header + GST / Non-GST Switcher */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#081833] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#0066FF]" />
            Create New Bill / Invoice
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Choose GST Tax Invoice or Non-GST Cash Memo, link IMEI from stock & optionally activate EMI + Phone Lock Key.
          </p>
        </div>

        {/* User Option: GST vs Non-GST */}
        <div className="flex items-center bg-slate-100 p-1.5 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setBillingMode('GST')}
            className={`px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
              billingMode === 'GST'
                ? 'bg-[#081833] text-white shadow'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            GST Tax Invoice
          </button>
          <button
            type="button"
            onClick={() => setBillingMode('NON_GST')}
            className={`px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
              billingMode === 'NON_GST'
                ? 'bg-[#FF6B4A] text-white shadow'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Non-GST Bill (Cash Memo)
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>
              Bill {savedSuccess.invoiceNumber} created!{' '}
              {savedSuccess.paymentMode === 'EMI Finance' && 'EMI Plan & Phone Lock Key generated.'}
            </span>
          </div>
          <button
            onClick={() => onPreviewInvoice(savedSuccess)}
            className="text-xs font-black bg-emerald-700 text-white px-3 py-1.5 rounded-lg cursor-pointer"
          >
            Open Print Preview
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Customer / Party & Bill Metadata */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <span className="text-xs font-black uppercase tracking-wider text-[#081833]">
              Party / Customer Details
            </span>
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setPartyMode('EXISTING')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  partyMode === 'EXISTING' ? 'bg-[#081833] text-white shadow' : 'text-slate-600'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Existing Party
              </button>
              <button
                type="button"
                onClick={() => setPartyMode('NEW')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  partyMode === 'NEW' ? 'bg-[#0066FF] text-white shadow' : 'text-slate-600'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" /> + Add New Party
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {partyMode === 'EXISTING' ? (
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Select Existing Party (with Aadhaar / PAN KYC)
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.phone} (Aadhaar: {c.aadhaarNumber})
                    </option>
                  ))}
                </select>
                {selectedCustomer && (
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    KYC: <span className="font-mono font-semibold text-slate-700">Aadhaar {selectedCustomer.aadhaarNumber}</span> ·{' '}
                    <span className="font-mono font-semibold text-slate-700">PAN {selectedCustomer.panNumber}</span>
                  </p>
                )}
              </div>
            ) : (
              <div className="md:col-span-2 bg-blue-50/70 border border-blue-200 rounded-xl p-3 space-y-2.5">
                <p className="text-[11px] font-bold text-[#0066FF]">
                  New Custom Party (Auto-saves to Party Module when bill is generated)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Party / Customer Name *"
                    value={newPartyName}
                    onChange={(e) => setNewPartyName(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                  />
                  <input
                    required
                    placeholder="Mobile Number *"
                    value={newPartyPhone}
                    onChange={(e) => setNewPartyPhone(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                  />
                  <input
                    placeholder="Aadhaar Number (Optional)"
                    value={newPartyAadhaar}
                    onChange={(e) => setNewPartyAadhaar(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono bg-white"
                  />
                  <input
                    placeholder="PAN Number (Optional)"
                    value={newPartyPan}
                    onChange={(e) => setNewPartyPan(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono uppercase bg-white"
                  />
                  <input
                    placeholder="Address"
                    value={newPartyAddress}
                    onChange={(e) => setNewPartyAddress(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="City"
                      value={newPartyCity}
                      onChange={(e) => setNewPartyCity(e.target.value)}
                      className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                    />
                    <input
                      placeholder="GSTIN (Opt.)"
                      value={newPartyGstin}
                      onChange={(e) => setNewPartyGstin(e.target.value)}
                      className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono uppercase bg-white"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Bill Date</label>
              <input
                type="date"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-[#081833]"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="EMI Finance">EMI Finance (with Phone Lock)</option>
              </select>
            </div>
          </div>

          {billingMode === 'GST' && (
            <div className="flex items-center gap-2 pt-1">
              <input
                id="interstate"
                type="checkbox"
                checked={isInterState}
                onChange={(e) => setIsInterState(e.target.checked)}
                className="rounded border-slate-300"
              />
              <label htmlFor="interstate" className="text-xs font-semibold text-slate-700">
                Inter-State Supply (Apply IGST instead of CGST + SGST)
              </label>
            </div>
          )}
        </div>

        {/* Line Items */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-[#081833] text-sm flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#00C8B8]" />
              Devices & Items (Select IMEI from Stock)
            </h2>
            <button
              type="button"
              onClick={handleAddLine}
              className="text-xs font-bold bg-slate-100 hover:bg-slate-200 text-[#081833] px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Item
            </button>
          </div>

          <div className="space-y-3">
            {lines.map((line, index) => (
              <div
                key={line.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 items-end"
              >
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Pick from Stock</label>
                  <select
                    value={line.stockId || ''}
                    onChange={(e) => handleSelectStock(line.id, e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="">-- Custom Item --</option>
                    {availableStock.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{s.condition === 'First Hand (New)' ? 'New' : s.condition === 'Second Hand (Used)' ? '2nd Hand' : s.condition}] {s.brand} {s.model} (Qty: {s.quantity}) - ₹{s.salePrice}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Item Name</label>
                  <input
                    type="text"
                    required
                    value={line.productName}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l) => (l.id === line.id ? { ...l, productName: e.target.value } : l))
                      )
                    }
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">IMEI 1</label>
                  <input
                    type="text"
                    value={line.imei1}
                    onChange={(e) =>
                      setLines((prev) => prev.map((l) => (l.id === line.id ? { ...l, imei1: e.target.value } : l)))
                    }
                    placeholder="15-digit IMEI"
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    {billingMode === 'GST' ? 'Taxable Rate (₹)' : 'Sale Rate (₹)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={line.rate}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l) => (l.id === line.id ? { ...l, rate: Number(e.target.value) } : l))
                      )
                    }
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold bg-white"
                  />
                </div>

                {billingMode === 'GST' && (
                  <div className="md:col-span-1">
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">GST %</label>
                    <select
                      value={line.gstRate}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l) => (l.id === line.id ? { ...l, gstRate: Number(e.target.value) } : l))
                        )
                      }
                      className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                    >
                      <option value={0}>0%</option>
                      <option value={5}>5%</option>
                      <option value={12}>12%</option>
                      <option value={18}>18%</option>
                      <option value={28}>28%</option>
                    </select>
                  </div>
                )}

                <div className="md:col-span-1 flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-[#081833]">
                    {formatINR(computedLines[index]?.lineTotal || 0)}
                  </span>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLines((prev) => prev.filter((l) => l.id !== line.id))}
                      className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* EMI & Phone Lock Setup (only when EMI Finance is selected) */}
        {paymentMode === 'EMI Finance' && (
          <div className="bg-gradient-to-br from-[#081833] to-[#0f2954] text-white rounded-2xl p-5 shadow-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-black text-base flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#00C8B8]" />
                EMI Plan, AutoPay & Phone Lock Key Configuration
              </h2>
              <span className="text-xs bg-[#00C8B8]/20 text-[#00C8B8] px-3 py-1 rounded-full font-bold">
                Est. EMI: {formatINR(estimatedEmi)}/mo
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Down Payment (₹)</label>
                <input
                  type="number"
                  min={0}
                  max={totals.grandTotal}
                  value={downPayment}
                  onChange={(e) => setDownPayment(Number(e.target.value))}
                  className="w-full rounded-xl px-3 py-2 text-sm font-bold text-[#081833]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Tenure (Months)</label>
                <select
                  value={tenureMonths}
                  onChange={(e) => setTenureMonths(Number(e.target.value))}
                  className="w-full rounded-xl px-3 py-2 text-sm font-bold text-[#081833]"
                >
                  <option value={3}>3 Months</option>
                  <option value={6}>6 Months</option>
                  <option value={9}>9 Months</option>
                  <option value={12}>12 Months</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Monthly Interest (%)</label>
                <input
                  type="number"
                  step="0.25"
                  value={interestRateMonthly}
                  onChange={(e) => setInterestRateMonthly(Number(e.target.value))}
                  className="w-full rounded-xl px-3 py-2 text-sm font-bold text-[#081833]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">AUTOPAY Mandate</label>
                <select
                  value={autopayStatus}
                  onChange={(e) => setAutopayStatus(e.target.value as AutopayStatus)}
                  className="w-full rounded-xl px-3 py-2 text-sm font-bold text-[#081833]"
                >
                  <option value="ACTIVE">UPI AutoPay Active</option>
                  <option value="PENDING">Pending Mandate</option>
                  <option value="NOT_ENROLLED">Manual EMI</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center pt-1">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Customer UPI ID / Bank for AutoPay</label>
                <input
                  type="text"
                  value={autopayHandle}
                  onChange={(e) => setAutopayHandle(e.target.value)}
                  placeholder="e.g. customer@okhdfcbank"
                  className="w-full rounded-xl px-3 py-2 text-sm text-[#081833]"
                />
              </div>
              <label className="flex items-center gap-3 bg-white/10 border border-white/20 rounded-xl p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enablePhoneLock}
                  onChange={(e) => setEnablePhoneLock(e.target.checked)}
                  className="w-4 h-4 accent-[#00C8B8]"
                />
                <div>
                  <p className="text-sm font-bold flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-[#FF6B4A]" />
                    Generate Phone Lock Key & QR Enrollment
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Links IMEI to Cell Buddyy Android Lock APK for remote lock/unlock on EMI default.
                  </p>
                </div>
              </label>
            </div>
          </div>
        )}

        {/* Summary & Submit */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-sm">
            <p className="text-slate-600">
              Mode:{' '}
              <strong className={billingMode === 'GST' ? 'text-[#0066FF]' : 'text-[#FF6B4A]'}>
                {billingMode === 'GST' ? 'GST Tax Invoice' : 'Non-GST Cash Memo'}
              </strong>
              {billingMode === 'GST' && ` · Total GST: ${formatINR(totals.totalGst)}`}
            </p>
            <p className="text-2xl font-black text-[#081833]">
              Grand Total: {formatINR(totals.grandTotal)}
            </p>
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto cb-accent-gradient hover:opacity-95 text-white font-black px-8 py-3.5 rounded-xl shadow-lg text-sm transition-all cursor-pointer"
          >
            Generate {billingMode === 'GST' ? 'GST Invoice' : 'Non-GST Bill'} & Print
          </button>
        </div>
      </form>
    </div>
  );
};
