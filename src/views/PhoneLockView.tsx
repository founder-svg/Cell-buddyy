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
  X
} from 'lucide-react';
import { PhoneLockDevice, LockStatus } from '../types';

interface PhoneLockViewProps {
  devices: PhoneLockDevice[];
  onUpdateStatus: (deviceId: string, status: LockStatus, customMessage?: string) => void;
  onRegenerateKey: (deviceId: string) => void;
}

export const PhoneLockView: React.FC<PhoneLockViewProps> = ({
  devices,
  onUpdateStatus,
  onRegenerateKey
}) => {
  const [inspectDevice, setInspectDevice] = useState<PhoneLockDevice | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="cb-gradient-bg rounded-2xl p-5 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FF6B4A]/20 text-[#FF6B4A] border border-[#FF6B4A]/40 text-[11px] font-bold mb-1.5">
            Dr. EMI Style MDM · Android APK Ready
          </span>
          <h1 className="text-xl font-black flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#00C8B8]" />
            Phone Lock Key Management System
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Manage IMEI-bound Lock Keys, Offline Unlock PINs, QR Provisioning payloads & Remote Lock/Unlock commands for EMI devices.
          </p>
        </div>

        <div className="flex gap-3 text-xs">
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

      {/* Device Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {devices.map((dev) => {
          const isLocked = dev.lockStatus === 'LOCKED';
          const isReleased = dev.lockStatus === 'RELEASED_NOC';
          const isReminder = dev.lockStatus === 'REMINDER_SENT';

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
                    <div className="flex items-center gap-2">
                      <h3 className="font-black text-sm text-[#081833]">
                        {dev.deviceBrand} {dev.deviceModel}
                      </h3>
                      <span className="font-mono text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-bold">
                        {dev.enrollmentCode}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Customer: <strong>{dev.customerName}</strong> ({dev.customerPhone})
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">IMEI 1: {dev.imei1}</p>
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

              {/* Keys & Telemetry */}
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

                {dev.simTamperAlert && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs text-amber-900 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      <strong>SIM Change Detected:</strong> Bound SIM ({dev.simBoundNumber}) was swapped or removed.
                    </span>
                  </div>
                )}

                <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
                  <span>Last APK Heartbeat: {dev.lastSyncAt}</span>
                  <span className="font-mono">APK {dev.apkVersion}</span>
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
                  {!isReleased && (
                    <button
                      onClick={() => onUpdateStatus(dev.id, 'REMINDER_SENT')}
                      className="bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold py-2 px-3 rounded-xl cursor-pointer"
                    >
                      Send Warning
                    </button>
                  )}
                  {!isReleased && (
                    <button
                      onClick={() => onUpdateStatus(dev.id, 'RELEASED_NOC')}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2 px-3 rounded-xl cursor-pointer"
                    >
                      Release NOC
                    </button>
                  )}
                  <button
                    onClick={() => setInspectDevice(dev)}
                    className="bg-[#081833] hover:bg-[#0066FF] text-white text-xs font-bold py-2 px-3 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" /> APK / QR Spec
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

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
                <p className="font-bold text-[#081833] mb-1">How the Android APK Communicates with Cell Buddyy CRM:</p>
                <ol className="list-decimal list-inside space-y-1 text-slate-700">
                  <li>
                    <strong>Enrollment (Device Owner / DPC):</strong> On a new phone (6-tap Welcome Screen QR) or via
                    Wireless ADB, the Android APK scans the JSON payload below and binds <code>IMEI1</code> +{' '}
                    <code>LockKey</code>.
                  </li>
                  <li>
                    <strong>FCM Push Commands:</strong> Clicking <em>Lock Phone</em> or <em>Unlock Phone</em> here
                    dispatches a Firebase Cloud Messaging (FCM) data message to <code>{inspectDevice.fcmToken}</code>.
                  </li>
                  <li>
                    <strong>Offline PIN Fallback:</strong> Even if the customer turns off mobile data/Wi-Fi, entering
                    Master PIN <code className="font-bold text-[#0066FF]">{inspectDevice.masterPin}</code> on the lock
                    screen unlocks the device offline.
                  </li>
                </ol>
              </div>

              <div>
                <p className="font-bold text-[#081833] mb-1">QR Provisioning Payload (For Android APK Scanner):</p>
                <pre className="bg-slate-900 text-teal-300 p-3 rounded-xl font-mono text-[11px] overflow-x-auto">
                  {JSON.stringify(JSON.parse(inspectDevice.qrPayload), null, 2)}
                </pre>
              </div>

              <div>
                <p className="font-bold text-[#081833] mb-1">FCM / REST Command Payload (Web CRM → Android APK):</p>
                <pre className="bg-slate-900 text-sky-300 p-3 rounded-xl font-mono text-[11px] overflow-x-auto">
{JSON.stringify(
  {
    to: inspectDevice.fcmToken,
    priority: 'high',
    data: {
      action: inspectDevice.lockStatus === 'LOCKED' ? 'LOCK_DEVICE' : 'UNLOCK_DEVICE',
      enrollmentCode: inspectDevice.enrollmentCode,
      imei1: inspectDevice.imei1,
      lockKey: inspectDevice.lockKey,
      lockMessage: inspectDevice.lockMessage
    }
  },
  null,
  2
)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
