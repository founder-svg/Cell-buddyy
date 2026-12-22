import React, { useState } from 'react';
import { Settings, RotateCcw, CheckCircle2 } from 'lucide-react';
import { StoreProfile } from '../types';

interface SettingsViewProps {
  store: StoreProfile;
  onUpdateStore: (store: StoreProfile) => void;
  onResetDemo: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ store, onUpdateStore, onResetDemo }) => {
  const [form, setForm] = useState<StoreProfile>(store);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateStore(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-[#081833] flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#0066FF]" />
            Store Profile & GST / Bank Settings
          </h1>
          <p className="text-xs text-slate-500">Customize your store details printed on GST & Non-GST bills.</p>
        </div>
        <button
          type="button"
          onClick={onResetDemo}
          className="text-xs font-bold text-rose-600 hover:bg-rose-50 px-3 py-2 rounded-xl border border-rose-200 flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
        </button>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-600 mb-1">Store Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Tagline</label>
            <input
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">GSTIN</label>
            <input
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-600 mb-1">Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Bank Name</label>
            <input
              value={form.bankName}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">Account No</label>
            <input
              value={form.accountNo}
              onChange={(e) => setForm({ ...form, accountNo: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">IFSC Code</label>
            <input
              value={form.ifsc}
              onChange={(e) => setForm({ ...form, ifsc: e.target.value.toUpperCase() })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1">UPI ID (for EMI & Bills)</label>
            <input
              value={form.upiId}
              onChange={(e) => setForm({ ...form, upiId: e.target.value })}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Settings saved!
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="bg-[#081833] hover:bg-[#0066FF] text-white font-bold px-6 py-2.5 rounded-xl text-xs cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
};
