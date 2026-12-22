import { Invoice, StoreProfile, EmiPlan, EmiInstallment } from '../types';
import { WIXFOX_BRAND } from './wixfoxPitch';

/**
 * Ultra-lightweight client-side Vector PDF 1.4 generator for Cell Buddyy CRM.
 * Generates real .pdf files (Invoice GST/Non-GST & EMI Payment Slip) with zero external dependencies.
 */
class CellBuddyPdfGenerator {
  private esc(text: string | number | undefined | null): string {
    if (text === undefined || text === null) return '';
    return String(text)
      .replace(/₹/g, 'Rs.')
      .replace(/[–—·]/g, '-')
      .replace(/[\r\n]+/g, ' ')
      .replace(/[^\x20-\x7E]/g, '')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  private amt(v: unknown): string {
    const n = Number(v);
    return (Number.isFinite(n) ? n : 0).toFixed(2);
  }

  private buildPdfBlob(contentStream: string): { blob: Blob; sizeKB: string } {
    const encoder = new TextEncoder();
    const streamBytes = encoder.encode(contentStream);
    const objs = [
      `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`,
      `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`,
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents 6 0 R /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> >>\nendobj\n`,
      `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`,
      `5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`
    ];

    const chunks: Uint8Array[] = [];
    const offsets: number[] = [0];
    let cursor = 0;
    const pushStr = (s: string) => {
      const b = encoder.encode(s);
      chunks.push(b);
      cursor += b.length;
    };

    pushStr('%PDF-1.4\n');
    for (const o of objs) {
      offsets.push(cursor);
      pushStr(o);
    }

    offsets.push(cursor);
    pushStr(`6 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
    chunks.push(streamBytes);
    cursor += streamBytes.length;
    pushStr(`\nendstream\nendobj\n`);

    const xrefOffset = cursor;
    pushStr(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    for (let i = 1; i < offsets.length; i++) {
      pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

    const totalLen = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const c of chunks) {
      out.set(c, pos);
      pos += c.length;
    }
    const blob = new Blob([out], { type: 'application/pdf' });
    return { blob, sizeKB: (blob.size / 1024).toFixed(1) };
  }

  public generateInvoicePdfBlob(invoice: Invoice, store: StoreProfile) {
    const isNonGst = invoice.billingMode === 'NON_GST';
    const lines: string[] = [];
    const text = (x: number, y: number, str: string, size = 10, bold = false, rgb = '0.05 0.09 0.2') => {
      lines.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb} rg ${x} ${y} Td (${this.esc(str)}) Tj ET`);
    };
    const rect = (x: number, y: number, w: number, h: number, rgb = '0.03 0.09 0.2') => {
      lines.push(`${rgb} rg ${x} ${y} ${w} ${h} re f`);
    };
    const hline = (y: number, rgb = '0.82 0.85 0.9') => {
      lines.push(`0.7 w ${rgb} RG 35 ${y} m 560 ${y} l S`);
    };

    // Header Banner (#081833)
    rect(35, 745, 525, 65, '0.031 0.094 0.200');
    text(48, 785, store.name.toUpperCase(), 16, true, '1 1 1');
    text(48, 769, store.tagline, 8.5, false, '0 0.784 0.722');
    text(48, 755, `${store.address} | Mo: ${store.phone}`, 8, false, '0.85 0.9 0.98');

    // Invoice Type Badge
    const badgeText = isNonGst ? 'CASH MEMO (NON-GST)' : 'GST TAX INVOICE';
    rect(410, 772, 138, 22, isNonGst ? '1 0.42 0.29' : '0 0.4 1');
    text(418, 779, badgeText, 9.5, true, '1 1 1');
    text(410, 756, `Bill No: ${invoice.invoiceNumber}`, 8.5, true, '1 1 1');

    // Store GSTIN & Invoice Meta
    let y = 725;
    if (!isNonGst) {
      text(35, y, `Supplier GSTIN: ${store.gstin} | State: ${store.state} (${store.stateCode})`, 9, true);
    } else {
      text(35, y, `Non-GST Bill / Cash Memo | State: ${store.state} (${store.stateCode})`, 9, true);
    }
    text(410, y, `Date: ${invoice.date} | Mode: ${invoice.paymentMode}`, 9, false);

    hline(714);

    // Customer Box
    y = 696;
    text(35, y, 'BILLED TO (CUSTOMER & KYC):', 8.5, true, '0.35 0.4 0.5');
    text(35, y - 14, invoice.customerName, 11, true);
    text(35, y - 27, `${invoice.customerAddress} | Mobile: ${invoice.customerPhone}`, 8.5);
    text(
      35,
      y - 40,
      `Aadhaar: ${invoice.customerAadhaar || 'N/A'} | PAN: ${invoice.customerPan || 'N/A'}${
        invoice.customerGstin && !isNonGst ? ` | GSTIN: ${invoice.customerGstin}` : ''
      }`,
      8.5
    );

    // Table Header
    y = 630;
    rect(35, y, 525, 20, '0.031 0.094 0.200');
    text(42, y + 6, '#', 8.5, true, '1 1 1');
    text(62, y + 6, 'Item & IMEI', 8.5, true, '1 1 1');
    text(310, y + 6, 'HSN', 8.5, true, '1 1 1');
    text(355, y + 6, 'Qty', 8.5, true, '1 1 1');
    text(395, y + 6, 'Rate', 8.5, true, '1 1 1');
    if (!isNonGst) text(455, y + 6, 'GST', 8.5, true, '1 1 1');
    text(500, y + 6, 'Total', 8.5, true, '1 1 1');

    // Items
    y = 610;
    for (let i = 0; i < invoice.items.length && i < 8; i++) {
      const it = invoice.items[i];
      text(42, y, String(i + 1), 8.5);
      text(62, y, it.productName.slice(0, 44), 9, true);
      text(310, y, it.hsnCode, 8.5);
      text(358, y, String(it.quantity), 8.5);
      text(395, y, this.amt(it.rate), 8.5);
      if (!isNonGst) text(455, y, `${it.gstRate}%`, 8.5);
      text(500, y, this.amt(it.lineTotal), 9, true);
      if (it.imei1) {
        y -= 12;
        text(62, y, `IMEI 1: ${it.imei1}${it.imei2 ? ` | IMEI 2: ${it.imei2}` : ''}`, 7.5, false, '0.35 0.4 0.5');
      }
      y -= 16;
      hline(y + 6, '0.92 0.94 0.97');
    }

    // Totals
    y = Math.min(y - 10, 430);
    if (!isNonGst) {
      if (invoice.isInterState) {
        text(360, y, `IGST Total: Rs. ${this.amt(invoice.igstTotal)}`, 9);
      } else {
        text(360, y, `CGST: Rs. ${this.amt(invoice.cgstTotal)} | SGST: Rs. ${this.amt(invoice.sgstTotal)}`, 9);
      }
      y -= 14;
      text(360, y, `Taxable: Rs. ${this.amt(invoice.taxableTotal)} | GST: Rs. ${this.amt(invoice.totalGst)}`, 9);
      y -= 16;
    } else {
      text(35, y, 'Non-GST Bill / Cash Memo (Issued without GST calculation)', 8.5, true, '0.8 0.3 0.1');
    }

    rect(355, y - 6, 205, 22, '0.94 0.96 0.99');
    text(362, y + 1, `GRAND TOTAL: Rs. ${this.amt(invoice.grandTotal)}`, 11, true, '0.031 0.094 0.200');

    y -= 26;
    text(35, y, `Amount in Words: ${invoice.amountInWords}`, 8.5, true);
    text(362, y, `Paid: Rs. ${this.amt(invoice.amountPaid)} | Due: Rs. ${this.amt(invoice.amountDue)}`, 8.5, true, '0 0.45 0.25');

    // Bank & Signature
    y -= 36;
    hline(y + 18);
    text(35, y, `Bank: ${store.bankName} | A/C: ${store.accountNo} | IFSC: ${store.ifsc} | UPI: ${store.upiId}`, 8);
    text(430, y - 28, `For, ${store.name}`, 8.5, true);
    text(430, y - 42, 'Authorized Signatory', 8, false, '0.4 0.45 0.5');

    // WixFox Bottom Branding Strip
    rect(35, 38, 525, 34, '0.95 0.98 0.98');
    text(44, 58, `${WIXFOX_BRAND.name.toUpperCase()} - ${WIXFOX_BRAND.headline.slice(0, 82)}`, 7.5, true, '0 0.4 1');
    text(44, 45, `${WIXFOX_BRAND.location} | WhatsApp: ${WIXFOX_BRAND.phone} | ${WIXFOX_BRAND.website}`, 7.5, false, '0.35 0.4 0.5');

    const { blob, sizeKB } = this.buildPdfBlob(lines.join('\n'));
    const cleanInv = (invoice.invoiceNumber || 'INV').replace(/[^a-zA-Z0-9-_]/g, '_');
    const cleanCust = (invoice.customerName || 'Customer').replace(/[^a-zA-Z0-9-_]+/g, '_');
    return { blob, sizeKB, fileName: `CellBuddyy_${cleanInv}_${cleanCust}.pdf` };
  }

  public downloadInvoicePdf(invoice: Invoice, store: StoreProfile) {
    const { blob, fileName } = this.generateInvoicePdfBlob(invoice, store);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return fileName;
  }

  public generateEmiSlipPdfBlob(plan: EmiPlan, inst: EmiInstallment, store: StoreProfile) {
    const lines: string[] = [];
    const text = (x: number, y: number, str: string, size = 10, bold = false, rgb = '0.05 0.09 0.2') => {
      lines.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb} rg ${x} ${y} Td (${this.esc(str)}) Tj ET`);
    };
    const rect = (x: number, y: number, w: number, h: number, rgb = '0.031 0.094 0.200') => {
      lines.push(`${rgb} rg ${x} ${y} ${w} ${h} re f`);
    };

    rect(35, 745, 525, 60, '0.031 0.094 0.200');
    text(48, 782, `${store.name.toUpperCase()} - EMI PAYMENT SLIP`, 14, true, '1 1 1');
    text(48, 762, `Receipt: ${inst.receiptNo || `EMI-#${inst.installmentNo}`} | Paid Date: ${inst.paidDate || '-'}`, 9, false, '0 0.784 0.722');

    let y = 710;
    const rows = [
      ['Customer Name', `${plan.customerName} (${plan.customerPhone})`],
      ['Loan / Invoice Ref', `${plan.loanCode} (${plan.invoiceNumber})`],
      ['Device & IMEI', `${plan.deviceModel} | IMEI: ${plan.imei1}`],
      ['Installment No', `#${inst.installmentNo} of ${plan.tenureMonths}`],
      ['Payment Mode & Ref', `${inst.paymentMode || 'UPI'} (${inst.transactionRef || '-'})`],
      ['Amount Received', `Rs. ${this.amt(inst.amount)}`]
    ];
    for (const [k, v] of rows) {
      text(45, y, `${k}:`, 10, true, '0.35 0.4 0.5');
      text(190, y, v, 10, true);
      y -= 24;
    }

    rect(35, 500, 525, 32, '0.95 0.98 0.98');
    text(44, 518, `Software by ${WIXFOX_BRAND.name} | ${WIXFOX_BRAND.website} | ${WIXFOX_BRAND.phone}`, 8, true, '0 0.4 1');

    const { blob, sizeKB } = this.buildPdfBlob(lines.join('\n'));
    const fileName = `EMI_Slip_${plan.loanCode}_Inst${inst.installmentNo}.pdf`;
    return { blob, sizeKB, fileName };
  }
}

export const cellBuddyPdf = new CellBuddyPdfGenerator();
