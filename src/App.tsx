import React, { useState } from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  FileText,
  Smartphone,
  Users,
  CreditCard,
  KeyRound,
  Settings,
  Menu,
  X
} from 'lucide-react';
import { useCellBuddyStore } from './store/useCellBuddyStore';
import { Invoice, EmiPlan, EmiInstallment } from './types';
import { DashboardView } from './views/DashboardView';
import { NewBillingView } from './views/NewBillingView';
import { InvoicesListView } from './views/InvoicesListView';
import { StockView } from './views/StockView';
import { CustomersView } from './views/CustomersView';
import { EmiView } from './views/EmiView';
import { PhoneLockView } from './views/PhoneLockView';
import { SettingsView } from './views/SettingsView';
import { InvoicePrintModal } from './components/InvoicePrintModal';
import { EmiSlipModal } from './components/EmiSlipModal';
import { WIXFOX_BRAND, getWixfoxWhatsAppLink } from './utils/wixfoxPitch';
import cellBuddyyLogo from './assets/cell-buddyy-logo.jpg';
import wixfoxLogo from './assets/wixfox-logo.png';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'new-bill', label: 'New Bill (GST / Non-GST)', icon: FilePlus2 },
  { id: 'invoices', label: 'Bills & Invoices', icon: FileText },
  { id: 'stock', label: 'Stock Management', icon: Smartphone },
  { id: 'customers', label: 'Parties / Customers (KYC)', icon: Users },
  { id: 'emi', label: 'EMI & AutoPay', icon: CreditCard },
  { id: 'phone-lock', label: 'Phone Lock Keys', icon: KeyRound },
  { id: 'settings', label: 'Settings', icon: Settings }
];

export function App() {
  const {
    store,
    stock,
    customers,
    invoices,
    emiPlans,
    lockDevices,
    updateStore,
    addStockItem,
    updateStockQuantity,
    addCustomer,
    createInvoiceWithOptionalEmi,
    payEmiInstallment,
    toggleAutopay,
    updateLockDeviceStatus,
    addTestLockDevice,
    sendLockReminder,
    deleteLockDevice,
    regenerateLockKey,
    resetDemoData
  } = useCellBuddyStore();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [slipTarget, setSlipTarget] = useState<{ plan: EmiPlan; inst: EmiInstallment } | null>(null);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-[#081833] text-white flex flex-col justify-between transition-transform md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Logo */}
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={cellBuddyyLogo}
                alt="Cell Buddyy CRM"
                className="w-11 h-11 rounded-xl object-contain bg-white p-0.5 shrink-0"
              />
              <div>
                <p className="font-black text-base tracking-tight leading-none">
                  Cell <span className="text-[#00C8B8]">Buddyy</span>
                </p>
                <p className="text-[10px] tracking-widest uppercase text-slate-400 mt-1">CRM · Billing · Lock</p>
              </div>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="md:hidden text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav Links */}
          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0066FF] text-white shadow-md'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#00C8B8]' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* WixFox Sidebar Footer */}
        <div className="p-3 m-3 rounded-xl bg-white/5 border border-white/10 text-[10px] space-y-1.5">
          <div className="flex items-center gap-2">
            <img src={wixfoxLogo} alt="WixFox" className="w-5 h-5 rounded bg-white p-0.5 object-contain" />
            <span className="font-bold text-[#00C8B8] uppercase">{WIXFOX_BRAND.name}</span>
          </div>
          <p className="text-slate-400 leading-snug">Custom CRM, Android Lock APKs & AI Billing Software.</p>
          <a
            href={getWixfoxWhatsAppLink()}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-[#00C8B8] font-bold hover:underline"
          >
            {WIXFOX_BRAND.website} →
          </a>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile Bar */}
        <header className="no-print bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between md:hidden">
          <button onClick={() => setMobileMenuOpen(true)} className="p-1.5 rounded-lg bg-slate-100 text-[#081833]">
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-black text-sm text-[#081833]">Cell Buddyy CRM</span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 text-[#00C8B8]">GST / EMI</span>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              stock={stock}
              customers={customers}
              invoices={invoices}
              emiPlans={emiPlans}
              lockDevices={lockDevices}
              onNavigate={setActiveTab}
              onPreviewInvoice={setPreviewInvoice}
            />
          )}
          {activeTab === 'new-bill' && (
            <NewBillingView
              store={store}
              stock={stock}
              customers={customers}
              invoiceCount={invoices.length}
              onAddCustomer={addCustomer}
              onCreateInvoice={createInvoiceWithOptionalEmi}
              onPreviewInvoice={setPreviewInvoice}
            />
          )}
          {activeTab === 'invoices' && (
            <InvoicesListView invoices={invoices} onPreviewInvoice={setPreviewInvoice} />
          )}
          {activeTab === 'stock' && (
            <StockView stock={stock} onAddStock={addStockItem} onUpdateQuantity={updateStockQuantity} />
          )}
          {activeTab === 'customers' && <CustomersView customers={customers} onAddCustomer={addCustomer} />}
          {activeTab === 'emi' && (
            <EmiView
              emiPlans={emiPlans}
              store={store}
              onPayInstallment={payEmiInstallment}
              onToggleAutopay={toggleAutopay}
              onOpenSlip={(plan, inst) => setSlipTarget({ plan, inst })}
            />
          )}
          {activeTab === 'phone-lock' && (
            <PhoneLockView
              devices={lockDevices}
              store={store}
              onUpdateStatus={updateLockDeviceStatus}
              onAddTestDevice={addTestLockDevice}
              onSendReminder={sendLockReminder}
              onDeleteDevice={deleteLockDevice}
              onRegenerateKey={regenerateLockKey}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsView store={store} onUpdateStore={updateStore} onResetDemo={resetDemoData} />
          )}
        </main>
      </div>

      {/* Modals */}
      <InvoicePrintModal
        invoice={previewInvoice}
        store={store}
        onClose={() => setPreviewInvoice(null)}
      />
      <EmiSlipModal
        plan={slipTarget?.plan || null}
        installment={slipTarget?.inst || null}
        store={store}
        onClose={() => setSlipTarget(null)}
      />
    </div>
  );
}

export default App;
