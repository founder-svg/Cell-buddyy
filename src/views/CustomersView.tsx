import React, { useState } from 'react';
import { Users, Plus, ShieldCheck, Phone, Search } from 'lucide-react';
import { Customer } from '../types';

interface CustomersViewProps {
  customers: Customer[];
  onAddCustomer: (c: Omit<Customer, 'id' | 'createdAt'>) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({ customers, onAddCustomer }) => {
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Gandhidham');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [gstin, setGstin] = useState('');

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return (
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.aadhaarNumber.includes(q) ||
      c.panNumber.toLowerCase().includes(q)
    );
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    onAddCustomer({
      name,
      phone,
      address,
      city,
      state: 'Gujarat',
      stateCode: '24',
      aadhaarNumber,
      panNumber: panNumber.toUpperCase(),
      gstin: gstin || undefined,
      kycVerified: Boolean(aadhaarNumber && panNumber)
    });
    setName('');
    setPhone('');
    setAddress('');
    setAadhaarNumber('');
    setPanNumber('');
    setGstin('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#081833] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#0066FF]" />
            Customer KYC Database (Phone, Aadhaar & PAN)
          </h1>
          <p className="text-xs text-slate-500">
            Verified customer records for EMI financing, AutoPay mandates & Phone Lock Key binding.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search name / phone / Aadhaar / PAN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs w-60"
            />
          </div>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="bg-[#0066FF] hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Customer
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl p-5 border-2 border-[#0066FF]/30 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          <input
            required
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Mobile Number (10 digits)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Aadhaar Number (e.g. 4829 7710 3392)"
            value={aadhaarNumber}
            onChange={(e) => setAadhaarNumber(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono"
          />
          <input
            required
            placeholder="PAN Number (e.g. ABCDE1234F)"
            value={panNumber}
            onChange={(e) => setPanNumber(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono uppercase"
          />
          <input
            required
            placeholder="Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            placeholder="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            placeholder="Customer GSTIN (Optional)"
            value={gstin}
            onChange={(e) => setGstin(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono"
          />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold bg-[#081833] text-white cursor-pointer"
            >
              Save Customer KYC
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((c) => (
          <div key={c.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-black text-base text-[#081833]">{c.name}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                  <Phone className="w-3 h-3 text-[#0066FF]" /> {c.phone}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                <ShieldCheck className="w-3 h-3" /> KYC Verified
              </span>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Aadhaar:</span>
                <span className="font-mono font-bold text-slate-900">{c.aadhaarNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">PAN:</span>
                <span className="font-mono font-bold text-slate-900">{c.panNumber}</span>
              </div>
              {c.gstin && (
                <div className="flex justify-between">
                  <span className="text-slate-500">GSTIN:</span>
                  <span className="font-mono font-semibold text-[#0066FF]">{c.gstin}</span>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-600">
              {c.address}, {c.city}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
