import React, { useState } from 'react';
import {
  Lock,
  Unlock,
  KeyRound,
  QrCode,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ShieldOff,
  Smartphone,
  Copy,
  Check,
  X,
  BellRing,
  Eye,
  Plus,
  Cloud,
  Trash2
} from 'lucide-react';
import { PhoneLockDevice, LockStatus, StoreProfile } from '../types';
import { formatINR } from '../utils/gstCalculator';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  syncDeviceToSupabase
} from '../services/supabaseSync';

interface PhoneLockViewProps {
  devices: PhoneLockDevice[];
  store: StoreProfile;
  onUpdateStatus: (deviceId: string, status: LockStatus, customMessage?: string) => void;
  onAddTestDevice: (input: {
    customerName: string;
    customerPhone: string;
    deviceBrand: string;
    deviceModel: string;
    dueAmount: number;
    nextDueDate: string;
  }) => PhoneLockDevice;
  onSendReminder: (deviceId: string, stage: 'PRE_DUE' | 'POST_DUE') => void;
  onDeleteDevice: (deviceId: string) => void;
  onRegenerateKey: (deviceId: string) => void;
}

export const PhoneLockView: React.FC<PhoneLockViewProps> = ({
  devices,
  store,
  onUpdateStatus,
  onAddTestDevice,
  onSendReminder,
  onDeleteDevice,
  onRegenerateKey
}) => {
  const [inspectDevice, setInspectDevice] = useState<PhoneLockDevice | null>(null);
  const [previewLockDevice, setPreviewLockDevice] = useState<PhoneLockDevice | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Quick Register Test Phone
  const [showRegister, setShowRegister] = useState(false);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regBrand, setRegBrand] = useState('');
  const [regModel, setRegModel] = useState('');
  const [regDueAmt, setRegDueAmt] = useState(2500);
  const [regDueDate, setRegDueDate] = useState(new Date().toISOString().slice(0, 10));

  // Supabase Cloud Sync Config
  const initialSb = getSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(initialSb.url);
  const [sbKey, setSbKey] = useState(initialSb.anonKey);
  const [sbStatus, setSbStatus] = useState('');

  const handleSaveAndSyncAll = async (e: React.FormEvent) => {
    e.preventDefault();
    saveSupabaseConfig({ url: sbUrl, anonKey: sbKey });
    if (!sbKey.trim()) {
      setSbStatus('Please paste your full Supabase Publishable key (sb_publishable_...)');
      return;
    }
    setSbStatus('Syncing devices to Supabase...');
    let okCount = 0;
    let lastErr = '';
    for (const d of devices) {
      const res = await syncDeviceToSupabase(d, store);
      if (res.ok) okCount++;
      else lastErr = res.error || 'Sync failed';
    }
    setSbStatus(
      okCount === devices.length
        ? `✅ Synced ${okCount} device(s) to Supabase!`
        : `⚠️ Synced ${okCount}/${devices.length}. Error: ${lastErr}`
    );
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddTestDevice({
      customerName: regName,
      customerPhone: regPhone,
      deviceBrand: regBrand,
      deviceModel: regModel,
      dueAmount: regDueAmt,
      nextDueDate: regDueDate
    });
    setRegName('');
    setRegPhone('');
    setRegBrand('');
    setRegModel('');
    setShowRegister(false);
  };

  const copyText = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const triggerReminderWithWhatsApp = (dev: PhoneLockDevice, stage: 'PRE_DUE' | 'POST_DUE') => {
    onSendReminder(dev.id, stage);
    const count =
      stage === 'PRE_DUE' ? Math.min(3, (dev.preDueRemindersSent || 0) + 1) : Math.min(3, (dev.postDueRemindersSent || 0) + 1);
    const label = stage === 'PRE_DUE' ? `Pre-Due Reminder ${count}/3` : `OVERDUE Warning ${count}/3`;
    const msg =
      `[${label}] Hello ${dev.customerName},\nYour EMI of *${formatINR(dev.dueAmount || 0)}* for *${dev.deviceBrand} ${dev.deviceModel}* (Due: ${dev.nextDueDate}) is ${
        stage === 'POST_DUE' ? 'OVERDUE' : 'upcoming'
      }.\nPlease pay via UPI: *${store.upiId}*.\n` +
      (stage === 'POST_DUE' && count >= 3
        ? `⚠️ *FINAL NOTICE:* Your phone will be LOCKED automatically if payment is not received today.`
        : `Pay on time to keep your phone unlocked.`);
    const digits = dev.customerPhone.replace(/\D/g, '');
    const target = digits.length === 10 ? `91${digits}` : digits;
    window.open(`https://wa.me/${target}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="cb-gradient-bg rounded-2xl p-5 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FF6B4A]/20 text-[#FF6B4A] border border-[#FF6B4A]/40 text-[11px] font-bold mb-1.5">
            Device Owner MDM · 3+3 Reminder Escalation · Hack-Free Kiosk Lock
          </span>
          <h1 className="text-xl font-black flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#00C8B8]" />
            Phone Lock Key & 3+3 Reminder System
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Send 3 Pre-Due + 3 Post-Due reminders, then lock unpaid phones remotely with English, Hindi & Gujarati Kiosk Lock Screen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <button
            type="button"
            onClick={() => setShowRegister(!showRegister)}
            className="bg-[#00C8B8] hover:bg-teal-400 text-[#081833] font-black px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer shadow"
          >
            <Plus className="w-4 h-4" /> Register Test Phone
          </button>
          <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2 text-center">
            <p className="text-slate-300 text-[10px] uppercase">Enrolled</p>
            <p className="text-lg font-black">{devices.length}</p>
          </div>
          <div className="bg-rose-500/20 border border-rose-400/30 rounded-xl px-3.5 py-2 text-center">
            <p className="text-rose-200 text-[10px] uppercase">Locked</p>
            <p className="text-lg font-black text-rose-300">
              {devices.filter((d) => d.lockStatus === 'LOCKED').length}
            </p>
          </div>
        </div>
      </div>

      {/* Supabase Live Cloud Sync Bar */}
      <form
        onSubmit={handleSaveAndSyncAll}
        className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center gap-3 text-xs"
      >
        <div className="flex items-center gap-2 text-[#081833] font-bold shrink-0">
          <Cloud className="w-4 h-4 text-[#0066FF]" />
          <span>Supabase Live Sync:</span>
        </div>
        <input
          value={sbUrl}
          onChange={(e) => setSbUrl(e.target.value)}
          placeholder="Supabase URL"
          className="border border-slate-300 rounded-xl px-3 py-1.5 font-mono text-xs flex-1 min-w-[200px]"
        />
        <input
          value={sbKey}
          onChange={(e) => setSbKey(e.target.value)}
          placeholder="Paste full Publishable key (sb_publishable_...)"
          className="border border-slate-300 rounded-xl px-3 py-1.5 font-mono text-xs flex-1 min-w-[240px]"
        />
        <button
          type="submit"
          className="bg-[#081833] hover:bg-[#0066FF] text-white font-bold px-4 py-2 rounded-xl cursor-pointer shrink-0"
        >
          Save & Sync Devices
        </button>
        {sbStatus && <span className="text-[11px] font-bold text-[#0066FF]">{sbStatus}</span>}
      </form>

      {/* Register Test Phone Form */}
      {showRegister && (
        <form
          onSubmit={handleRegisterSubmit}
          className="bg-white rounded-2xl p-5 border-2 border-[#00C8B8] shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs"
        >
          <input
            required
            placeholder="Your / Teammate Name *"
            value={regName}
            onChange={(e) => setRegName(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2"
          />
          <input
            required
            placeholder="Phone Number *"
            value={regPhone}
            onChange={(e) => setRegPhone(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2"
          />
          <input
            required
            placeholder="Phone Brand (e.g. Samsung / Vivo) *"
            value={regBrand}
            onChange={(e) => setRegBrand(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2"
          />
          <input
            required
            placeholder="Phone Model (e.g. Galaxy A55) *"
            value={regModel}
            onChange={(e) => setRegModel(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2"
          />
          <input
            type="number"
            min={0}
            placeholder="Test Due Amount (₹)"
            value={regDueAmt}
            onChange={(e) => setRegDueAmt(Number(e.target.value))}
            className="border border-slate-300 rounded-xl px-3 py-2"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={regDueDate}
              onChange={(e) => setRegDueDate(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 flex-1"
            />
            <button
              type="submit"
              className="bg-[#081833] text-white font-bold px-4 py-2 rounded-xl cursor-pointer"
            >
              Register
            </button>
          </div>
        </form>
      )}

      {/* Device Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {devices.map((dev) => {
          const isLocked = dev.lockStatus === 'LOCKED';
          const isReleased = dev.lockStatus === 'RELEASED_NOC';
          const isReminder = dev.lockStatus === 'REMINDER_SENT';
          const preSent = dev.preDueRemindersSent || 0;
          const postSent = dev.postDueRemindersSent || 0;
          const readyToLock = postSent >= 3;

          return (
            <div
              key={dev.id}
              className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all ${
                isLocked ? 'border-rose-300 ring-2 ring-rose-100' : 'border-slate-200'
              }`}
            >
              {/* Top Strip */}
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`p-2.5 rounded-xl ${
                      isLocked
                        ? 'bg-rose-100 text-rose-600'
                        : isReleased
                          ? 'bg-slate-200 text-slate-600'
                          : 'bg-blue-100 text-[#0066FF]'
                    }`}
                  >
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-black text-sm text-[#081833]">
                        {dev.deviceBrand} {dev.deviceModel}
                      </h3>
                      <button
                        type="button"
                        onClick={() => copyText(dev.enrollmentCode, `${dev.id}-enroll`)}
                        className="font-mono text-[10px] bg-blue-100 text-[#0066FF] hover:bg-blue-200 px-2 py-0.5 rounded font-bold flex items-center gap-1 cursor-pointer"
                        title="Copy Enrollment Code for Android APK"
                      >
                        <span>Enrollment: {dev.enrollmentCode}</span>
                        {copiedId === `${dev.id}-enroll` ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Customer: <strong>{dev.customerName}</strong> ({dev.customerPhone})
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                      Due: <strong>{dev.nextDueDate}</strong> · Amount: <strong>{formatINR(dev.dueAmount || 0)}</strong>
                    </p>
                  </div>
                </div>

                <div>
                  {isLocked ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-black">
                      <Lock className="w-3.5 h-3.5" /> LOCKED
                    </span>
                  ) : isReleased ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 text-xs font-bold">
                      <ShieldOff className="w-3.5 h-3.5" /> NOC Released
                    </span>
                  ) : isReminder ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                      <AlertTriangle className="w-3.5 h-3.5" /> Warning Sent
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Active / Unlocked
                    </span>
                  )}
                </div>
              </div>

              {/* 3+3 Reminder Escalation Pipeline */}
              {!isReleased && (
                <div className="px-5 pt-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#081833]">3+3 Reminder Escalation Pipeline</span>
                      {readyToLock && !isLocked && (
                        <span className="text-rose-600 font-black animate-pulse">3/3 Overdue Sent — Ready to Lock!</span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="bg-white border border-slate-200 rounded-lg p-2 flex items-center justify-between">
                        <div>
                          <p className="text-slate-500 text-[10px]">Before Due (3)</p>
                          <p className="font-black text-[#0066FF]">{preSent} / 3 Sent</p>
                        </div>
                        <button
                          type="button"
                          disabled={preSent >= 3}
                          onClick={() => triggerReminderWithWhatsApp(dev, 'PRE_DUE')}
                          className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-[#0066FF] font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1"
                        >
                          <BellRing className="w-3 h-3" /> Send
                        </button>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-lg p-2 flex items-center justify-between">
                        <div>
                          <p className="text-slate-500 text-[10px]">After Due (3)</p>
                          <p className="font-black text-[#FF6B4A]">{postSent} / 3 Sent</p>
                        </div>
                        <button
                          type="button"
                          disabled={postSent >= 3}
                          onClick={() => triggerReminderWithWhatsApp(dev, 'POST_DUE')}
                          className="px-2 py-1 rounded bg-orange-50 hover:bg-orange-100 text-[#FF6B4A] font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1"
                        >
                          <BellRing className="w-3 h-3" /> Warn
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Keys & Actions */}
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Phone Lock Key</span>
                      <button
                        onClick={() => copyText(dev.lockKey, `${dev.id}-key`)}
                        className="text-[#0066FF] hover:underline text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === `${dev.id}-key` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedId === `${dev.id}-key` ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="font-mono font-black text-sm text-[#081833] mt-1">{dev.lockKey}</p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Offline Unlock PIN</span>
                      <button
                        onClick={() => onRegenerateKey(dev.id)}
                        className="text-slate-600 hover:text-[#081833] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                        title="Rotate Lock Key & PIN"
                      >
                        <RefreshCw className="w-3 h-3" /> Rotate
                      </button>
                    </div>
                    <p className="font-mono font-black text-sm text-[#0066FF] mt-1">{dev.masterPin}</p>
                  </div>
                </div>

                {(dev.simTamperAlert || dev.tamperAlert) && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs text-amber-900 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      <strong>Alert:</strong>{' '}
                      {dev.tamperAlert
                        ? `${dev.tamperAlert} — Customer attempted to disable/uninstall app!`
                        : `Bound SIM (${dev.simBoundNumber}) was swapped or removed.`}
                    </span>
                  </div>
                )}

                <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
                  <span>Last Heartbeat: {dev.lastHeartbeat || dev.lastSyncAt}</span>
                  <span>{dev.isDeviceOwner ? 'Device Owner: ON (Uninstall Blocked)' : 'Test Mode'}</span>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  {!isLocked && !isReleased && (
                    <button
                      onClick={() => onUpdateStatus(dev.id, 'LOCKED')}
                      className="flex-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" /> Lock Phone
                    </button>
                  )}
                  {isLocked && (
                    <button
                      onClick={() => onUpdateStatus(dev.id, 'ACTIVE_UNLOCKED')}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" /> Unlock Phone
                    </button>
                  )}
                  <button
                    onClick={() => setPreviewLockDevice(dev)}
                    className="bg-slate-100 hover:bg-slate-200 text-[#081833] text-xs font-bold py-2 px-3 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Lock Screen UI
                  </button>
                  {!isReleased && (
                    <button
                      onClick={() => {
                        if (window.confirm(`Stop backend forever for ${dev.customerName} and allow app uninstall?`)) {
                          onUpdateStatus(dev.id, 'RELEASED_NOC');
                        }
                      }}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2 px-3 rounded-xl cursor-pointer"
                      title="Stops background service forever and unlocks app uninstall"
                    >
                      Stop Forever (NOC)
                    </button>
                  )}
                  <button
                    onClick={() => setInspectDevice(dev)}
                    className="bg-[#081833] hover:bg-[#0066FF] text-white text-xs font-bold py-2 px-3 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" /> APK / QR
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`Delete ${dev.customerName}'s device? This will wipe its lock data and unlock the phone.`)) {
                        onDeleteDevice(dev.id);
                      }
                    }}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold py-2 px-3 rounded-xl flex items-center gap-1 cursor-pointer"
                    title="Delete device from CRM & unlock phone"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3-Language Kiosk Lock Screen Preview Modal */}
      {previewLockDevice && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#081833] text-white rounded-3xl shadow-2xl max-w-md w-full border-4 border-rose-500 overflow-hidden">
            <div className="bg-rose-600 px-5 py-3 flex items-center justify-between">
              <span className="font-black text-sm flex items-center gap-2">
                <Lock className="w-4 h-4" /> PHONE LOCKED — EMI OVERDUE
              </span>
              <button onClick={() => setPreviewLockDevice(null)} className="text-white/80 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-center">
              <p className="text-xs uppercase tracking-widest text-[#00C8B8] font-bold">{store.name}</p>
              <p className="text-3xl font-black text-rose-400">{formatINR(previewLockDevice.dueAmount || 0)} DUE</p>

              <div className="space-y-3 text-left bg-white/10 rounded-2xl p-4 border border-white/15">
                <p className="text-base font-extrabold leading-snug text-white">
                  🇬🇧 Pay your due EMI amount immediately. Only after payment will your phone be unlocked.
                </p>
                <p className="text-base font-extrabold leading-snug text-amber-300 border-t border-white/10 pt-2.5">
                  🇮🇳 आपकी ईएमआई (EMI) राशि बकाया है। कृपया बकाया भुगतान करें, भुगतान के बाद ही आपका फोन अनलॉक होगा।
                </p>
                <p className="text-base font-extrabold leading-snug text-[#00C8B8] border-t border-white/10 pt-2.5">
                  🇮🇳 તમારો EMI હપ્તો બાકી છે. કૃપા કરીને બાકી રકમ ચૂકવો, ચૂકવણી કર્યા પછી જ તમારો ફોન અનલોક થશે.
                </p>
              </div>

              <div className="text-xs text-slate-300 space-y-1">
                <p>UPI ID: <strong className="text-white font-mono">{store.upiId}</strong></p>
                <p>Helpline: <strong className="text-white">{store.phone}</strong></p>
                <p className="text-[11px] text-slate-400">Offline Unlock PIN: {previewLockDevice.masterPin}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Android APK & QR Provisioning Modal */}
      {inspectDevice && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden">
            <div className="bg-[#081833] text-white px-5 py-3.5 flex items-center justify-between">
              <span className="font-bold text-sm flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[#00C8B8]" />
                Android APK Provisioning & API Contract ({inspectDevice.enrollmentCode})
              </span>
              <button onClick={() => setInspectDevice(null)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs text-slate-700 max-h-[80vh] overflow-y-auto">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5">
                <p className="font-bold text-[#081833] mb-1">Hack-Free Device Owner Enrollment (`cell-buddyy-lock-apk`):</p>
                <ol className="list-decimal list-inside space-y-1 text-slate-700">
                  <li>
                    <strong>QR / Wireless ADB Provisioning:</strong> Enroll the APK as <code>Device Owner</code> before
                    handing over the phone (blocks Uninstall, Safe Mode, Factory Reset & USB Debugging).
                  </li>
                  <li>
                    <strong>3+3 Escalation + Offline Lock:</strong> APK runs WorkManager offline checks + receives FCM{' '}
                    <code>LOCK_DEVICE</code> / <code>UNLOCK_DEVICE</code> commands.
                  </li>
                  <li>
                    <strong>Offline PIN Fallback:</strong> Entering Master PIN{' '}
                    <code className="font-bold text-[#0066FF]">{inspectDevice.masterPin}</code> unlocks the phone offline.
                  </li>
                </ol>
              </div>

              <div>
                <p className="font-bold text-[#081833] mb-1">QR Provisioning Payload:</p>
                <pre className="bg-slate-900 text-teal-300 p-3 rounded-xl font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(JSON.parse(inspectDevice.qrPayload), null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
