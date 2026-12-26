export type BillingMode = 'GST' | 'NON_GST';

export type PaymentMode = 'Cash' | 'UPI' | 'Card' | 'EMI Finance' | 'Mixed';

export type LockStatus = 'ACTIVE_UNLOCKED' | 'REMINDER_SENT' | 'LOCKED' | 'RELEASED_NOC';

export type AutopayStatus = 'ACTIVE' | 'PENDING' | 'PAUSED' | 'NOT_ENROLLED';

export interface StoreProfile {
  name: string;
  tagline: string;
  gstin: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  bankName: string;
  accountNo: string;
  ifsc: string;
  upiId: string;
}

export type StockCategory =
  | 'Smartphone'
  | 'Tablet'
  | 'Smartwatch'
  | 'Laptop'
  | 'Audio / Earbuds'
  | 'Charger / Cable'
  | 'Cover / Tempered'
  | 'Other Accessory';

export type StockCondition =
  | 'First Hand (New)'
  | 'Second Hand (Used)'
  | 'Refurbished'
  | 'Demo / Open Box';

export interface StockItem {
  id: string;
  brand: string;
  model: string;
  variant: string; // e.g., 8GB/128GB · Midnight Black
  category: StockCategory;
  condition: StockCondition;
  quantity: number;
  hsnCode: string; // e.g. 8517 for mobile phones
  gstRate: number; // e.g. 18
  purchasePrice: number;
  salePrice: number;
  supplierName: string;
  purchaseDate: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  altPhone?: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  gstin?: string;
  aadhaarNumber: string; // 12-digit Aadhaar
  panNumber: string; // 10-char PAN
  kycVerified: boolean;
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  stockId?: string;
  productName: string;
  imei1?: string;
  imei2?: string;
  hsnCode: string;
  quantity: number;
  rate: number;
  discount: number;
  gstRate: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  lineTotal: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  billingMode: BillingMode;
  type: 'Tax Invoice' | 'Cash Memo';
  date: string;
  dueDate: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerState: string;
  customerStateCode: string;
  customerGstin?: string;
  customerAadhaar?: string;
  customerPan?: string;
  isInterState: boolean;
  items: InvoiceItem[];
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  totalGst: number;
  roundOff: number;
  grandTotal: number;
  amountInWords: string;
  paymentMode: PaymentMode;
  amountPaid: number;
  amountDue: number;
  status: 'Paid' | 'Partial' | 'EMI Active' | 'Unpaid';
  emiPlanId?: string;
  notes?: string;
}

export interface EmiInstallment {
  installmentNo: number;
  dueDate: string;
  amount: number;
  status: 'Paid' | 'Due' | 'Overdue';
  paidDate?: string;
  paymentMode?: 'Cash' | 'UPI' | 'AutoPay';
  receiptNo?: string;
  transactionRef?: string;
}

export interface EmiPlan {
  id: string;
  loanCode: string;
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deviceModel: string;
  imei1: string;
  totalPrice: number;
  downPayment: number;
  loanAmount: number;
  interestRateMonthly: number;
  tenureMonths: number;
  monthlyEmi: number;
  startDate: string;
  autopayStatus: AutopayStatus;
  autopayMandateId?: string;
  autopayUpiOrBank?: string;
  installments: EmiInstallment[];
  lockDeviceId: string;
}

export interface PhoneLockDevice {
  id: string;
  enrollmentCode: string;
  emiPlanId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deviceBrand: string;
  deviceModel: string;
  imei1: string;
  imei2?: string;
  lockKey: string; // Offline/Online 8-digit or alphanumeric Lock Key
  masterPin: string; // 6-digit technician unlock PIN
  fcmToken: string; // Simulated/linked FCM token for Android APK
  apkVersion: string;
  lockStatus: LockStatus;
  lastSyncAt: string;
  simBoundNumber: string;
  simTamperAlert: boolean;
  tamperAlert?: string;
  lastHeartbeat?: string;
  isDeviceOwner?: boolean;
  nextDueDate: string;
  dueAmount: number;
  preDueRemindersSent: number; // 0 to 3 before due date
  postDueRemindersSent: number; // 0 to 3 after due date
  lockMessage: string;
  qrPayload: string;
}
