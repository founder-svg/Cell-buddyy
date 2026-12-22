export interface GSTCalculationResult {
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTax: number;
  totalAmount: number;
}

const round2 = (n: number): number => Number(n.toFixed(2));

export function calculateLineGST(
  quantity: number,
  rate: number,
  discount: number = 0,
  gstRate: number = 18,
  isInterState: boolean = false,
  isNonGst: boolean = false
): GSTCalculationResult {
  const qty = Number.isFinite(Number(quantity)) ? Number(quantity) : 0;
  const lineRate = Number.isFinite(Number(rate)) ? Number(rate) : 0;
  const disc = Number.isFinite(Number(discount)) ? Number(discount) : 0;
  const slab = isNonGst ? 0 : (Number.isFinite(Number(gstRate)) ? Number(gstRate) : 0);

  const gross = qty * lineRate;
  const taxableAmount = round2(Math.max(0, gross - disc));

  let cgstAmount = 0;
  let sgstAmount = 0;
  let igstAmount = 0;

  if (!isNonGst && slab > 0) {
    if (isInterState) {
      igstAmount = round2((taxableAmount * slab) / 100);
    } else {
      const totalTax = round2((taxableAmount * slab) / 100);
      cgstAmount = round2((taxableAmount * (slab / 2)) / 100);
      sgstAmount = round2(totalTax - cgstAmount);
    }
  }

  const totalTax = round2(cgstAmount + sgstAmount + igstAmount);
  const totalAmount = round2(taxableAmount + totalTax);

  return {
    taxableAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    totalTax,
    totalAmount
  };
}

export function formatINR(val: number): string {
  const num = Number(val);
  if (!Number.isFinite(num)) return '₹0.00';
  return '₹' + num.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2
  });
}

export function numberToWordsINR(amount: number): string {
  const a = [
    '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ',
    'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ',
    'Seventeen ', 'Eighteen ', 'Nineteen '
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if (!Number.isFinite(amount)) amount = 0;
  const totalPaise = Math.round(Math.abs(amount) * 100);
  const num = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;

  if (num === 0 && paise === 0) return 'Zero Rupees Only';

  function inWords(n: number): string {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : ' ');
    if (n < 1000) return inWords(Math.floor(n / 100)) + 'Hundred ' + (n % 100 !== 0 ? 'and ' + inWords(n % 100) : '');
    if (n < 100000) return inWords(Math.floor(n / 1000)) + 'Thousand ' + (n % 1000 !== 0 ? inWords(n % 1000) : '');
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + 'Lakh ' + (n % 100000 !== 0 ? inWords(n % 100000) : '');
    return inWords(Math.floor(n / 10000000)) + 'Crore ' + (n % 10000000 !== 0 ? inWords(n % 10000000) : '');
  }

  let words = inWords(num).trim() + ' Rupees';
  if (paise > 0) {
    words += ' and ' + inWords(paise).trim() + ' Paise';
  }
  return words + ' Only';
}
