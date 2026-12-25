/**
 * Android PWA Bluetooth Thermal Printer Utility (Xprinter 58mm / 80mm)
 * Supports:
 * 1. Direct Web Bluetooth (BLE) - auto-detects common Xprinter / ESC-POS GATT services & writable characteristics,
 *    uses safe 100-byte chunks with pacing so Xprinter BLE buffer never drops bytes, and caches the connection.
 * 2. RawBT Android Intent (`rawbt:base64,...`) - for Classic Bluetooth (SPP) Xprinter models on Android PWA.
 */

const KNOWN_PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb', // Standard BLE thermal printer
  '49535343-fe7d-4ae5-8fa9-9fafd205e455', // ISSC / Microchip BLE (very common on Xprinter)
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2', // Common Chinese thermal printer BLE
  '0000ff00-0000-1000-8000-00805f9b34fb', // Generic thermal BLE
  '0000ffe0-0000-1000-8000-00805f9b34fb', // HM-10 / transparent UART BLE
  '0000ae00-0000-1000-8000-00805f9b34fb', // Alternate Xprinter BLE
];

let cachedDevice = null;
let cachedCharacteristic = null;
const connectionListeners = new Set();

const notifyListeners = () => {
  const status = getBluetoothStatus();
  connectionListeners.forEach((cb) => {
    try {
      cb(status);
    } catch {
      // ignore listener errors
    }
  });
};

export function subscribeBluetoothStatus(listener) {
  connectionListeners.add(listener);
  listener(getBluetoothStatus());
  return () => connectionListeners.delete(listener);
}

export function isWebBluetoothSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.bluetooth);
}

export function isAndroidDevice() {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
}

export function getPrinterSettings() {
  if (typeof window === 'undefined') {
    return { paperWidth: '80', mode: 'ble' };
  }
  return {
    paperWidth: localStorage.getItem('bt_paper_width') || '80', // '80' (48 cols) or '58' (32 cols)
    mode: localStorage.getItem('bt_print_mode') || 'ble', // 'ble' or 'rawbt'
  };
}

export function savePrinterSettings({ paperWidth, mode }) {
  if (typeof window === 'undefined') return;
  if (paperWidth) localStorage.setItem('bt_paper_width', paperWidth);
  if (mode) localStorage.setItem('bt_print_mode', mode);
  notifyListeners();
}

export function getBluetoothStatus() {
  const settings = getPrinterSettings();
  const connected = Boolean(cachedDevice?.gatt?.connected && cachedCharacteristic);
  return {
    supported: isWebBluetoothSupported(),
    isAndroid: isAndroidDevice(),
    connected,
    deviceName: connected ? (cachedDevice?.name || 'Xprinter Bluetooth') : '',
    paperWidth: settings.paperWidth,
    mode: settings.mode,
  };
}

function getActiveCompanyName() {
  if (typeof window === 'undefined') return 'BR JEWELLERS';
  const name = localStorage.getItem('activeCompanyName');
  return (name && name.trim()) ? name.trim().toUpperCase() : 'BR JEWELLERS';
}

// Sanitize to clean ASCII for ESC/POS thermal printers (avoids garbled UTF-8 glyphs on Xprinter)
function toAscii(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/₹/g, 'Rs.')
    .replace(/–|—/g, '-')
    .replace(/×/g, 'x')
    .replace(/[^\x20-\x7E\n]/g, '');
}

function getCols() {
  return getPrinterSettings().paperWidth === '58' ? 32 : 48;
}

function padRight(str, len) {
  const s = toAscii(str);
  if (s.length >= len) return s.slice(0, len);
  return s + ' '.repeat(len - s.length);
}

function padLeft(str, len) {
  const s = toAscii(str);
  if (s.length >= len) return s.slice(0, len);
  return ' '.repeat(len - s.length) + s;
}

function twoCol(left, right, cols = getCols()) {
  const l = toAscii(left);
  const r = toAscii(right);
  const space = cols - l.length - r.length;
  if (space >= 1) return l + ' '.repeat(space) + r;
  const maxLeft = Math.max(4, cols - r.length - 1);
  return l.slice(0, maxLeft) + ' ' + r;
}

// ESC/POS byte builder
class EscPosBuilder {
  constructor() {
    this.chunks = [];
    this.encoder = new TextEncoder();
    this.cols = getCols();
    this.raw([0x1B, 0x40]); // ESC @ Initialize printer
  }

  raw(bytes) {
    this.chunks.push(new Uint8Array(bytes));
    return this;
  }

  alignLeft() {
    return this.raw([0x1B, 0x61, 0x00]);
  }

  alignCenter() {
    return this.raw([0x1B, 0x61, 0x01]);
  }

  alignRight() {
    return this.raw([0x1B, 0x61, 0x02]);
  }

  bold(on = true) {
    return this.raw([0x1B, 0x45, on ? 0x01 : 0x00]);
  }

  sizeNormal() {
    return this.raw([0x1D, 0x21, 0x00]);
  }

  sizeDoubleHeight() {
    return this.raw([0x1D, 0x21, 0x01]);
  }

  sizeDouble() {
    return this.raw([0x1D, 0x21, 0x11]);
  }

  line(text = '') {
    this.chunks.push(this.encoder.encode(toAscii(text) + '\n'));
    return this;
  }

