import { useState, useEffect, useCallback } from 'react';
import {
  StoreProfile,
  StockItem,
  Customer,
  Invoice,
  EmiPlan,
  PhoneLockDevice,
  LockStatus,
  AutopayStatus
} from '../types';
import {
  DEFAULT_STORE_PROFILE,
  INITIAL_STOCK,
  INITIAL_CUSTOMERS,
  INITIAL_INVOICES,
  INITIAL_EMI_PLANS,
  INITIAL_LOCK_DEVICES
} from '../data/seedData';
import { syncDeviceToSupabase, deleteDeviceFromSupabase } from '../services/supabaseSync';

const STORAGE_KEY = 'cell_buddyy_crm_v1';

interface CrmState {
  store: StoreProfile;
  stock: StockItem[];
  customers: Customer[];
  invoices: Invoice[];
  emiPlans: EmiPlan[];
  lockDevices: PhoneLockDevice[];
}

function loadState(): CrmState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        store: parsed.store || DEFAULT_STORE_PROFILE,
        stock: Array.isArray(parsed.stock)
          ? parsed.stock.map((s: any) => ({
              ...s,
              condition: s.condition || 'First Hand (New)',
              category: s.category === 'Accessory' ? 'Other Accessory' : s.category || 'Smartphone',
              quantity: typeof s.quantity === 'number' ? s.quantity : 1
            }))
          : INITIAL_STOCK,
        customers: Array.isArray(parsed.customers) ? parsed.customers : INITIAL_CUSTOMERS,
        invoices: Array.isArray(parsed.invoices) ? parsed.invoices : INITIAL_INVOICES,
        emiPlans: Array.isArray(parsed.emiPlans) ? parsed.emiPlans : INITIAL_EMI_PLANS,
        lockDevices: Array.isArray(parsed.lockDevices)
          ? parsed.lockDevices.map((d: any) => ({
              ...d,
              nextDueDate: d.nextDueDate || new Date().toISOString().slice(0, 10),
              dueAmount: typeof d.dueAmount === 'number' ? d.dueAmount : 0,
              preDueRemindersSent: typeof d.preDueRemindersSent === 'number' ? d.preDueRemindersSent : 0,
              postDueRemindersSent: typeof d.postDueRemindersSent === 'number' ? d.postDueRemindersSent : 0
            }))
          : INITIAL_LOCK_DEVICES
      };
    }
  } catch {
    // Fallback to seed data
  }
  return {
    store: DEFAULT_STORE_PROFILE,
    stock: INITIAL_STOCK,
    customers: INITIAL_CUSTOMERS,
    invoices: INITIAL_INVOICES,
    emiPlans: INITIAL_EMI_PLANS,
    lockDevices: INITIAL_LOCK_DEVICES
  };
}

export function generateLockKey(): string {
  const seg1 = Math.floor(1000 + Math.random() * 9000);
  const seg2 = Math.floor(1000 + Math.random() * 9000);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const suf = chars[Math.floor(Math.random() * chars.length)] + chars[Math.floor(Math.random() * chars.length)];
  return `CB-${seg1}-${seg2}-${suf}`;
}

