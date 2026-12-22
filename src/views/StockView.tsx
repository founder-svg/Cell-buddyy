import React, { useState } from 'react';
import { Smartphone, Plus, Search, PackageCheck } from 'lucide-react';
import { StockItem } from '../types';
import { formatINR } from '../utils/gstCalculator';

interface StockViewProps {
  stock: StockItem[];
  onAddStock: (item: Omit<StockItem, 'id'>) => void;
}

export const StockView: React.FC<StockViewProps> = ({ stock, onAddStock }) => {
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [variant, setVariant] = useState('');
  const [category, setCategory] = useState<StockItem['category']>('Smartphone');
  const [imei1, setImei1] = useState('');
  const [imei2, setImei2] = useState('');
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [salePrice, setSalePrice] = useState(0);
  const [supplierName, setSupplierName] = useState('');

  const filtered = stock.filter((s) => {
    const q = search.toLowerCase();
    return (
      !q ||
      s.brand.toLowerCase().includes(q) ||
      s.model.toLowerCase().includes(q) ||
      s.imei1.includes(q) ||
      (s.imei2 && s.imei2.includes(q))
    );
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    onAddStock({
      brand,
      model,
      variant,
      category,
      imei1,
      imei2: imei2 || undefined,
      hsnCode: category === 'Accessory' ? '8504' : '8517',
      gstRate: 18,
      purchasePrice,
      salePrice,
      supplierName: supplierName || 'Direct Purchase',
      purchaseDate: new Date().toISOString().slice(0, 10),
      status: 'In Stock'
    });
    setBrand('');
    setModel('');
    setVariant('');
    setImei1('');
    setImei2('');
    setPurchasePrice(0);
    setSalePrice(0);
    setSupplierName('');
    setShowAdd(false);
  };

  const inStockCount = stock.filter((s) => s.status === 'In Stock').length;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#081833] flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-[#00C8B8]" />
            IMEI Stock Management
          </h1>
          <p className="text-xs text-slate-500">
            Track IMEI 1 / IMEI 2, Purchase Amount, Sale Amount & Profit Margin ({inStockCount} units in stock).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search IMEI / brand / model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs w-56"
            />
          </div>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="bg-[#0066FF] hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Stock (IMEI)
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl p-5 border-2 border-[#0066FF]/30 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            required
            placeholder="Brand (e.g. Samsung)"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Model (e.g. Galaxy S24)"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Variant (e.g. 8GB/256GB · Black)"
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as StockItem['category'])}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          >
            <option value="Smartphone">Smartphone</option>
            <option value="Tablet">Tablet</option>
            <option value="Accessory">Accessory</option>
          </select>
          <input
            required
            placeholder="IMEI 1 / Serial No"
            value={imei1}
            onChange={(e) => setImei1(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono"
          />
          <input
            placeholder="IMEI 2 (Optional)"
            value={imei2}
            onChange={(e) => setImei2(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono"
          />
          <input
            required
            type="number"
            min={0}
            placeholder="Purchase Amount (₹)"
            value={purchasePrice || ''}
            onChange={(e) => setPurchasePrice(Number(e.target.value))}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            required
            type="number"
            min={0}
            placeholder="Sale Amount (₹)"
            value={salePrice || ''}
            onChange={(e) => setSalePrice(Number(e.target.value))}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            placeholder="Supplier / Distributor Name"
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs sm:col-span-2"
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
              Save to Stock
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold">
            <tr>
              <th className="py-3 px-4">Device</th>
              <th className="py-3 px-4">IMEI 1 / IMEI 2</th>
              <th className="py-3 px-4">Supplier</th>
              <th className="py-3 px-4 text-right">Purchase (₹)</th>
              <th className="py-3 px-4 text-right">Sale Price (₹)</th>
              <th className="py-3 px-4 text-right">Margin</th>
              <th className="py-3 px-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const margin = item.salePrice - item.purchasePrice;
              return (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <p className="font-bold text-[#081833]">
                      {item.brand} {item.model}
                    </p>
                    <p className="text-[11px] text-slate-500">{item.variant}</p>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px]">
                    <p className="font-bold text-slate-800">{item.imei1}</p>
                    {item.imei2 && <p className="text-slate-500">{item.imei2}</p>}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    <p>{item.supplierName}</p>
                    <p className="text-[10px] text-slate-400">{item.purchaseDate}</p>
                  </td>
                  <td className="py-3 px-4 text-right font-medium text-slate-700">
                    {formatINR(item.purchasePrice)}
                  </td>
                  <td className="py-3 px-4 text-right font-black text-[#081833]">
                    {formatINR(item.salePrice)}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-emerald-700">
                    +{formatINR(margin)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        item.status === 'In Stock'
                          ? 'bg-teal-100 text-teal-800'
                          : item.status === 'Sold (EMI)'
                            ? 'bg-blue-100 text-[#0066FF]'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <PackageCheck className="w-3 h-3" />
                      {item.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