  divider(char = '-') {
    return this.line(char.repeat(this.cols));
  }

  twoCol(left, right) {
    return this.line(twoCol(left, right, this.cols));
  }

  feed(lines = 3) {
    return this.raw([0x1B, 0x64, lines]);
  }

  cut() {
    this.feed(4);
    return this.raw([0x1D, 0x56, 0x42, 0x00]); // Partial cut (supported on Xprinter 80mm; ignored safely on 58mm)
  }

  build() {
    const totalLen = this.chunks.reduce((sum, c) => sum + c.length, 0);
    const out = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of this.chunks) {
      out.set(c, offset);
      offset += c.length;
    }
    return out;
  }
}

async function findWritableCharacteristic(server) {
  const services = await server.getPrimaryServices();
  for (const service of services) {
    try {
      const characteristics = await service.getCharacteristics();
      // Prefer writeWithoutResponse (fastest on Xprinter BLE)
      const writeNoResp = characteristics.find((c) => c.properties?.writeWithoutResponse);
      if (writeNoResp) return writeNoResp;
      const writeWithResp = characteristics.find((c) => c.properties?.write);
      if (writeWithResp) return writeWithResp;
    } catch {
      // skip inaccessible service
    }
  }
  return null;
}

export async function connectBluetoothPrinter({ forcePicker = false } = {}) {
  if (!isWebBluetoothSupported()) {
    throw new Error('Web Bluetooth is not supported in this browser. Use Chrome on Android (HTTPS) or switch to RawBT mode.');
  }

  // Reuse existing connected device unless user explicitly asked to pick a new printer
  if (!forcePicker && cachedDevice) {
    try {
      if (!cachedDevice.gatt.connected) {
        const server = await cachedDevice.gatt.connect();
        cachedCharacteristic = await findWritableCharacteristic(server);
      }
      if (cachedDevice.gatt.connected && cachedCharacteristic) {
        notifyListeners();
        return { device: cachedDevice, characteristic: cachedCharacteristic };
      }
    } catch {
      cachedCharacteristic = null;
    }
  }

  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: KNOWN_PRINTER_SERVICES,
  });

  device.addEventListener('gattserverdisconnected', () => {
    cachedCharacteristic = null;
    notifyListeners();
  });

  const server = await device.gatt.connect();
  const characteristic = await findWritableCharacteristic(server);

  if (!characteristic) {
    try {
      device.gatt.disconnect();
    } catch {
      // ignore
    }
    throw new Error('No writable print service found on this Bluetooth device. If your Xprinter is Classic Bluetooth (not BLE), switch to RawBT mode.');
  }

  cachedDevice = device;
  cachedCharacteristic = characteristic;
  notifyListeners();
  return { device, characteristic };
}

export function disconnectBluetoothPrinter() {
  try {
    if (cachedDevice?.gatt?.connected) {
      cachedDevice.gatt.disconnect();
    }
  } catch {
    // ignore
  }
  cachedDevice = null;
  cachedCharacteristic = null;
  notifyListeners();
}

function uint8ToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function sendViaRawBT(bytes) {
  const base64 = uint8ToBase64(bytes);
  window.location.href = `rawbt:base64,${base64}`;
  return true;
}