export function generateMasterPin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function useCellBuddyStore() {
  const [state, setState] = useState<CrmState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const updateStore = useCallback((store: StoreProfile) => {
    setState((prev) => ({ ...prev, store }));
  }, []);

  const addStockItem = useCallback((item: Omit<StockItem, 'id'>) => {
    const newItem: StockItem = { ...item, id: `stk-${Date.now()}` };
    setState((prev) => ({ ...prev, stock: [newItem, ...prev.stock] }));
    return newItem;
  }, []);

  const updateStockQuantity = useCallback((stockId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      stock: prev.stock.map((s) =>
        s.id === stockId ? { ...s, quantity: Math.max(0, (s.quantity || 0) + delta) } : s
      )
    }));
  }, []);

  const addCustomer = useCallback((customer: Omit<Customer, 'id' | 'createdAt'>) => {
    const newCust: Customer = {
      ...customer,
      id: `cust-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10)
    };
    setState((prev) => ({ ...prev, customers: [newCust, ...prev.customers] }));
    return newCust;
  }, []);

  const createInvoiceWithOptionalEmi = useCallback(
    (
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
    ) => {
      setState((prev) => {
        const deductMap = new Map<string, number>();
        for (const s of soldStockItems) {
          deductMap.set(s.stockId, (deductMap.get(s.stockId) || 0) + s.quantity);
        }
        const nextStock = prev.stock.map((s) => {
          const used = deductMap.get(s.id) || 0;
          return used > 0 ? { ...s, quantity: Math.max(0, (s.quantity || 0) - used) } : s;
        });

        let nextEmiPlans = prev.emiPlans;
        let nextLockDevices = prev.lockDevices;
        let finalInvoice = { ...invoice };

        if (emiSetup) {
          const loanAmount = Math.max(0, invoice.grandTotal - emiSetup.downPayment);
          const totalInterest = (loanAmount * emiSetup.interestRateMonthly * emiSetup.tenureMonths) / 100;
          const monthlyEmi = Math.ceil((loanAmount + totalInterest) / emiSetup.tenureMonths);
          const emiId = `emi-${Date.now()}`;
          const lockId = `lock-${Date.now()}`;
          const primaryItem = invoice.items[0];
          const primaryStock = prev.stock.find((s) => s.id === soldStockItems[0]?.stockId);

          const installments = Array.from({ length: emiSetup.tenureMonths }, (_, idx) => {
            const d = new Date(invoice.date);
            d.setMonth(d.getMonth() + idx + 1);
            return {
              installmentNo: idx + 1,
              dueDate: d.toISOString().slice(0, 10),
              amount: monthlyEmi,
              status: 'Due' as const
            };
          });

          const newEmi: EmiPlan = {
            id: emiId,
            loanCode: `EMI-2026-${String(prev.emiPlans.length + 101)}`,
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            customerId: invoice.customerId,
            customerName: invoice.customerName,
            customerPhone: invoice.customerPhone,
            deviceModel: primaryItem?.productName || 'Mobile Device',
            imei1: primaryItem?.imei1 || 'N/A',
            totalPrice: invoice.grandTotal,
            downPayment: emiSetup.downPayment,
            loanAmount,
            interestRateMonthly: emiSetup.interestRateMonthly,
            tenureMonths: emiSetup.tenureMonths,
            monthlyEmi,
            startDate: invoice.date,
            autopayStatus: emiSetup.autopayStatus,
            autopayMandateId:
              emiSetup.autopayStatus === 'ACTIVE'
                ? `UPI-MANDATE-${Math.floor(10000 + Math.random() * 90000)}`
                : undefined,
            autopayUpiOrBank: emiSetup.autopayUpiOrBank,
            lockDeviceId: lockId,
            installments
          };

          finalInvoice.emiPlanId = emiId;
          nextEmiPlans = [newEmi, ...prev.emiPlans];

          if (emiSetup.enablePhoneLock) {
            const enrollmentCode = `CB-KEY-${Math.floor(1000 + Math.random() * 9000)}`;
            const lockKey = generateLockKey();
            const imei1 = primaryItem?.imei1 || 'PENDING-IMEI';
            const newLock: PhoneLockDevice = {
              id: lockId,
              enrollmentCode,
              emiPlanId: emiId,
              customerId: invoice.customerId,
              customerName: invoice.customerName,
              customerPhone: invoice.customerPhone,
              deviceBrand: primaryStock?.brand || 'Android',
              deviceModel: primaryStock?.model || primaryItem?.productName || 'Smartphone',
              imei1,
              imei2: primaryItem?.imei2,
              lockKey,
              masterPin: generateMasterPin(),
              fcmToken: `fcm_pending_${Date.now().toString(36)}`,
              apkVersion: 'v1.0.0-dpc',
              lockStatus: 'ACTIVE_UNLOCKED',
              lastSyncAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
              simBoundNumber: invoice.customerPhone,
              simTamperAlert: false,
              nextDueDate: installments[0]?.dueDate || invoice.date,
              dueAmount: monthlyEmi,
              preDueRemindersSent: 0,
              postDueRemindersSent: 0,
              lockMessage: `EMI Due! Please pay ₹${monthlyEmi.toLocaleString('en-IN')} to ${prev.store.name} (${prev.store.phone}) to unlock.`,
              qrPayload: JSON.stringify({
                app: 'com.cellbuddyy.emilock',
                enrollmentCode,
                imei1,
                lockKey,
                apiBase: 'https://api.cellbuddyy.in/v1/device'
              })
            };
            nextLockDevices = [newLock, ...prev.lockDevices];
          }
        }

        return {
          ...prev,
          stock: nextStock,
          invoices: [finalInvoice, ...prev.invoices],
          emiPlans: nextEmiPlans,
          lockDevices: nextLockDevices
        };
      });
    },
    []
  );

  const payEmiInstallment = useCallback(
    (emiPlanId: string, installmentNo: number, mode: 'Cash' | 'UPI' | 'AutoPay', ref?: string) => {
      const today = new Date().toISOString().slice(0, 10);
      const receiptNo = `SLP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

      setState((prev) => {
        const nextEmiPlans = prev.emiPlans.map((plan) => {
          if (plan.id !== emiPlanId) return plan;
          return {
            ...plan,
            installments: plan.installments.map((inst) =>
              inst.installmentNo === installmentNo
                ? {
                    ...inst,
                    status: 'Paid' as const,
                    paidDate: today,
                    paymentMode: mode,
                    receiptNo,
                    transactionRef: ref || `${mode.toUpperCase()}-${Date.now().toString().slice(-6)}`
                  }
                : inst
            )
          };
        });

        // Auto-unlock device if it was locked/reminded
        const targetPlan = nextEmiPlans.find((p) => p.id === emiPlanId);
        const allPaid = targetPlan?.installments.every((i) => i.status === 'Paid');

        const nextLocks = prev.lockDevices.map((dev) => {
          if (dev.emiPlanId !== emiPlanId) return dev;
          return {
            ...dev,
            lockStatus: (allPaid ? 'RELEASED_NOC' : 'ACTIVE_UNLOCKED') as LockStatus,
            lastSyncAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
          };
        });

        return { ...prev, emiPlans: nextEmiPlans, lockDevices: nextLocks };
      });
    },
    []
  );

  const toggleAutopay = useCallback((emiPlanId: string, status: AutopayStatus, handle?: string) => {
    setState((prev) => ({
      ...prev,
      emiPlans: prev.emiPlans.map((p) =>
        p.id === emiPlanId
          ? {
              ...p,
              autopayStatus: status,
              autopayUpiOrBank: handle ?? p.autopayUpiOrBank,
              autopayMandateId:
                status === 'ACTIVE'
                  ? p.autopayMandateId || `UPI-MANDATE-${Math.floor(10000 + Math.random() * 90000)}`
                  : p.autopayMandateId
            }
          : p
      )
    }));
  }, []);

  const updateLockDeviceStatus = useCallback(
    (deviceId: string, lockStatus: LockStatus, customMessage?: string) => {
      setState((prev) => {
        const nextLocks = prev.lockDevices.map((d) =>
          d.id === deviceId
            ? {
                ...d,
                lockStatus,
                lockMessage: customMessage ?? d.lockMessage,
                lastSyncAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
              }
            : d
        );
        const updated = nextLocks.find((d) => d.id === deviceId);
        if (updated) void syncDeviceToSupabase(updated, prev.store);
        return { ...prev, lockDevices: nextLocks };
      });
    },
    []
  );

  const addTestLockDevice = useCallback(
    (input: {
      customerName: string;
      customerPhone: string;
      deviceBrand: string;
      deviceModel: string;
      dueAmount: number;
      nextDueDate: string;
    }) => {
      const enrollmentCode = `CB-KEY-${Math.floor(1000 + Math.random() * 9000)}`;
      const lockKey = generateLockKey();
      const masterPin = generateMasterPin();
      const newDev: PhoneLockDevice = {
        id: `lock-${Date.now()}`,
        enrollmentCode,
        emiPlanId: `emi-${Date.now()}`,
        customerId: `cust-${Date.now()}`,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        deviceBrand: input.deviceBrand || 'Android',
        deviceModel: input.deviceModel || 'Smartphone',
        imei1: 'DEVICE-BOUND',
        lockKey,
        masterPin,
        fcmToken: 'supabase_live_sync',
        apkVersion: 'v1.0.0-dpc',
        lockStatus: 'ACTIVE_UNLOCKED',
        lastSyncAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        simBoundNumber: input.customerPhone,
        simTamperAlert: false,
        nextDueDate: input.nextDueDate || new Date().toISOString().slice(0, 10),
        dueAmount: input.dueAmount || 0,
        preDueRemindersSent: 0,
        postDueRemindersSent: 0,
        lockMessage: `Pay your due EMI of ₹${(input.dueAmount || 0).toLocaleString('en-IN')} to unlock.`,
        qrPayload: JSON.stringify({
          app: 'com.cellbuddyy.emilock',
          enrollmentCode,
          lockKey
        })
      };
      setState((prev) => {
        void syncDeviceToSupabase(newDev, prev.store);
        return { ...prev, lockDevices: [newDev, ...prev.lockDevices] };
      });
      return newDev;
    },
    []
  );

  const sendLockReminder = useCallback((deviceId: string, stage: 'PRE_DUE' | 'POST_DUE') => {
    setState((prev) => {
      const nextLocks = prev.lockDevices.map((d) => {
        if (d.id !== deviceId) return d;
        const pre = stage === 'PRE_DUE' ? Math.min(3, (d.preDueRemindersSent || 0) + 1) : d.preDueRemindersSent || 0;
        const post = stage === 'POST_DUE' ? Math.min(3, (d.postDueRemindersSent || 0) + 1) : d.postDueRemindersSent || 0;
        return {
          ...d,
          preDueRemindersSent: pre,
          postDueRemindersSent: post,
          lockStatus: (stage === 'POST_DUE' && d.lockStatus === 'ACTIVE_UNLOCKED'
            ? 'REMINDER_SENT'
            : d.lockStatus) as LockStatus,
          lastSyncAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
        };
      });
      const updated = nextLocks.find((d) => d.id === deviceId);
      if (updated) void syncDeviceToSupabase(updated, prev.store);
      return { ...prev, lockDevices: nextLocks };
    });
  }, []);

  const deleteLockDevice = useCallback((deviceId: string) => {
    void deleteDeviceFromSupabase(deviceId);
    setState((prev) => ({
      ...prev,
      lockDevices: prev.lockDevices.filter((d) => d.id !== deviceId)
    }));
  }, []);

  const regenerateLockKey = useCallback((deviceId: string) => {
    setState((prev) => ({
      ...prev,
      lockDevices: prev.lockDevices.map((d) => {
        if (d.id !== deviceId) return d;
        const newKey = generateLockKey();
        return {
          ...d,
          lockKey: newKey,
          masterPin: generateMasterPin(),
          qrPayload: JSON.stringify({
            app: 'com.cellbuddyy.emilock',
            enrollmentCode: d.enrollmentCode,
            imei1: d.imei1,
            lockKey: newKey,
            apiBase: 'https://api.cellbuddyy.in/v1/device'
          })
        };
      })
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      store: DEFAULT_STORE_PROFILE,
      stock: INITIAL_STOCK,
      customers: INITIAL_CUSTOMERS,
      invoices: INITIAL_INVOICES,
      emiPlans: INITIAL_EMI_PLANS,
      lockDevices: INITIAL_LOCK_DEVICES
    });
  }, []);

  return {
    ...state,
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
  };
}
