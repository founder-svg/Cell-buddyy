import React, { useState } from 'react';
import { Package, Plus, Search, Minus } from 'lucide-react';
import { StockItem, StockCategory, StockCondition } from '../types';
import { formatINR } from '../utils/gstCalculator';

interface StockViewProps {
  stock: StockItem[];
  onAddStock: (item: Omit<StockItem, 'id'>) => void;
  onUpdateQuantity: (stockId: string, delta: number) => void;
}

const CATEGORIES: StockCategory[] = [
  'Smartphone',
  'Tablet',
  'Smartwatch',
  'Laptop',
  'Audio / Earbuds',
  'Charger / Cable',
  'Cover / Tempered',
  'Other Accessory'
];

const CONDITIONS: StockCondition[] = [
  'First Hand (New)',
  'Second Hand (Used)',
  'Refurbished',
  'Demo / Open Box'
];

export const StockView: React.FC<StockViewProps> = ({ stock, onAddStock, onUpdateQuantity }) => {
  const [search, setSearch] = useState('');
  const [filterCondition, setFilterCondition] = useState<'ALL' | StockCondition>('ALL');
  const [filterCategory, setFilterCategory] = useState<'ALL' | StockCategory>('ALL');
  const [showAdd, setShowAdd] = useState(false);

  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [variant, setVariant] = useState('');
  const [category, setCategory] = useState<StockCategory>('Smartphone');
  const [condition, setCondition] = useState<StockCondition>('First Hand (New)');
  const [quantity, setQuantity] = useState(1);
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [salePrice, setSalePrice] = useState(0);
  const [supplierName, setSupplierName] = useState('');

  const filtered = stock.filter((s) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      s.brand.toLowerCase().includes(q) ||
      s.model.toLowerCase().includes(q) ||
      s.variant.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.condition.toLowerCase().includes(q);
    const matchesCond = filterCondition === 'ALL' || s.condition === filterCondition;
    const matchesCat = filterCategory === 'ALL' || s.category === filterCategory;
    return matchesSearch && matchesCond && matchesCat;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const hsnMap: Record<StockCategory, string> = {
      Smartphone: '8517',
      Tablet: '8471',
      Smartwatch: '8517',
      Laptop: '8471',
      'Audio / Earbuds': '8518',
      'Charger / Cable': '8504',
      'Cover / Tempered': '3926',
      'Other Accessory': '8504'
    };
    onAddStock({
      brand,
      model,
      variant,
      category,
      condition,
      quantity: Math.max(0, Number(quantity) || 0),
      hsnCode: hsnMap[category] || '8517',
      gstRate: 18,
      purchasePrice,
      salePrice,
      supplierName: supplierName || (condition === 'Second Hand (Used)' ? 'Walk-in Exchange (KYC)' : 'Direct Purchase'),
      purchaseDate: new Date().toISOString().slice(0, 10)
    });
    setBrand('');
    setModel('');
    setVariant('');
    setQuantity(1);
    setPurchasePrice(0);
    setSalePrice(0);
    setSupplierName('');
    setShowAdd(false);
  };

  const totalUnits = stock.reduce((sum, s) => sum + (s.quantity || 0), 0);
  const firstHandUnits = stock
    .filter((s) => s.condition === 'First Hand (New)')
    .reduce((sum, s) => sum + (s.quantity || 0), 0);
  const secondHandUnits = stock
    .filter((s) => s.condition === 'Second Hand (Used)')
    .reduce((sum, s) => sum + (s.quantity || 0), 0);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#081833] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#00C8B8]" />
            Stock Management (Category & Condition Wise)
          </h1>
          <p className="text-xs text-slate-500">
            First Hand: <strong>{firstHandUnits}</strong> · Second Hand: <strong>{secondHandUnits}</strong> · Total Stock: <strong>{totalUnits} units</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search brand / model / category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs w-56"
            />
          </div>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="bg-[#0066FF] hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Product Stock
          </button>
        </div>
      </div>

      {/* Category & Condition Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase text-slate-500 mr-1">Condition:</span>
          {(['ALL', ...CONDITIONS] as const).map((cond) => (
            <button
              key={cond}
              onClick={() => setFilterCondition(cond)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                filterCondition === cond
                  ? 'bg-[#081833] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cond === 'ALL' ? 'All Conditions' : cond}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase text-slate-500">Category:</span>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value as 'ALL' | StockCategory)}
            className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-[#081833] bg-slate-50"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl p-5 border-2 border-[#0066FF]/30 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value as StockCondition)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-[#081833] bg-blue-50/50"
          >
            {CONDITIONS.map((cond) => (
              <option key={cond} value={cond}>
                {cond}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as StockCategory)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-[#081833]"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Brand (e.g. Apple / Samsung)"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Product / Model Name"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Variant / Specs / Color"
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            required
            type="number"
            min={0}
            placeholder="Stock Quantity"
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold"
          />
          <input
            required
            type="number"
            min={0}
            placeholder="Purchase Price (₹)"
            value={purchasePrice || ''}
            onChange={(e) => setPurchasePrice(Number(e.target.value))}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            required
            type="number"
            min={0}
            placeholder="Sale Price (₹)"
            value={salePrice || ''}
            onChange={(e) => setSalePrice(Number(e.target.value))}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            placeholder="Supplier / Seller Name"
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-xs sm:col-span-3"
          />
          <div className="flex justify-end gap-2">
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
              Save Product
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold">
            <tr>
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Condition & Category</th>
              <th className="py-3 px-4">Supplier</th>
              <th className="py-3 px-4 text-right">Purchase (₹)</th>
              <th className="py-3 px-4 text-right">Sale Price (₹)</th>
              <th className="py-3 px-4 text-right">Margin</th>
              <th className="py-3 px-4 text-center">Stock Qty</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const margin = item.salePrice - item.purchasePrice;
              const isUsed = item.condition === 'Second Hand (Used)';
              return (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <p className="font-bold text-[#081833]">
                      {item.brand} {item.model}
                    </p>
                    <p className="text-[11px] text-slate-500">{item.variant}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isUsed
                          ? 'bg-amber-100 text-amber-800'
                          : item.condition === 'First Hand (New)'
                            ? 'bg-blue-100 text-[#0066FF]'
                            : 'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {item.condition}
                    </span>
                    <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{item.category}</p>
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
                    <div className="inline-flex items-center gap-1.5 bg-slate-100 rounded-lg px-2 py-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        className="p-0.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title="Decrease stock"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span
                        className={`font-black text-xs min-w-[24px] text-center ${
                          item.quantity === 0 ? 'text-rose-600' : 'text-[#081833]'
                        }`}
                      >
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        className="p-0.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title="Increase stock"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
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