async function writeBytesToBLE(characteristic, data) {
  // 100-byte chunks with 25ms pacing prevents buffer overrun on Android BLE Xprinter
  const chunkSize = 100;
  const canWriteWithoutResponse = Boolean(characteristic.properties?.writeWithoutResponse);

  for (let i = 0; i < data.length; i += chunkSize) {
    const chunk = data.slice(i, i + chunkSize);
    if (canWriteWithoutResponse && typeof characteristic.writeValueWithoutResponse === 'function') {
      await characteristic.writeValueWithoutResponse(chunk);
    } else if (typeof characteristic.writeValueWithResponse === 'function') {
      await characteristic.writeValueWithResponse(chunk);
    } else {
      await characteristic.writeValue(chunk);
    }
    if (i + chunkSize < data.length) {
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  }
}

export async function sendEscPosBytes(bytes) {
  const { mode } = getPrinterSettings();

  if (mode === 'rawbt') {
    return sendViaRawBT(bytes);
  }

  if (!isWebBluetoothSupported()) {
    if (isAndroidDevice()) {
      return sendViaRawBT(bytes);
    }
    throw new Error('Bluetooth printing requires Chrome on Android (HTTPS) or RawBT mode.');
  }

  const { characteristic } = await connectBluetoothPrinter();
  await writeBytesToBLE(characteristic, bytes);
  return true;
}

// ============================================================
// ESC/POS RECEIPT BUILDERS
// ============================================================

export async function printTestReceiptBluetooth() {
  const b = new EscPosBuilder();
  const company = getActiveCompanyName();
  const { paperWidth } = getPrinterSettings();

  b.alignCenter()
    .bold(true)
    .sizeDoubleHeight()
    .line(company)
    .sizeNormal()
    .line('BLUETOOTH TEST PRINT')
    .bold(false)
    .divider('=')
    .alignLeft()
    .twoCol('Printer:', 'Xprinter ESC/POS')
    .twoCol('Paper Width:', `${paperWidth}mm (${b.cols} cols)`)
    .twoCol('Date:', new Date().toLocaleString('en-IN'))
    .divider('-')
    .alignCenter()
    .bold(true)
    .line('Connection Successful!')
    .bold(false)
    .cut();

  return sendEscPosBytes(b.build());
}

export async function printInvoiceEscPos(invoice) {
  const b = new EscPosBuilder();
  const company = getActiveCompanyName();
  const partyName = invoice.partyId?.partyName || invoice.partyName || '-';
  const invDate = invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString('en-GB') : '-';
  const invNo = invoice.invoiceNo || 'INV-' + String(invoice.id || invoice._id || '').slice(-4);
  const isReturn = Boolean(invoice.isReturn);
  const items = invoice.paggaIds || invoice.items || [];

  b.alignCenter()
    .bold(true)
    .sizeDoubleHeight()
    .line(company)
    .sizeNormal()
    .line(isReturn ? 'PURCHASE RETURN' : 'PURCHASE INVOICE')
    .bold(false)
    .divider('=')
    .alignLeft()
    .bold(true)
    .line(`Party: ${partyName}`)
    .bold(false)
    .twoCol(`No: ${invNo}`, `Date: ${invDate}`)
    .divider('-');

  // Table Header
  if (b.cols >= 48) {
    b.bold(true)
      .line(padRight('Sr', 4) + padRight('Pagga', 12) + padLeft('Wt(g)', 10) + padLeft('Touch', 10) + padLeft('Fine(g)', 12))
      .bold(false);
  } else {
    b.bold(true)
      .line(padRight('#', 3) + padRight('Pagga', 7) + padLeft('Wt', 7) + padLeft('Tch', 7) + padLeft('Fine', 8))
      .bold(false);
  }
  b.divider('-');

  let totalWeight = 0;
  let totalFine = 0;

  items.forEach((item, idx) => {
    const wt = parseFloat(item.weight) || 0;
    const touch = parseFloat(item.touch) || 0;
    const fine = parseFloat(item.fine) || (wt * touch) / 100;
    totalWeight += wt;
    totalFine += fine;

    if (b.cols >= 48) {
      b.line(
        padRight(String(idx + 1), 4) +
        padRight(item.paggaNo || '-', 12) +
        padLeft(wt.toFixed(2), 10) +
        padLeft(touch.toFixed(2), 10) +
        padLeft(fine.toFixed(2), 12)
      );
    } else {
      b.line(
        padRight(String(idx + 1), 3) +
        padRight(item.paggaNo || '-', 7) +
        padLeft(wt.toFixed(1), 7) +
        padLeft(touch.toFixed(2), 7) +
        padLeft(fine.toFixed(2), 8)
      );
    }
  });

  b.divider('-')
    .bold(true)
    .twoCol(`Total Wt: ${totalWeight.toFixed(2)}g`, `Fine: ${totalFine.toFixed(2)}g`)
    .bold(false);

  const saudaCuts = invoice.saudaCuts || [];
  let totalAmount = 0;

  if (saudaCuts.length > 0) {
    b.divider('-').bold(true).line('SAUDA CUT DETAILS:').bold(false);
    saudaCuts.forEach((cut) => {
      const cutFine = parseFloat(cut.cutFine || cut.cutWeight || 0);
      const rate = parseFloat(cut.rate || 0);
      const amt = Math.trunc((cutFine * rate) / 1000);
      totalAmount += amt;
      const saudaLabel = cut.saudaNo || (cut.isBhavCut ? 'BhavCut' : 'Sauda');
      b.twoCol(`${saudaLabel} ${cutFine.toFixed(2)}g @${Math.trunc(rate)}`, `Rs.${amt.toLocaleString('en-IN')}`);
    });
  } else if (invoice.amount || invoice.totalAmount) {
    totalAmount = Math.trunc(invoice.amount || invoice.totalAmount || 0);
  }

  if (totalAmount > 0) {
    b.divider('=')
      .bold(true)
      .sizeDoubleHeight()
      .twoCol('TOTAL:', `Rs.${totalAmount.toLocaleString('en-IN')}`)
      .sizeNormal()
      .bold(false);
  }

  b.divider('-')
    .alignCenter()
    .line('Thank You!')
    .cut();

  return sendEscPosBytes(b.build());
}

export async function printSalesInvoiceEscPos(invoice) {
  const b = new EscPosBuilder();
  const company = getActiveCompanyName();
  const partyName = invoice.partyId?.partyName || invoice.partyName || '-';
  const invDate = invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString('en-GB') : '-';
  const invNo = invoice.salesInvoiceNo || 'SINV-' + String(invoice._id || invoice.id || '').slice(-4);
  const isReturn = Boolean(invoice.isReturn);
  const items = invoice.paggaIds || invoice.items || [];

  b.alignCenter()
    .bold(true)
    .sizeDoubleHeight()
    .line(company)
    .sizeNormal()
    .line(isReturn ? 'SALES RETURN' : 'SALES INVOICE')
    .bold(false)
    .divider('=')
    .alignLeft()
    .bold(true)
    .line(`Party: ${partyName}`)
    .bold(false)
    .twoCol(`No: ${invNo}`, `Date: ${invDate}`)
    .divider('-');

  if (b.cols >= 48) {
    b.bold(true)
      .line(padRight('Sr', 4) + padRight('Pagga', 12) + padLeft('Wt(g)', 10) + padLeft('Touch', 10) + padLeft('Fine(g)', 12))
      .bold(false);
  } else {
    b.bold(true)
      .line(padRight('#', 3) + padRight('Pagga', 7) + padLeft('Wt', 7) + padLeft('Tch', 7) + padLeft('Fine', 8))
      .bold(false);
  }
  b.divider('-');

  let totalWeight = 0;
  let totalFine = 0;

  items.forEach((item, idx) => {
    const wt = parseFloat(item.weight) || 0;
    const touch = parseFloat(item.touch) || 0;
    const fine = parseFloat(item.fine) || (wt * touch) / 100;
    totalWeight += wt;
    totalFine += fine;

    if (b.cols >= 48) {
      b.line(
        padRight(String(idx + 1), 4) +
        padRight(item.paggaNo || '-', 12) +
        padLeft(wt.toFixed(2), 10) +
        padLeft(touch.toFixed(2), 10) +
        padLeft(fine.toFixed(2), 12)
      );
    } else {
      b.line(
        padRight(String(idx + 1), 3) +
        padRight(item.paggaNo || '-', 7) +
        padLeft(wt.toFixed(1), 7) +
        padLeft(touch.toFixed(2), 7) +
        padLeft(fine.toFixed(2), 8)
      );
    }
  });

  b.divider('-')
    .bold(true)
    .twoCol(`Total Wt: ${totalWeight.toFixed(2)}g`, `Fine: ${totalFine.toFixed(2)}g`)
    .bold(false);

  const saudaCuts = invoice.saudaCuts || [];
  let totalAmount = 0;

  if (saudaCuts.length > 0) {
    b.divider('-').bold(true).line('SAUDA CUT DETAILS:').bold(false);
    saudaCuts.forEach((cut) => {
      const cutFine = parseFloat(cut.cutFine || cut.cutWeight || 0);
      const rate = parseFloat(cut.rate || 0);
      const amt = Math.trunc((cutFine * rate) / 1000);
      totalAmount += amt;
      const saudaLabel = cut.saudaNo || (cut.isBhavCut ? 'BhavCut' : 'Sauda');
      b.twoCol(`${saudaLabel} ${cutFine.toFixed(2)}g @${Math.trunc(rate)}`, `Rs.${amt.toLocaleString('en-IN')}`);
    });
  } else if (invoice.amount || invoice.totalAmount) {
    totalAmount = Math.trunc(invoice.amount || invoice.totalAmount || 0);
  }

  if (totalAmount > 0) {
    b.divider('=')
      .bold(true)
      .sizeDoubleHeight()
      .twoCol('TOTAL:', `Rs.${totalAmount.toLocaleString('en-IN')}`)
      .sizeNormal()
      .bold(false);
  }

  b.divider('-')
    .alignCenter()
    .line('Thank You!')
    .cut();

  return sendEscPosBytes(b.build());
}

export async function printPartyLedgerEscPos(
  party,
  entries = [],
  summary = {},
  pendingSaudas = [],
  startDate = '',
  endDate = ''
) {
  const b = new EscPosBuilder();
  const company = getActiveCompanyName();
  const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB') : '-');

  const getDebitAmount = (entry) => {
    if (entry.type === 'payment') return entry.paymentType === 'incoming' ? Math.trunc(entry.amount || 0) : 0;
    if (entry.type === 'Purchase') return entry.amount ? Math.trunc(entry.amount) : (entry.saudaCuts?.reduce((s, c) => s + Math.trunc((c.cutFine * c.rate) / 1000), 0) || 0);
    if (entry.type === 'Gold Purchase') return Math.trunc(entry.totalAmount || entry.amount || 0);
    if (entry.type === 'crosscut') return entry.creditDebitType === 'debit' ? Math.abs(Math.trunc(entry.totalProfitLoss || 0)) : 0;
    if (entry.type === 'sales-return') return entry.saudaCuts?.reduce((s, c) => s + Math.trunc((c.cutFine * c.rate) / 1000), 0) || 0;
    if (entry.type === 'Gold Sales Return') return Math.trunc(entry.totalAmount || entry.amount || 0);
    if (entry.type === 'debit-note') return Math.trunc(entry.amount || 0);
    return 0;
  };

  const getCreditAmount = (entry) => {
    if (entry.type === 'payment') return entry.paymentType === 'outgoing' ? Math.trunc(entry.amount || 0) : 0;
    if (entry.type === 'sales') return entry.saudaCuts?.reduce((s, c) => s + Math.trunc((c.cutFine * c.rate) / 1000), 0) || 0;
    if (entry.type === 'Gold Sales') return Math.trunc(entry.totalAmount || entry.amount || 0);
    if (entry.type === 'crosscut') return entry.creditDebitType === 'credit' ? Math.abs(Math.trunc(entry.totalProfitLoss || 0)) : 0;
    if (entry.type === 'Purchase Return') return entry.amount ? Math.trunc(entry.amount) : (entry.saudaCuts?.reduce((s, c) => s + Math.trunc((c.cutFine * c.rate) / 1000), 0) || 0);
    if (entry.type === 'Gold Purchase Return') return Math.trunc(entry.totalAmount || entry.amount || 0);
    if (entry.type === 'credit-note') return Math.trunc(entry.amount || 0);
    return 0;
  };

  const rawOpening = Math.abs(Math.trunc(party?.openingBalance || 0));
  const isDena = party?.openingBalanceType === 'dena';
  const openingDebit = rawOpening > 0 && isDena ? rawOpening : 0;
  const openingCredit = rawOpening > 0 && !isDena ? rawOpening : 0;
  let totalDebit = openingDebit;
  let totalCredit = openingCredit;

  b.alignCenter()
    .bold(true)
    .sizeDoubleHeight()
    .line(company)
    .sizeNormal()
    .line('PARTY LEDGER STATEMENT')
    .bold(false)
    .divider('=')
    .alignLeft()
    .bold(true)
    .line(`Party: ${party?.partyName || '-'}`)
    .bold(false);

  if (startDate || endDate) {
    b.line(`Period: ${startDate ? formatDate(startDate) : 'Start'} to ${endDate ? formatDate(endDate) : 'Today'}`);
  } else {
    b.line(`Date: ${new Date().toLocaleDateString('en-GB')}`);
  }

  b.divider('-');

  if (rawOpening > 0) {
    b.twoCol(`Opening (${isDena ? 'Dena' : 'Lena'})`, `Rs.${rawOpening.toLocaleString('en-IN')}`);
  }

  entries.forEach((entry) => {
    const dt = formatDate(entry.date || entry.invoiceDate || entry.paymentDate || entry.createdAt);
    const dr = getDebitAmount(entry);
    const cr = getCreditAmount(entry);
    totalDebit += dr;
    totalCredit += cr;
    const label = entry.type || 'Entry';
    if (dr > 0) {
      b.twoCol(`${dt} ${label}`, `+${dr.toLocaleString('en-IN')} Dr`);
    } else if (cr > 0) {
      b.twoCol(`${dt} ${label}`, `-${cr.toLocaleString('en-IN')} Cr`);
    }
  });

  const net = totalDebit - totalCredit;
  const balLabel = net < 0 ? 'BAL LENA' : net > 0 ? 'ADV JMA' : 'SETTLED';

  b.divider('=')
    .twoCol('Total Debit (Aaya):', `Rs.${totalDebit.toLocaleString('en-IN')}`)
    .twoCol('Total Credit (Gya):', `Rs.${totalCredit.toLocaleString('en-IN')}`)
    .divider('-')
    .bold(true)
    .sizeDoubleHeight()
    .twoCol(balLabel, `Rs.${Math.abs(net).toLocaleString('en-IN')}`)
    .sizeNormal()
    .bold(false);

  if (Array.isArray(pendingSaudas) && pendingSaudas.length > 0) {
    b.divider('-').bold(true).line('PENDING SAUDAS:').bold(false);
    pendingSaudas.slice(0, 15).forEach((s) => {
      const qty = parseFloat(s.pendingQty ?? s.pending ?? 0);
      if (qty > 0.001) {
        const typ = s.saudaType === 'sales' ? 'SELL' : 'BUY';
        b.twoCol(`${typ} #${s.saudaNo || '-'} @${Math.trunc(s.rate || 0)}`, `${qty.toFixed(1)}g`);
      }
    });
  }

  b.divider('-')
    .alignCenter()
    .line('Thank You!')
    .cut();

  return sendEscPosBytes(b.build());
}

export async function printKachiStockEscPos(stockData) {
  const b = new EscPosBuilder();
  const company = getActiveCompanyName();
  const puggas = (stockData?.puggas || []).filter((p) => !p.isPurchaseReturn);
  const totalPuggas = puggas.length;
  const totalWeight = puggas.reduce((sum, p) => sum + (Number(p.weight) || 0), 0);
  const totalFine = puggas.reduce((sum, p) => {
    const wt = parseFloat(p.weight) || 0;
    const touch = parseFloat(p.touch) || 0;
    const fine = p.fine ? parseFloat(p.fine) : (wt * touch) / 100;
    return sum + fine;
  }, 0);

  b.alignCenter()
    .bold(true)
    .sizeDoubleHeight()
    .line(company)
    .sizeNormal()
    .line('KACHI AVAILABLE STOCK')
    .bold(false)
    .divider('=')
    .alignLeft()
    .twoCol('Date:', new Date().toLocaleDateString('en-GB'))
    .twoCol('Available Paggas:', `${totalPuggas} Pcs`)
    .divider('-');

  if (b.cols >= 48) {
    b.bold(true)
      .line(padRight('Sr', 4) + padRight('Pagga', 11) + padLeft('Wt(g)', 10) + padLeft('Touch', 9) + padLeft('Fine(g)', 14))
      .bold(false);
  } else {
    b.bold(true)
      .line(padRight('#', 3) + padRight('Pagga', 7) + padLeft('Wt', 7) + padLeft('Tch', 7) + padLeft('Fine', 8))
      .bold(false);
  }
  b.divider('-');

  if (puggas.length === 0) {
    b.alignCenter().line('No kachi stock available').alignLeft();
  } else {
    puggas.forEach((item, idx) => {
      const wt = parseFloat(item.weight) || 0;
      const touch = parseFloat(item.touch) || 0;
      const fine = item.fine ? parseFloat(item.fine) : (wt * touch) / 100;
      const dec = fine % 1;
      const roundedFine = Math.floor(fine) + (dec < 0.45 ? 0 : dec < 0.9 ? 0.5 : 1);
      const receivedFrom = item.boughtFrom || item.partyName || '';

      if (b.cols >= 48) {
        b.line(
          padRight(String(idx + 1), 4) +
          padRight(item.paggaNo || '-', 11) +
          padLeft(wt.toFixed(2), 10) +
          padLeft(touch.toFixed(2), 9) +
          padLeft(roundedFine.toFixed(2), 14)
        );
      } else {
        b.line(
          padRight(String(idx + 1), 3) +
          padRight(item.paggaNo || '-', 7) +
          padLeft(wt.toFixed(1), 7) +
          padLeft(touch.toFixed(2), 7) +
          padLeft(roundedFine.toFixed(2), 8)
        );
      }

      if (receivedFrom && receivedFrom !== '-') {
        b.line(`   From: ${receivedFrom}`);
      }
    });
  }

  b.divider('=')
    .bold(true)
    .twoCol('Total Paggas:', `${totalPuggas} Pcs`)
    .twoCol('Total Weight:', `${totalWeight.toFixed(2)} g`)
    .sizeDoubleHeight()
    .twoCol('TOTAL FINE:', `${totalFine.toFixed(2)} g`)
    .sizeNormal()
    .bold(false)
    .divider('-')
    .alignCenter()
    .line(new Date().toLocaleString('en-GB'))
    .cut();

  return sendEscPosBytes(b.build());
}

export async function printPakkiInvoiceEscPos(chorsa, tabValue = '') {
  const b = new EscPosBuilder();
  const company = getActiveCompanyName();
  const typeStr = (chorsa.type || tabValue || '').toLowerCase();
  const isBuy = typeStr === 'buy' || typeStr === 'purchase' || (chorsa.invoiceNo && chorsa.invoiceNo.startsWith('PKP'));
  const title = isBuy ? 'INCOMING INVOICE' : 'OUTGOING SALES INVOICE';
  const partyName = chorsa.partyId?.partyName || chorsa.partyName || '-';
  const invDate = chorsa.date ? new Date(chorsa.date).toLocaleDateString('en-GB') : '-';
  const invNo = chorsa.invoiceNo || ((isBuy ? 'PKP-' : 'PKS-') + String(chorsa._id || chorsa.id || '').slice(-4));
  const categoryName = chorsa.chorsaType === 'bank-9999' ? 'Bank 9999' : 'Chorsa 999';
  const pcs = chorsa.pcs || 1;
  const weight = (Number(chorsa.weight) || 0).toFixed(2);
  const cuts = chorsa.saudaCuts || [];

  b.alignCenter()
    .bold(true)
    .sizeDoubleHeight()
    .line(company)
    .sizeNormal()
    .line(title)
    .bold(false)
    .divider('=')
    .alignLeft()
    .bold(true)
    .line(`Party: ${partyName}`)
    .bold(false)
    .twoCol(`No: ${invNo}`, `Date: ${invDate}`)
    .divider('-');

  if (b.cols >= 48) {
    b.bold(true)
      .line(padRight('Sr', 4) + padRight('Item', 22) + padLeft('Pcs', 8) + padLeft('Wt(g)', 14))
      .bold(false)
      .divider('-')
      .line(padRight('1', 4) + padRight(categoryName, 22) + padLeft(String(pcs), 8) + padLeft(weight, 14));
  } else {
    b.bold(true)
      .line(padRight('#', 3) + padRight('Item', 13) + padLeft('Pcs', 5) + padLeft('Wt(g)', 11))
      .bold(false)
      .divider('-')
      .line(padRight('1', 3) + padRight(categoryName, 13) + padLeft(String(pcs), 5) + padLeft(weight, 11));
  }

  let totalCutWt = 0;
  let totalAmount = 0;

  if (cuts.length > 0) {
    b.divider('-').bold(true).line('SAUDA CUT DETAILS:').bold(false);
    cuts.forEach((cut, idx) => {
      const cutQty = Number(cut.cutWeight || cut.cutFine) || 0;
      const rate = Number(cut.rate) || 0;
      const amt = Math.trunc((cutQty * rate) / 1000);
      totalCutWt += cutQty;
      totalAmount += amt;
      const saudaLabel = cut.saudaNo || (cut.isBhavCut ? 'BhavCut' : `#${idx + 1}`);
      b.twoCol(`${saudaLabel} ${cutQty.toFixed(2)}g @${Math.trunc(rate)}`, `Rs.${amt.toLocaleString('en-IN')}`);
    });
  }

  b.divider('=')
    .bold(true)
    .twoCol(`Total Pcs: ${pcs}`, `Gross Wt: ${weight}g`);

  if (cuts.length > 0) {
    b.twoCol('Total Cut Wt:', `${totalCutWt.toFixed(2)} g`)
      .sizeDoubleHeight()
      .twoCol('TOTAL:', `Rs.${totalAmount.toLocaleString('en-IN')}`)
      .sizeNormal();
  }

  b.bold(false)
    .divider('-')
    .alignCenter()
    .line('Thank you for your business!')
    .cut();

  return sendEscPosBytes(b.build());
}

export async function printGoldSaudaEscPos(sauda) {
  const b = new EscPosBuilder();
  const company = getActiveCompanyName();
  const partyName = sauda.partyId?.partyName || sauda.partyName || '-';
  const dt = sauda.saudaDate ? new Date(sauda.saudaDate).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB');
  const isSale = sauda.saudaType === 'sales' || sauda.saudaType === 'sell';
  const typeText = isSale ? 'GOLD SALE' : 'GOLD PURCHASE';
  const catText = sauda.goldCategory === 'kacha' ? 'Gold Kacha' : 'Gold Fine 99.50';
  const qty = Number(sauda.quantity) || 0;
  const delivered = Number(sauda.delivered) || 0;
  const crossQty = Number(sauda.crossQuantity) || 0;
  const rem = Math.max(0, qty - delivered - crossQty);
  const rate = Math.trunc(Number(sauda.rate) || 0);
  const ratePer = Number(sauda.ratePer) || 10;

  b.alignCenter()
    .bold(true)
    .sizeDoubleHeight()
    .line(company)
    .sizeNormal()
    .line('GOLD SAUDA CONFIRMATION')
    .bold(false)
    .divider('=')
    .alignLeft()
    .bold(true)
    .line(`Party: ${partyName}`)
    .bold(false)
    .twoCol(`Sauda No: #${sauda.saudaNo || '-'}`, `Date: ${dt}`)
    .twoCol('Type:', typeText)
    .twoCol('Category:', catText)
    .divider('-')
    .bold(true)
    .twoCol('Quantity:', `${qty.toFixed(2)} g`)
    .twoCol('Rate:', `Rs.${rate.toLocaleString('en-IN')} / ${ratePer}g`)
    .bold(false)
    .twoCol('Delivered:', `${delivered.toFixed(2)} g`)
    .twoCol('Pending:', `${rem.toFixed(2)} g`)
    .twoCol('Status:', String(sauda.status || 'pending').toUpperCase())
    .divider('-')
    .alignCenter()
    .line('Thank You!')
    .cut();

  return sendEscPosBytes(b.build());
}

export async function printGoldInvoiceEscPos(invoice, defaultType = 'purchase') {
  const b = new EscPosBuilder();
  const company = getActiveCompanyName();
  const invType = (invoice.invoiceType || defaultType || 'purchase').toLowerCase();
  const isSale = invType === 'sale' || invType === 'sales';
  const title = isSale ? 'GOLD SALE INVOICE' : 'GOLD PURCHASE INVOICE';
  const partyName = invoice.partyId?.partyName || invoice.partyName || '-';
  const invDate = invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString('en-GB') : '-';
  const invNo = invoice.invoiceNo || ((isSale ? 'GS-' : 'GP-') + String(invoice._id || '').slice(-4));
  const kachaItems = Array.isArray(invoice.kachaItems) ? invoice.kachaItems : [];
  const fineGoldWt = Number(invoice.fineGoldWeight) || 0;
  const totalGross = Number(invoice.totalGrossWeight) || 0;
  const totalFine = Number(invoice.totalFineGold || invoice.totalFine) || 0;
  const cuts = Array.isArray(invoice.saudaCuts) ? invoice.saudaCuts : [];

  b.alignCenter()
    .bold(true)
    .sizeDoubleHeight()
    .line(company)
    .sizeNormal()
    .line(title)
    .bold(false)
    .divider('=')
    .alignLeft()
    .bold(true)
    .line(`Party: ${partyName}`)
    .bold(false)
    .twoCol(`No: ${invNo}`, `Date: ${invDate}`)
    .divider('-');

  if (kachaItems.length > 0) {
    b.bold(true).line('KACHA GOLD ITEMS:').bold(false);
    if (b.cols >= 48) {
      b.bold(true)
        .line(padRight('Sr', 4) + padRight('Item', 14) + padLeft('Wt(g)', 10) + padLeft('Purity', 10) + padLeft('Fine(g)', 10))
        .bold(false);
    } else {
      b.bold(true)
        .line(padRight('#', 3) + padRight('Item', 8) + padLeft('Wt', 7) + padLeft('Pur', 7) + padLeft('Fine', 7))
        .bold(false);
    }
    b.divider('-');

    kachaItems.forEach((item, idx) => {
      const wt = Number(item.weight) || 0;
      const pur = Number(item.purity || item.touch) || 0;
      const fine = Number(item.fine) || (wt * pur) / 100;
      if (b.cols >= 48) {
        b.line(
          padRight(String(idx + 1), 4) +
          padRight(item.itemName || `Item ${idx + 1}`, 14) +
          padLeft(wt.toFixed(2), 10) +
          padLeft(pur.toFixed(2), 10) +
          padLeft(fine.toFixed(2), 10)
        );
      } else {
        b.line(
          padRight(String(idx + 1), 3) +
          padRight(item.itemName || `Itm${idx + 1}`, 8) +
          padLeft(wt.toFixed(2), 7) +
          padLeft(pur.toFixed(1), 7) +
          padLeft(fine.toFixed(2), 7)
        );
      }
    });
    b.divider('-');
  }

  if (fineGoldWt > 0) {
    b.twoCol('Fine Gold (99.50):', `${fineGoldWt.toFixed(2)} g`);
  }

  b.bold(true)
    .twoCol(`Gross Wt: ${totalGross.toFixed(2)}g`, `Fine: ${totalFine.toFixed(2)}g`)
    .bold(false);

  let cutsAmount = 0;
  if (cuts.length > 0) {
    b.divider('-').bold(true).line('SAUDA CUT DETAILS:').bold(false);
    cuts.forEach((cut, idx) => {
      const cutQty = Number(cut.cutFine || cut.cutWeight || cut.fine || cut.weight) || 0;
      const rate = Number(cut.rate || cut.saudaId?.rate) || 0;
      const ratePer = Number(cut.ratePer || cut.saudaId?.ratePer) || 10;
      const amt = Math.trunc((cutQty * rate) / ratePer);
      cutsAmount += amt;
      const sNo = cut.saudaNo || cut.saudaId?.saudaNo || (cut.isBhavCut || cut.saudaId?.isBhavCut ? 'BhavCut' : `#${idx + 1}`);
      b.twoCol(`${sNo} ${cutQty.toFixed(2)}g @${Math.trunc(rate)}`, `Rs.${amt.toLocaleString('en-IN')}`);
    });
  }

  const finalAmt = Math.trunc(Math.max(Number(invoice.totalAmount) || 0, cutsAmount));
  if (finalAmt > 0) {
    b.divider('=')
      .bold(true)
      .sizeDoubleHeight()
      .twoCol('TOTAL:', `Rs.${finalAmt.toLocaleString('en-IN')}`)
      .sizeNormal()
      .bold(false);
  }

  b.divider('-')
    .alignCenter()
    .line('Thank You!')
    .cut();

  return sendEscPosBytes(b.build());
}

export async function printCashBookEscPos(cashBook) {
  const b = new EscPosBuilder();
  const company = getActiveCompanyName();
  const dt = cashBook?.date ? new Date(cashBook.date).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB');
  const opening = Math.trunc(cashBook?.openingBalance || 0);
  const incoming = cashBook?.incomingPayments || cashBook?.incoming || [];
  const outgoing = cashBook?.outgoingPayments || cashBook?.outgoing || [];
  const totalIn = Math.trunc(cashBook?.totalIncoming || incoming.reduce((s, p) => s + (Number(p.amount) || 0), 0));
  const totalOut = Math.trunc(cashBook?.totalOutgoing || outgoing.reduce((s, p) => s + (Number(p.amount) || 0), 0));
  const closing = Math.trunc(cashBook?.closingBalance ?? (opening + totalIn - totalOut));

  b.alignCenter()
    .bold(true)
    .sizeDoubleHeight()
    .line(company)
    .sizeNormal()
    .line('CASH BOOK SUMMARY')
    .bold(false)
    .divider('=')
    .alignLeft()
    .twoCol('Date:', dt)
    .twoCol('Opening Cash:', `Rs.${opening.toLocaleString('en-IN')}`)
    .divider('-');

  if (incoming.length > 0) {
    b.bold(true).line('INCOMING (JAMA):').bold(false);
    incoming.forEach((p) => {
      const name = p.partyId?.partyName || p.partyName || p.description || 'Cash In';
      b.twoCol(name, `+Rs.${Math.trunc(p.amount || 0).toLocaleString('en-IN')}`);
    });
    b.divider('-');
  }

  if (outgoing.length > 0) {
    b.bold(true).line('OUTGOING (KHARCH):').bold(false);
    outgoing.forEach((p) => {
      const name = p.partyId?.partyName || p.partyName || p.description || 'Cash Out';
      b.twoCol(name, `-Rs.${Math.trunc(p.amount || 0).toLocaleString('en-IN')}`);
    });
    b.divider('-');
  }

  b.twoCol('Total In:', `Rs.${totalIn.toLocaleString('en-IN')}`)
    .twoCol('Total Out:', `Rs.${totalOut.toLocaleString('en-IN')}`)
    .divider('=')
    .bold(true)
    .sizeDoubleHeight()
    .twoCol('CLOSING:', `Rs.${closing.toLocaleString('en-IN')}`)
    .sizeNormal()
    .bold(false)
    .divider('-')
    .alignCenter()
    .line('Thank You!')
    .cut();

  return sendEscPosBytes(b.build());
}

export async function printSaudaEscPos(sauda) {
  const b = new EscPosBuilder();
  const company = getActiveCompanyName();
  const partyName = sauda.partyId?.partyName || sauda.partyName || '-';
  const dt = sauda.saudaDate ? new Date(sauda.saudaDate).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB');
  const typeText = sauda.saudaType === 'sales' ? 'SALE' : 'PURCHASE';
  const qty = parseFloat(sauda.quantity || 0);
  const rate = Math.trunc(sauda.rate || 0);

  b.alignCenter()
    .bold(true)
    .sizeDoubleHeight()
    .line(company)
    .sizeNormal()
    .line('SAUDA CONFIRMATION')
    .bold(false)
    .divider('=')
    .alignLeft()
    .bold(true)
    .line(`Party: ${partyName}`)
    .bold(false)
    .twoCol(`Sauda No: #${sauda.saudaNo || '-'}`, `Date: ${dt}`)
    .twoCol('Type:', typeText)
    .twoCol('Category:', sauda.saudaCategory || 'kachi')
    .divider('-')
    .bold(true)
    .twoCol('Quantity:', `${qty.toFixed(2)} g`)
    .twoCol('Rate:', `Rs.${rate.toLocaleString('en-IN')}`)
    .bold(false)
    .divider('-')
    .alignCenter()
    .line('Thank You!')
    .cut();

  return sendEscPosBytes(b.build());
}
