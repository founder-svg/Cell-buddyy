import { PhoneLockDevice, StoreProfile } from '../types';

export const DEFAULT_SUPABASE_URL = 'https://unmlktxrykqutsgnjqob.supabase.co';
export const DEFAULT_SUPABASE_KEY = 'sb_publishable_HSMsgPaXzSUQahe5WtKzyQ_0xC934iG';
const STORAGE_SB_KEY = 'cell_buddyy_supabase_config';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function getSupabaseConfig(): SupabaseConfig {
  try {
    const raw = localStorage.getItem(STORAGE_SB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        url: (parsed.url || DEFAULT_SUPABASE_URL).replace(/\/$/, ''),
        anonKey: (parsed.anonKey || DEFAULT_SUPABASE_KEY).trim()
      };
    }
  } catch {
    // ignore
  }
  return { url: DEFAULT_SUPABASE_URL, anonKey: DEFAULT_SUPABASE_KEY };
}

export function saveSupabaseConfig(cfg: SupabaseConfig) {
  localStorage.setItem(
    STORAGE_SB_KEY,
    JSON.stringify({ url: cfg.url.replace(/\/$/, ''), anonKey: cfg.anonKey.trim() })
  );
}

export async function syncDeviceToSupabase(
  device: PhoneLockDevice,
  store: StoreProfile
): Promise<{ ok: boolean; error?: string }> {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return { ok: false, error: 'Missing Supabase Publishable Key' };

  try {
    const res = await fetch(`${url}/rest/v1/phone_locks?on_conflict=id`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({
        id: device.id,
        enrollment_code: device.enrollmentCode,
        customer_name: device.customerName,
        customer_phone: device.customerPhone,
        device_brand: device.deviceBrand,
        device_model: device.deviceModel,
        lock_key: device.lockKey,
        master_pin: device.masterPin,
        lock_status: device.lockStatus,
        next_due_date: device.nextDueDate,
        due_amount: device.dueAmount || 0,
        pre_due_reminders_sent: device.preDueRemindersSent || 0,
        post_due_reminders_sent: device.postDueRemindersSent || 0,
        store_name: store.name,
        store_phone: store.phone,
        store_upi: store.upiId,
        lock_message: device.lockMessage,
        updated_at: new Date().toISOString()
      })
    });
    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, error: `${res.status}: ${txt}` };
    }
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network error' };
  }
}

export async function fetchDevicesFromSupabase(): Promise<PhoneLockDevice[] | null> {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return null;
  try {
    const res = await fetch(`${url}/rest/v1/phone_locks?select=*&order=updated_at.desc`, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`
      }
    });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return null;
    return rows.map((r: any) => ({
      id: r.id,
      enrollmentCode: r.enrollment_code,
      emiPlanId: r.id,
      customerId: r.id,
      customerName: r.customer_name,
      customerPhone: r.customer_phone,
      deviceBrand: r.device_brand,
      deviceModel: r.device_model,
      imei1: 'SYNCED',
      lockKey: r.lock_key,
      masterPin: r.master_pin,
      fcmToken: 'supabase_live_sync',
      apkVersion: 'v1.0.0-dpc',
      lockStatus: r.lock_status,
      lastSyncAt: (r.updated_at || '').slice(0, 16).replace('T', ' '),
      simBoundNumber: r.customer_phone,
      simTamperAlert: Boolean(r.tamper_alert),
      tamperAlert: r.tamper_alert || '',
      lastHeartbeat: r.last_heartbeat ? String(r.last_heartbeat).slice(0, 16).replace('T', ' ') : undefined,
      isDeviceOwner: Boolean(r.is_device_owner),
      nextDueDate: r.next_due_date || '',
      dueAmount: Number(r.due_amount) || 0,
      preDueRemindersSent: Number(r.pre_due_reminders_sent) || 0,
      postDueRemindersSent: Number(r.post_due_reminders_sent) || 0,
      lockMessage: r.lock_message || '',
      qrPayload: JSON.stringify({
        app: 'com.cellbuddyy.emilock',
        enrollmentCode: r.enrollment_code,
        lockKey: r.lock_key,
        supabaseUrl: url
      })
    }));
  } catch {
    return null;
  }
}

export async function deleteDeviceFromSupabase(deviceId: string): Promise<{ ok: boolean; error?: string }> {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return { ok: false, error: 'Missing Supabase key' };
  try {
    const res = await fetch(`${url}/rest/v1/phone_locks?id=eq.${encodeURIComponent(deviceId)}`, {
      method: 'DELETE',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`
      }
    });
    if (!res.ok) {
      return { ok: false, error: `${res.status}` };
    }
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network error' };
  }
}
