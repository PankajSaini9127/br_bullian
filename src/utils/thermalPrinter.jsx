const THERMAL_SERVICE_UUID = '000018f0-0000-1000-8000-00805f9b34fb';
const THERMAL_CHAR_UUID = '00002af1-0000-1000-8000-00805f9b34fb';

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escPosCommands() {
  return {
    init: new Uint8Array([0x1B, 0x40]),
    boldOn: new Uint8Array([0x1B, 0x45, 0x01]),
    boldOff: new Uint8Array([0x1B, 0x45, 0x00]),
    alignLeft: new Uint8Array([0x1B, 0x61, 0x00]),
    alignCenter: new Uint8Array([0x1B, 0x61, 0x01]),
    alignRight: new Uint8Array([0x1B, 0x61, 0x02]),
    doubleHeight: new Uint8Array([0x1D, 0x21, 0x11]),
    normalSize: new Uint8Array([0x1D, 0x21, 0x00]),
    cut: new Uint8Array([0x1D, 0x56, 0x01]),
    lineFeed: new Uint8Array([0x0A]),
    divider: '-'.repeat(32),
  };
}

function textToBytes(text) {
  return new TextEncoder().encode(text + '\n');
}

async function connectToPrinter() {
  try {
    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb'],
    });

    const server = await device.gatt.connect();
    const service = await server.getPrimaryService('000018f0-0000-1000-8000-00805f9b34fb');
    const characteristic = await service.getCharacteristic('00002af1-0000-1000-8000-00805f9b34fb');

    return { device, server, characteristic };
  } catch (error) {
    console.error('Bluetooth connection failed:', error);
    throw new Error('Bluetooth connection failed. Make sure your printer is paired and in range. Error: ' + error.message);
  }
}

async function sendToPrinter(characteristic, data) {
  const chunkSize = 512;
  for (let i = 0; i < data.length; i += chunkSize) {
    const chunk = data.slice(i, i + chunkSize);
    await characteristic.writeValueWithoutResponse(chunk);
  }
}

async function disconnectPrinter(device) {
  try {
    if (device && device.gatt && device.gatt.connected) {
      await device.gatt.disconnect();
    }
  } catch (error) {
    console.error('Bluetooth disconnect error:', error);
  }
}

export async function printPartyLedger(party, entries, summary, pendingSaudas, startDate, endDate, pendingSaudasSummary, goldPendingSaudas, goldPendingSaudasSummary, fineSummary) {
  let htmlContent = '';

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-GB') : '-';

  const getDebitAmount = (entry) => {
    if (entry.type === 'payment') {
      return entry.paymentType === 'incoming' ? Math.trunc(entry.amount || 0) : 0;
    }
    if (entry.type === 'Purchase') {
      // Use amount field, if not available calculate from sauda crosscut
      if (entry.amount) {
        return Math.trunc(entry.amount);
      }
      return entry.saudaCuts?.reduce((s, c) => s + Math.trunc(c.cutFine * c.rate / 1000), 0) || 0;
    }
    if (entry.type === 'Gold Purchase') {
      return Math.trunc(entry.totalAmount || entry.amount || (entry.saudaCuts?.reduce((s, c) => s + Math.trunc((c.cutFine * c.rate) / (c.ratePer || 10)), 0) || 0));
    }
    if (entry.type === 'crosscut') {
      return entry.creditDebitType === 'debit' ? Math.abs(Math.trunc(entry.totalProfitLoss || 0)) : 0;
    }
    if (entry.type === 'sales-return') {
      return entry.saudaCuts?.reduce((s, c) => s + Math.trunc(c.cutFine * c.rate / 1000), 0) || 0;
    }
    if (entry.type === 'Gold Sales Return') {
      return Math.trunc(entry.totalAmount || entry.amount || (entry.saudaCuts?.reduce((s, c) => s + Math.trunc((c.cutFine * c.rate) / (c.ratePer || 10)), 0) || 0));
    }
    if (entry.type === 'debit-note') {
      return Math.trunc(entry.amount || 0);
    }
    return 0;
  };

  const getCreditAmount = (entry) => {
    if (entry.type === 'payment') {
      return entry.paymentType === 'outgoing' ? Math.trunc(entry.amount || 0) : 0;
    }
    if (entry.type === 'sales') {
      return entry.saudaCuts?.reduce((s, c) => s + Math.trunc(c.cutFine * c.rate / 1000), 0) || 0;
    }
    if (entry.type === 'Gold Sales') {
      return Math.trunc(entry.totalAmount || entry.amount || (entry.saudaCuts?.reduce((s, c) => s + Math.trunc((c.cutFine * c.rate) / (c.ratePer || 10)), 0) || 0));
    }
    if (entry.type === 'crosscut') {
      return entry.creditDebitType === 'credit' ? Math.abs(Math.trunc(entry.totalProfitLoss || 0)) : 0;
    }
    if (entry.type === 'sales-return' || entry.type === 'Gold Sales Return') {
      return 0;
    }
    if (entry.type === 'Purchase Return') {
      if (entry.amount) {
        return Math.trunc(entry.amount);
      }
      return entry.saudaCuts?.reduce((s, c) => s + Math.trunc(c.cutFine * c.rate / 1000), 0) || 0;
    }
    if (entry.type === 'Gold Purchase Return') {
      return Math.trunc(entry.totalAmount || entry.amount || (entry.saudaCuts?.reduce((s, c) => s + Math.trunc((c.cutFine * c.rate) / (c.ratePer || 10)), 0) || 0));
    }
    if (entry.type === 'credit-note') {
      return Math.trunc(entry.amount || 0);
    }
    return 0;
  };


  console.log(summary)

  let totalDebit = 0;
  let totalCredit = 0;
  const rawOpening = Math.abs(Math.trunc(party?.openingBalance || 0));
  const isDena = party?.openingBalanceType === 'dena';
  const openingDebit = (rawOpening > 0 && isDena) ? rawOpening : 0;
  const openingCredit = (rawOpening > 0 && !isDena) ? rawOpening : 0;
  let runningBal = openingDebit - openingCredit;

  htmlContent += `
    <html>
    <head>
      <title>Party Ledger</title>
      <style>
        @page {
          size: A4;
          margin: 12mm 5mm 12mm 5mm;
          @top-center { content: "${party.partyName || '-'}"; font-size: 11px; border-bottom: 1px solid #333; padding-bottom: 2px; }
          @bottom-center { content: "Page " counter(page); font-size: 9.5px; }
        }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 11px; padding: 0; line-height: 1.25; }
        .ledger-header { text-align: center; margin-bottom: 8px; border-bottom: 1px solid #000; padding-bottom: 5px; }
        .ledger-header h2 { margin: 0; font-size: 16px; font-weight: bold; }
        .ledger-header .sub { margin: 3px 0 0; font-size: 11px; color: #333; }
        .ledger-table { width: 100%; border-collapse: collapse; margin-top: 5px; }
        .ledger-table th, .ledger-table td { border: 1px dotted #ccc; padding: 3px 5px; text-align: left; vertical-align: top; }
        .ledger-table th { font-weight: bold; background: none; font-size: 11px; }
        .ledger-table td { font-size: 10.5px; }
        .ledger-table .num { text-align: right; }
        .ledger-table .center { text-align: center; }
        .ledger-table .bold { font-weight: bold; }
        .ledger-table tbody tr:nth-child(even) { background: #f9f9f9; }
        .totals-row td { border-top: 2px solid #333; font-weight: bold; font-size: 11px; }
        .opening-row td { border-top: 2px solid #333; background: #f5f5f5; font-weight: bold; font-size: 11px; }
        .closing { margin-top: 8px; border-top: 1px solid #333; padding-top: 5px; }
        .closing table { width: 100%; border-collapse: collapse; }
        .closing td { border: none; padding: 2px 0; font-size: 11px; }
        .closing .num { text-align: right; }
      </style>
    </head>
    <body>
      <div class="ledger-header">
        <h2>${escapeHtml(party.partyName || '-')}</h2>
        <div class="sub">${startDate && endDate ? formatDate(startDate) + ' to ' + formatDate(endDate) : 'Ledger Statement'}</div>
      </div>

      <table class="ledger-table">
        <thead>
          <tr>
            <th style="width:40px;">Date</th>
            <th style="width:80px;">Type</th>
            <th>Particulars</th>
            <th style="width:50px;" class="num">Fine (g)</th>
            <th style="width:65px;" class="num">Debit (Aaya)</th>
            <th style="width:65px;" class="num">Credit (Gya)</th>
            <th style="width:60px;" class="num">Balance (&#8377;)</th>
          </tr>
        </thead>
        <tbody>
          <tr class="opening-row">
            <td class="center">-</td>
            <td>-</td>
            <td>Opening Balance ${rawOpening > 0 ? (isDena ? '(Dena)' : '(Lena)') : ''}</td>
            <td class="num">-</td>
            <td class="num">${openingDebit || ''}</td>
            <td class="num">${openingCredit || ''}</td>
            <td class="num bold">${runningBal}</td>
          </tr>
  `;

  // Group entries by type (no longer used, kept for reference)
  // const entriesByType = {
  //   payment: entries.filter(e => e.type === 'payment'),
  //   Purchase: entries.filter(e => e.type === 'Purchase'),
  //   'Purchase Return': entries.filter(e => e.type === 'Purchase Return'),
  //   sales: entries.filter(e => e.type === 'sales'),
  //   'sales-return': entries.filter(e => e.type === 'sales-return'),
  //   crosscut: entries.filter(e => e.type === 'crosscut'),
  // };

  const typeLabels = {
    payment: 'PAYMENTS',
    Purchase: 'PURCHASE INVOICES',
    'Purchase Return': 'PURCHASE RETURN INVOICES',
    sales: 'SALES INVOICES',
    'sales-return': 'SALES RETURN INVOICES',
    crosscut: 'CROSS CUTS',
  };

  const getTypeLabel = (entry) => {
    if (entry.type === 'payment') {
      return entry.paymentType === 'incoming' ? 'Payment' : 'Payment Outgoing';
    } else if (entry.type === 'Purchase') {
      return 'Purchase';
    } else if (entry.type === 'Purchase Return') {
      return 'Purchase Return';
    } else if (entry.type === 'Gold Purchase') {
      return 'Gold Purchase';
    } else if (entry.type === 'Gold Purchase Return') {
      return 'Gold Pur Return';
    } else if (entry.type === 'sales') {
      return 'Sales Invoice';
    } else if (entry.type === 'sales-return') {
      return 'Sales Return';
    } else if (entry.type === 'Gold Sales') {
      return 'Gold Sales';
    } else if (entry.type === 'Gold Sales Return') {
      return 'Gold Sale Ret';
    } else if (entry.type === 'crosscut') {
      return 'Cross Cut';
    } else if (entry.type === 'credit-note') {
      return 'Credit Note';
    } else if (entry.type === 'debit-note') {
      return 'Debit Note';
    }
    return '-';
  };

  // Function to render entries for a specific type
  const renderEntriesByType = (typeEntries, type) => {
    if (typeEntries.length === 0) return '';
    
    let typeHtml = `
      
    `;

    typeEntries.forEach((entry) => {
      const date = formatDate(entry.date);
      const debit = getDebitAmount(entry);
      const credit = getCreditAmount(entry);
      totalDebit += debit;
      totalCredit += credit;
      runningBal = Math.trunc((openingDebit + totalDebit) - (openingCredit + totalCredit));

      let particulars = '';
      let fineStr = '-';

      if (entry.type === 'payment') {
        particulars = (entry.paymentType === 'incoming' ? 'Payment In' : 'Payment Out') +
          (entry.paymentNo ? ' - ' + entry.paymentNo : '') + (entry.remark ? ' (' + entry.remark + ')' : '');
        fineStr = '-';
      } else if (entry.type === 'Purchase') {
        particulars = 'Purchase' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '');
        fineStr = entry.totalFine ? Math.trunc(entry.totalFine) + ' g' : '-';
      } else if (entry.type === 'Purchase Return') {
        particulars = 'Purchase Return' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '');
        fineStr = entry.totalFine ? Math.trunc(entry.totalFine) + ' g' : '-';
      } else if (entry.type === 'sales') {
        particulars = 'Sales' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '');
        fineStr = entry.totalFine ? Math.trunc(entry.totalFine) + ' g' : '-';
      } else if (entry.type === 'sales-return') {
        particulars = 'Sales Return' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '');
        fineStr = entry.totalFine ? Math.trunc(entry.totalFine) + ' g' : '-';
      } else if (entry.type === 'crosscut') {
        particulars = 'Cross Cut: ' + (entry.targetSaudaNo || '-') + ' (' + (entry.targetSaudaType || '-') + ')';
        fineStr = entry.details?.reduce((sum, d) => sum + (d.crosscutQuantity || 0), 0) + ' g';
      } else if (entry.type === 'credit-note') {
        particulars = 'Credit Note' + (entry.noteNo ? ' - ' + entry.noteNo : '') + (entry.reason ? ' (' + entry.reason + ')' : '');
        fineStr = entry.fine ? entry.fine + ' g' : '-';
      } else if (entry.type === 'debit-note') {
        particulars = 'Debit Note' + (entry.noteNo ? ' - ' + entry.noteNo : '') + (entry.reason ? ' (' + entry.reason + ')' : '');
        fineStr = entry.fine ? entry.fine + ' g' : '-';
      }

      typeHtml += `
          <tr>
            <td class="center">${date}</td>
            <td>${escapeHtml(getTypeLabel(entry))}</td>
            <td>${escapeHtml(particulars)}</td>
            <td class="num">${fineStr}</td>
            <td class="num">${debit || ''}</td>
            <td class="num">${credit || ''}</td>
            <td class="num bold">${runningBal}</td>
          </tr>
      `;

      // Add crosscut details row if it's a crosscut entry
      if (entry.type === 'crosscut' && entry.details?.length > 0) {
        entry.details.forEach((detail) => {
          const isSourceBuy = detail.sourceSaudaType === 'purchase';
          const buyPrice = isSourceBuy ? detail.sourceRate : detail.targetRate;
          const sellPrice = isSourceBuy ? detail.targetRate : detail.sourceRate;
          typeHtml += `
            <tr>
              <td colspan="7" style="padding: 2px 8px; background: #f9f9f9; font-size: 9.5px;">
                <strong>Source:</strong> ${detail.sourceSaudaNo || '-'} (${detail.sourceSaudaType || '-'}) | 
                <strong>Qty:</strong> ${detail.crosscutQuantity || '-'}g | 
                <strong>Buy Price:</strong> ₹${buyPrice ? buyPrice.toLocaleString('en-IN') : '-'} | 
                <strong>Sell Price:</strong> ₹${sellPrice ? sellPrice.toLocaleString('en-IN') : '-'} | 
                <strong>P/L:</strong> ₹${detail.profitLoss?.toLocaleString('en-IN') || '-'}
              </td>
            </tr>
          `;
        });
      }

      // Add sauda cuts details under each invoice entry
      if ((entry.type === 'Purchase' || entry.type === 'Purchase Return' || entry.type === 'sales' || entry.type === 'sales-return') && entry.saudaCuts?.length > 0) {
        const hasCrossCut = entry.saudaCuts.some(c => c.isCrossCut);
        entry.saudaCuts.forEach((cut) => {
          const amount = cut.cutFine && cut.rate ? (cut.cutFine * cut.rate / 1000).toFixed(0) : '-';
          const crossCutAmount = cut.isCrossCut && cut.crosscutQuantity && cut.rate 
            ? (cut.crosscutQuantity * cut.rate / 1000).toFixed(0) 
            : '-';
          const saudaDate = cut.saudaDate ? new Date(cut.saudaDate).toLocaleDateString('en-GB') : '-';
          typeHtml += `
            <tr>
              <td colspan="7" style="padding: 2px 8px; background: #fafafa; font-size: 9.5px;">
               <strong> Sauda No:</strong> ${cut.saudaNo || '-'} | 
              <strong>Date:</strong> ${saudaDate} | 
              <strong>Booking:</strong> ${cut.quantity?.toFixed(2) || '-'}g | 
              <strong>Rate:</strong> ₹${cut.rate?.toFixed(2) || '-'} | 
              <strong>Cut Fine:</strong> ${cut.cutFine?.toFixed(2) || '-'}g | 
              <strong>Amount:</strong> ₹${amount}
              ${hasCrossCut ? ` | <strong>Cross Qty:</strong> ${cut.isCrossCut ? (cut.crosscutQuantity || '-') : '-'}g` : ''}
              ${hasCrossCut ? (() => {
                const isPurchase = entry.type === 'Purchase' || entry.type === 'Purchase Return';
                const buyPrice = isPurchase ? cut.rate : cut.sourceRate;
                const sellPrice = isPurchase ? cut.sourceRate : cut.rate;
                return ` | <strong>Buy Price:</strong> ${cut.isCrossCut && buyPrice ? ('₹' + buyPrice.toLocaleString('en-IN')) : '-'} | <strong>Sell Price:</strong> ${cut.isCrossCut && sellPrice ? ('₹' + sellPrice.toLocaleString('en-IN')) : '-'}`;
              })() : ''}
              ${hasCrossCut ? ` | <strong>Cross Amount:</strong> ₹${crossCutAmount}` : ''}
            </td>
          </tr>
        `;
        });
      }
    });

    return typeHtml;
  };

  // Render entries in the same order as they come from the API
  let previousType = null;
  let previousInvoiceNo = null;
  entries.forEach((entry) => {
    const date = formatDate(entry.date);
    const debit = getDebitAmount(entry);
    const credit = getCreditAmount(entry);
    totalDebit += debit;
    totalCredit += credit;
    runningBal = Math.trunc((openingDebit + totalDebit) - (openingCredit + totalCredit));

    // Add spacing when type changes from payment to invoice or vice versa
    let currentType = entry.type;
    if (previousType !== null && previousType !== currentType) {
      htmlContent += `
          <tr>
            <td colspan="7" style="height: 8px; border-top: 2px solid #000; border-left: none; border-right: none; border-bottom: none;"></td>
          </tr>
      `;
    }
    // Add spacing between different invoices
    if (previousType === 'Purchase' && currentType === 'Purchase') {
      const currentInvoiceNo = entry.invoiceNo;
      if (previousInvoiceNo !== null && previousInvoiceNo !== currentInvoiceNo) {
        htmlContent += `
          <tr>
            <td colspan="7" style="height: 8px; border-top: 2px solid #000; border-left: none; border-right: none; border-bottom: none;"></td>
          </tr>
        `;
      }
    }
    previousType = currentType;
    previousInvoiceNo = entry.invoiceNo;

    let particulars = '';
    let fineStr = '-';

    if (entry.type === 'payment') {
      particulars = (entry.paymentType === 'incoming' ? 'Payment In' : 'Payment Out') +
        (entry.paymentNo ? ' - ' + entry.paymentNo : '') + (entry.remark ? ' (' + entry.remark + ')' : '');
      fineStr = '-';
    } else if (entry.type === 'Purchase') {
      particulars = 'Purchase' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '');
      fineStr = entry.totalFine ? Math.trunc(entry.totalFine) + ' g' : '-';
    } else if (entry.type === 'Purchase Return') {
      particulars = 'Purchase Return' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '');
      fineStr = entry.totalFine ? Math.trunc(entry.totalFine) + ' g' : '-';
    } else if (entry.type === 'Gold Purchase') {
      particulars = 'Gold Purchase' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '') + (entry.goldType ? ` [${entry.goldType}]` : '');
      fineStr = entry.totalFine ? Number(entry.totalFine).toFixed(2) + ' g' : '-';
    } else if (entry.type === 'Gold Purchase Return') {
      particulars = 'Gold Pur Return' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '');
      fineStr = entry.totalFine ? Number(entry.totalFine).toFixed(2) + ' g' : '-';
    } else if (entry.type === 'sales') {
      particulars = 'Sales' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '');
      fineStr = entry.totalFine ? Math.trunc(entry.totalFine) + ' g' : '-';
    } else if (entry.type === 'sales-return') {
      particulars = 'Sales Return' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '');
      fineStr = entry.totalFine ? Math.trunc(entry.totalFine) + ' g' : '-';
    } else if (entry.type === 'Gold Sales') {
      particulars = 'Gold Sales' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '') + (entry.goldType ? ` [${entry.goldType}]` : '');
      fineStr = entry.totalFine ? Number(entry.totalFine).toFixed(2) + ' g' : '-';
    } else if (entry.type === 'Gold Sales Return') {
      particulars = 'Gold Sale Ret' + (entry.invoiceNo ? ' - ' + entry.invoiceNo : '');
      fineStr = entry.totalFine ? Number(entry.totalFine).toFixed(2) + ' g' : '-';
    } else if (entry.type === 'crosscut') {
      particulars = 'Cross Cut: ' + (entry.targetSaudaNo || '-') + ' (' + (entry.targetSaudaType || '-') + ')';
      fineStr = entry.details?.reduce((sum, d) => sum + (d.crosscutQuantity || 0), 0) + ' g';
    } else if (entry.type === 'credit-note') {
      particulars = 'Credit Note' + (entry.noteNo ? ' - ' + entry.noteNo : '') + (entry.reason ? ' (' + entry.reason + ')' : '');
      fineStr = entry.fine ? entry.fine + ' g' : '-';
    } else if (entry.type === 'debit-note') {
      particulars = 'Debit Note' + (entry.noteNo ? ' - ' + entry.noteNo : '') + (entry.reason ? ' (' + entry.reason + ')' : '');
      fineStr = entry.fine ? entry.fine + ' g' : '-';
    }

    htmlContent += `
          <tr>
            <td class="center">${date}</td>
            <td>${escapeHtml(getTypeLabel(entry))}</td>
            <td>${escapeHtml(particulars)}</td>
            <td class="num">${fineStr}</td>
            <td class="num">${debit || ''}</td>
            <td class="num">${credit || ''}</td>
            <td class="num bold">${runningBal}</td>
          </tr>
    `;

    // Add crosscut details row if it's a crosscut entry
    if (entry.type === 'crosscut' && entry.details?.length > 0) {
      entry.details.forEach((detail) => {
        const isSourceBuy = detail.sourceSaudaType === 'purchase';
        const buyPrice = isSourceBuy ? detail.sourceRate : detail.targetRate;
        const sellPrice = isSourceBuy ? detail.targetRate : detail.sourceRate;
        htmlContent += `
          <tr>
            <td colspan="7" style="padding: 2px 8px; background: #f9f9f9; font-size: 8px;">
              <strong>Source:</strong> ${detail.sourceSaudaNo || '-'} (${detail.sourceSaudaType || '-'}) | 
              <strong>Qty:</strong> ${detail.crosscutQuantity || '-'}g | 
              <strong>Buy Price:</strong> ₹${buyPrice ? buyPrice.toLocaleString('en-IN') : '-'} | 
              <strong>Sell Price:</strong> ₹${sellPrice ? sellPrice.toLocaleString('en-IN') : '-'} | 
              <strong>P/L:</strong> ₹${detail.profitLoss?.toLocaleString('en-IN') || '-'}
            </td>
          </tr>
        `;
      });
    }

    // Add sauda cuts details under each invoice entry
    const isGoldEntry = entry.metal === 'gold' || entry.type?.startsWith('Gold');
    if ((entry.type === 'Purchase' || entry.type === 'Purchase Return' || entry.type === 'sales' || entry.type === 'sales-return' || isGoldEntry) && entry.saudaCuts?.length > 0) {
      const hasCrossCut = entry.saudaCuts.some(c => c.isCrossCut);
      entry.saudaCuts.forEach((cut) => {
        const divisor = cut.ratePer || (isGoldEntry ? 10 : 1000);
        const amount = cut.cutFine && cut.rate ? (cut.cutFine * cut.rate / divisor).toFixed(0) : '-';
        const crossCutAmount = cut.isCrossCut && cut.crosscutQuantity && cut.rate 
          ? (cut.crosscutQuantity * cut.rate / divisor).toFixed(0) 
          : '-';
        const saudaDate = cut.saudaDate ? new Date(cut.saudaDate).toLocaleDateString('en-GB') : '-';
        const rateDisplay = isGoldEntry ? `₹${cut.rate?.toLocaleString('en-IN') || '-'}/10g` : `₹${cut.rate?.toLocaleString('en-IN') || '-'}`;
        htmlContent += `
          <tr>
            <td colspan="7" style="padding: 2px 8px; background: #fafafa; font-size: 9.5px;">
             <strong> Sauda No:</strong> ${cut.saudaNo || '-'} | 
            <strong>Date:</strong> ${saudaDate} | 
            <strong>Booking:</strong> ${cut.quantity?.toFixed(2) || '-'}g | 
            <strong>Rate:</strong> ${rateDisplay} | 
            <strong>Cut Fine:</strong> ${cut.cutFine?.toFixed(2) || '-'}g | 
            <strong>Amount:</strong> ₹${amount}
            ${hasCrossCut ? ` | <strong>Cross Qty:</strong> ${cut.isCrossCut ? (cut.crosscutQuantity || '-') : '-'}g` : ''}
            ${hasCrossCut ? (() => {
              const isPurchase = entry.type === 'Purchase' || entry.type === 'Purchase Return';
              const buyPrice = isPurchase ? cut.rate : cut.sourceRate;
              const sellPrice = isPurchase ? cut.sourceRate : cut.rate;
              return ` | <strong>Buy Price:</strong> ${cut.isCrossCut && buyPrice ? ('₹' + buyPrice.toLocaleString('en-IN')) : '-'} | <strong>Sell Price:</strong> ${cut.isCrossCut && sellPrice ? ('₹' + sellPrice.toLocaleString('en-IN')) : '-'}`;
            })() : ''}
            ${hasCrossCut ? ` | <strong>Cross Amount:</strong> ₹${crossCutAmount}` : ''}
          </td>
        </tr>
      `;
      });
    }
  });

  const closingBal = Math.trunc((openingDebit + totalDebit) - (openingCredit + totalCredit));

  htmlContent += `
          <tr class="totals-row">
            <td colspan="4" class="center">Closing Balance</td>
            <td class="num">${openingDebit + totalDebit}</td>
            <td class="num">${openingCredit + totalCredit}</td>
            <td class="num">${closingBal !== 0 ? (closingBal > 0 ? 'Adv jma ' + closingBal : 'Bal lena ' + Math.abs(closingBal)) : closingBal}</td>
          </tr>
        </tbody>
      </table>
  `;

  // Bina Bhav Kate Chandi Leni / Deni (Uncut Silver Fine)
  const silverCategories = [
    { key: 'kachi', label: 'Kachi Fine (कच्ची चांदी)', data: fineSummary?.kachi || {} },
    { key: 'chorsa-999', label: 'Chorsa 999 (चौरसा चांदी)', data: fineSummary?.chorsa999 || {} },
    { key: 'bank-9999', label: 'Bank 9999 (बैंक चांदी)', data: fineSummary?.bank9999 || {} },
  ];
  const silverUncutEntries = (fineSummary?.uncutEntries || []).filter(
    (e) => e.metal !== 'gold' && e.category !== 'gold-fine'
  );
  const hasSilverUncut =
    silverCategories.some(
      (c) =>
        (Number(c.data?.jamaFine) || 0) > 0 ||
        (Number(c.data?.leniFine) || 0) > 0 ||
        Math.abs(Number(c.data?.netFine) || 0) > 0.001
    ) || silverUncutEntries.length > 0;

  if (hasSilverUncut) {
    let totalSilverJama = 0;
    let totalSilverLeni = 0;

    const summaryRowsHtml = silverCategories
      .map((cat) => {
        const jama = Number(cat.data?.jamaFine) || 0;
        const leni = Number(cat.data?.leniFine) || 0;
        const net = Number(cat.data?.netFine ?? jama - leni) || 0;
        totalSilverJama += jama;
        totalSilverLeni += leni;
        const isDeni = net > 0.001;
        const isLeni = net < -0.001;
        const statusText = isDeni ? 'Jama (देनी है)' : isLeni ? 'Leni (लेनी है)' : 'Nill (बराबर)';
        const statusColor = isDeni ? '#047857' : isLeni ? '#b91c1c' : '#475569';
        return `
          <tr>
            <td>${cat.label}</td>
            <td class="num">${jama.toFixed(3)}</td>
            <td class="num">${leni.toFixed(3)}</td>
            <td class="num bold" style="color: ${statusColor};">${Math.abs(net).toFixed(3)}</td>
            <td class="bold" style="color: ${statusColor};">${statusText}</td>
          </tr>
        `;
      })
      .join('');

    const totalSilverNet = totalSilverJama - totalSilverLeni;
    const isTotalDeni = totalSilverNet > 0.001;
    const isTotalLeni = totalSilverNet < -0.001;
    const totalStatusText = isTotalDeni
      ? 'कुल देनी है (Jama)'
      : isTotalLeni
      ? 'कुल लेनी है (Leni)'
      : 'बराबर (Nill)';
    const totalColor = isTotalDeni ? '#047857' : isTotalLeni ? '#b91c1c' : '#334155';

    const getUncutCatLabel = (cat) => {
      if (cat === 'chorsa-999') return 'Chorsa 999';
      if (cat === 'bank-9999') return 'Bank 9999';
      if (cat === 'kachi') return 'Kachi';
      return cat || '-';
    };

    htmlContent += `
      <div style="margin-top: 10px;">
        <div style="font-weight: bold; font-size: 12px; margin-bottom: 4px; border-bottom: 1px solid #000; padding-bottom: 2px;">
          Bina Bhav Kate Chandi Leni / Deni (बिना भाव कटी चांदी लेनी / देनी)
        </div>
        <table class="ledger-table">
          <thead>
            <tr style="background: #f1f5f9;">
              <th>Category</th>
              <th class="num">Jama / Deni (g)</th>
              <th class="num">Leni (g)</th>
              <th class="num">Net Balance (g)</th>
              <th>Status (लेनी / देनी)</th>
            </tr>
          </thead>
          <tbody>
            ${summaryRowsHtml}
            <tr class="totals-row" style="background: #f8fafc;">
              <td>Total Silver (कुल बिना भाव चांदी)</td>
              <td class="num">${totalSilverJama.toFixed(3)}</td>
              <td class="num">${totalSilverLeni.toFixed(3)}</td>
              <td class="num bold" style="color: ${totalColor};">${Math.abs(totalSilverNet).toFixed(3)}</td>
              <td class="bold" style="color: ${totalColor};">${totalStatusText}</td>
            </tr>
          </tbody>
        </table>
    `;

    if (silverUncutEntries.length > 0) {
      const entryRowsHtml = silverUncutEntries
        .map((item) => {
          const isJama = item.direction === 'jama';
          const dirLabel = isJama ? 'Jama (देनी)' : 'Leni (लेनी)';
          const dirColor = isJama ? '#047857' : '#b91c1c';
          const cutVal = Number(item.cutFine ?? item.settledFine ?? 0) || 0;
          return `
            <tr>
              <td class="center">${formatDate(item.date)}</td>
              <td>${item.invoiceNo || '-'}</td>
              <td>${item.type || '-'}</td>
              <td>${getUncutCatLabel(item.category)}</td>
              <td class="num">${(Number(item.totalFine) || 0).toFixed(3)}</td>
              <td class="num">${cutVal.toFixed(3)}</td>
              <td class="num bold" style="color: ${dirColor};">${(Number(item.uncutFine) || 0).toFixed(3)}</td>
              <td class="bold" style="color: ${dirColor};">${dirLabel}</td>
            </tr>
          `;
        })
        .join('');

      htmlContent += `
        <div style="margin-top: 6px; font-weight: bold; font-size: 10.5px; color: #334155;">
          Bina Bhav Entries Breakdown (${silverUncutEntries.length} Pending)
        </div>
        <table class="ledger-table">
          <thead>
            <tr style="background: #f1f5f9;">
              <th class="center">Date</th>
              <th>Ref / Inv No</th>
              <th>Type</th>
              <th>Category</th>
              <th class="num">Total Fine (g)</th>
              <th class="num">Cut Fine (g)</th>
              <th class="num">Bina Bhav (g)</th>
              <th>Leni / Deni</th>
            </tr>
          </thead>
          <tbody>
            ${entryRowsHtml}
          </tbody>
        </table>
      `;
    }

    htmlContent += `
      </div>
    `;
  }

  // Pending Saudas (Category Wise - Silver & Gold)
  const allPendingSaudas = [
    ...(pendingSaudas || []),
    ...(goldPendingSaudas || []).map(s => ({
      ...s,
      isGold: true,
      ratePer: s.ratePer || 10,
      goldCategory: s.goldCategory || 'fine'
    }))
  ];

  if (allPendingSaudas.length > 0) {
    const catMap = {
      'kachi': { label: 'Kachi Fine (कच्ची चांदी)', saudas: [], isGold: false },
      'chorsa-999': { label: 'Chorsa 999 (चौरसा चांदी)', saudas: [], isGold: false },
      'bank-9999': { label: 'Bank 9999 (बैंक चांदी)', saudas: [], isGold: false },
      'fine': { label: 'Gold Fine 99.50 (सोना फाइन)', saudas: [], isGold: true },
      'kacha': { label: 'Gold Kacha (सोना कच्चा)', saudas: [], isGold: true }
    };

    allPendingSaudas.forEach((s) => {
      const cKey = s.goldCategory || s.saudaCategory || (s.ratePer === 10 ? 'fine' : 'kachi');
      if (!catMap[cKey]) {
        const isG = s.isGold || s.ratePer === 10 || !!s.goldCategory;
        catMap[cKey] = { label: cKey, saudas: [], isGold: isG };
      }
      catMap[cKey].saudas.push(s);
    });

    const activeCategories = Object.keys(catMap).filter(k => catMap[k].saudas.length > 0);

    htmlContent += `
      <div style="margin-top: 8px;">
        <div style="font-weight: bold; font-size: 12px; margin-bottom: 4px; border-bottom: 1px solid #000; padding-bottom: 2px;">
          Pending Saudas (बाकी सौदे - Silver & Gold)
        </div>
    `;

    activeCategories.forEach((catKey) => {
      const cat = catMap[catKey];
      let pQty = 0, pVal = 0, sQty = 0, sVal = 0;
      cat.saudas.forEach((s) => {
        const qty = parseFloat(s.quantity) || 0;
        const delivered = parseFloat(s.delivered) || 0;
        const crossQty = parseFloat(s.crossQuantity) || 0;
        const pending = Math.max(0, qty - delivered - crossQty);
        const rate = parseFloat(s.rate) || 0;
        if (s.saudaType === 'purchase') {
          pQty += pending;
          pVal += (pending * rate);
        } else if (s.saudaType === 'sales') {
          sQty += pending;
          sVal += (pending * rate);
        }
      });

      const pAvg = pQty > 0 ? Math.round(pVal / pQty) : 0;
      const sAvg = sQty > 0 ? Math.round(sVal / sQty) : 0;
      const nQty = pQty - sQty;
      const absNetQty = Math.abs(nQty);
      const netAvg = nQty > 0 ? pAvg : (nQty < 0 ? sAvg : 0);

      htmlContent += `
        <div style="margin-top: 6px; margin-bottom: 6px;">
          <div style="font-weight: bold; font-size: 11px; background: #e2e8f0; padding: 3px 6px; border: 1px solid #cbd5e1;">
            Category: ${cat.label} (${cat.saudas.length} सौदे)
          </div>
          <table class="ledger-table">
            <thead>
              <tr>
                <th>Sauda No</th>
                <th>Date</th>
                <th>Category</th>
                <th>Type</th>
                <th class="num">Qty</th>
                <th class="num">Delivered</th>
                <th class="num">Pending (g)</th>
                <th class="num">Bhav (${cat.isGold ? '₹/10g' : '₹'})</th>
                <th class="num">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
      `;

      cat.saudas.forEach((s) => {
        const crossQty = parseFloat(s.crossQuantity) || 0;
        const settledQty = (parseFloat(s.delivered) || 0) + crossQty;
        const pendingQty = Math.max(0, (parseFloat(s.quantity) || 0) - settledQty);
        const rate = parseFloat(s.rate) || 0;
        const divisor = cat.isGold ? (s.ratePer || 10) : 1000;
        const amount = Math.trunc((pendingQty * rate) / divisor);
        const isPurchase = s.saudaType === 'purchase';
        const typeLabel = isPurchase ? 'Purchase (लेनी)' : (s.saudaType === 'sales' ? 'Sales (देनी)' : (s.saudaType || '-'));
        const catLabel = s.goldCategory ? (s.goldCategory === 'fine' ? 'Gold Fine' : 'Gold Kacha') : (s.saudaCategory === 'chorsa-999' ? 'Chorsa 999' : (s.saudaCategory === 'bank-9999' ? 'Bank 9999' : 'Kachi'));
        const sDate = s.saudaDate ? formatDate(s.saudaDate) : '-';

        htmlContent += `
              <tr>
                <td>${s.saudaNo || '-'}</td>
                <td>${sDate}</td>
                <td>${catLabel}</td>
                <td style="font-weight: bold; color: ${isPurchase ? '#1d4ed8' : '#b91c1c'};">${typeLabel}</td>
                <td class="num">${s.quantity || '-'}</td>
                <td class="num">${settledQty || '0'}</td>
                <td class="num bold">${pendingQty.toFixed(1)}</td>
                <td class="num">${rate ? (cat.isGold ? `₹${rate.toLocaleString('en-IN')}/10g` : `₹${rate.toLocaleString('en-IN')}`) : '-'}</td>
                <td class="num bold">${amount ? amount.toLocaleString('en-IN') : '0'}</td>
              </tr>
        `;
      });

      htmlContent += `
            </tbody>
          </table>
          <div style="margin-top: 4px; padding: 5px 8px; background: #f8fafc; border: 1px solid #333; font-size: 10.5px;">
            <div style="display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 2px;">
              <span>[${cat.label}] लेनी: ${pQty.toFixed(1)}g @ Avg: ₹${pAvg.toLocaleString('en-IN')}${cat.isGold ? '/10g' : ''}</span>
              <span>देनी: ${sQty.toFixed(1)}g @ Avg: ₹${sAvg.toLocaleString('en-IN')}${cat.isGold ? '/10g' : ''}</span>
            </div>
            <div style="border-top: 1px dashed #999; padding-top: 2px; font-weight: bold; font-size: 10.5px; color: ${nQty > 0 ? '#1d4ed8' : (nQty < 0 ? '#b91c1c' : '#333')};">
              ${nQty > 0 
                ? `Net [${cat.label}]: ${absNetQty.toFixed(1)}g लेनी (Purchase) | Avg भाव: ₹${netAvg.toLocaleString('en-IN')}${cat.isGold ? '/10g' : ''}` 
                : (nQty < 0 
                  ? `Net [${cat.label}]: ${absNetQty.toFixed(1)}g देनी (Sales) | Avg भाव: ₹${netAvg.toLocaleString('en-IN')}${cat.isGold ? '/10g' : ''}` 
                  : `Net [${cat.label}]: 0.0g (बराबर)`)}
            </div>
          </div>
        </div>
      `;
    });

    htmlContent += `
      </div>
    `;
  }

  htmlContent += `
      <div style="margin-top: 10px; font-size: 9.5px; color: #666; text-align: right;">
        Printed: ${new Date().toLocaleString('en-GB')}
      </div>
    </body>
    </html>
  `;

  const printFrame = document.createElement('iframe');
  printFrame.style.position = 'absolute';
  printFrame.style.top = '-9999px';
  printFrame.style.left = '-9999px';
  document.body.appendChild(printFrame);

  const printDoc = printFrame.contentDocument || printFrame.contentWindow.document;
  printDoc.open();
  printDoc.write(htmlContent.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="script-src \'none\';">'));
  printDoc.close();

  printFrame.contentWindow.focus();
  printFrame.contentWindow.print();

  setTimeout(() => {
    document.body.removeChild(printFrame);
  }, 1000);

  return true;
}

export function isBluetoothSupported() {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}

export function printCashBook(cashBook) {
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-GB') : '-';

  const incomingPayments = cashBook?.incoming?.payments || [];
  const outgoingPayments = cashBook?.outgoing?.payments || [];
  const totalIncoming = cashBook?.incoming?.total || 0;
  const totalOutgoing = cashBook?.outgoing?.total || 0;
  const balance = cashBook?.balance || 0;
  const cashInHand = cashBook?.cashInHand || 0;

  const allTransactions = [];
  incomingPayments.forEach((payment) => {
    allTransactions.push({
      date: payment.paymentDate,
      particular: payment.partyId?.partyName || '-',
      voucherType: 'Receipt',
      voucherNo: payment.paymentNo || '-',
      remark: payment.remark || '',
      debit: payment.amount || 0,
      credit: 0,
    });
  });
  outgoingPayments.forEach((payment) => {
    allTransactions.push({
      date: payment.paymentDate,
      particular: payment.partyId?.partyName || '-',
      voucherType: 'Payment',
      voucherNo: payment.paymentNo || '-',
      remark: payment.remark || '',
      debit: 0,
      credit: payment.amount || 0,
    });
  });

  allTransactions.sort((a, b) => new Date(a.date) - new Date(b.date));

  let runningBalance = 0;
  const transactionsWithBalance = allTransactions.map((t) => {
    runningBalance = runningBalance + t.debit - t.credit;
    return { ...t, balance: runningBalance };
  });

  let rowsHtml = '';
  transactionsWithBalance.forEach((t) => {
    rowsHtml += `
      <tr>
        <td class="center">${formatDate(t.date)}</td>
        <td>${t.particular}${t.remark ? ' (' + t.remark + ')' : ''}</td>
        <td class="center">${t.voucherType}</td>
        <td class="center">${t.voucherNo}</td>
        <td class="num">${t.debit > 0 ? Math.trunc(t.debit) : ''}</td>
        <td class="num">${t.credit > 0 ? Math.trunc(t.credit) : ''}</td>
        <td class="num bold">${Math.trunc(t.balance)}</td>
      </tr>
    `;
  });

  const htmlContent = `
    <html>
    <head>
      <title>Cash Book</title>
      <style>
        @page {
          size: A4;
          margin: 14mm 5mm 12mm 5mm;
          @top-center { content: "Cash Book"; font-size: 9px; border-bottom: 1px solid #333; padding-bottom: 2px; }
          @bottom-center { content: "Page " counter(page); font-size: 8px; }
        }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 9px; padding: 0; line-height: 1.2; }
        .ledger-header { text-align: center; margin-bottom: 6px; border-bottom: 1px solid #000; padding-bottom: 4px; }
        .ledger-header h2 { margin: 0; font-size: 13px; font-weight: normal; }
        .ledger-header .sub { margin: 2px 0 0; font-size: 9px; color: #333; }
        .ledger-table { width: 100%; border-collapse: collapse; margin-top: 4px; }
        .ledger-table th, .ledger-table td { border: 1px dotted #ccc; padding: 2px 4px; text-align: left; vertical-align: top; }
        .ledger-table th { font-weight: normal; background: none; font-size: 9px; }
        .ledger-table td { font-size: 9px; }
        .ledger-table .num { text-align: right; }
        .ledger-table .center { text-align: center; }
        .ledger-table .bold { font-weight: bold; }
        .ledger-table tbody tr:nth-child(even) { background: #f9f9f9; }
        .totals-row td { border-top: 2px solid #333; font-weight: bold; }
        .closing { margin-top: 6px; border-top: 1px solid #333; padding-top: 4px; }
        .closing table { width: 100%; border-collapse: collapse; }
        .closing td { border: none; padding: 1px 0; font-size: 9px; }
        .closing .num { text-align: right; }
      </style>
    </head>
    <body>
      <div class="ledger-header">
        <h2>Cash Book</h2>
        <div class="sub">${new Date().toLocaleDateString('en-GB')}</div>
      </div>

      <table class="ledger-table">
        <thead>
          <tr>
            <th style="width:40px;">Date</th>
            <th>Particulars</th>
            <th style="width:50px;" class="center">Type</th>
            <th style="width:70px;" class="center">Voucher No</th>
            <th style="width:65px;" class="num">Debit (Aaya)</th>
            <th style="width:65px;" class="num">Credit (Gya)</th>
            <th style="width:60px;" class="num">Balance (&#8377;)</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          <tr class="totals-row">
            <td colspan="4" class="center">Total</td>
            <td class="num">${Math.trunc(totalIncoming)}</td>
            <td class="num">${Math.trunc(totalOutgoing)}</td>
            <td class="num">${Math.trunc(balance)}</td>
          </tr>
        </tbody>
      </table>

      <div class="closing">
        <table>
          <tr>
            <td><strong>Total Incoming:</strong></td>
            <td class="num">&#8377;${Math.trunc(totalIncoming)}</td>
          </tr>
          <tr>
            <td><strong>Total Outgoing:</strong></td>
            <td class="num">&#8377;${Math.trunc(totalOutgoing)}</td>
          </tr>
          <tr>
            <td><strong>Closing Balance:</strong></td>
            <td class="num">&#8377;${Math.trunc(balance)}</td>
          </tr>
          <tr>
            <td><strong>Cash In Hand:</strong></td>
            <td class="num">&#8377;${Math.trunc(cashInHand)}</td>
          </tr>
        </table>
      </div>

      <div style="margin-top: 10px; font-size: 8px; color: #666; text-align: right;">
        Printed: ${new Date().toLocaleString('en-GB')}
      </div>
    </body>
    </html>
  `;

  const printFrame = document.createElement('iframe');
  printFrame.style.position = 'absolute';
  printFrame.style.top = '-9999px';
  printFrame.style.left = '-9999px';
  document.body.appendChild(printFrame);

  const printDoc = printFrame.contentDocument || printFrame.contentWindow.document;
  printDoc.open();
  printDoc.write(htmlContent.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="script-src \'none\';">'));
  printDoc.close();

  printFrame.contentWindow.focus();
  printFrame.contentWindow.print();

  setTimeout(() => {
    document.body.removeChild(printFrame);
  }, 1000);

  return true;
}

export async function printInvoiceThermal(invoice) {

  let htmlContent = '';

  console.log(invoice)
  
  const partyName = invoice.partyId?.partyName || invoice.partyName || '-';
  const invDate = invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString('en-GB') : '-';
  const invNo = invoice.invoiceNo || 'INV-' + String(invoice.id).padStart(4, '0');
  const isReturn = invoice.isReturn || false;

  htmlContent += `
    <html>
    <head>
      <title>Invoice</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 8px; padding: 4px; line-height: 1.1; }
        h1 { text-align: center; margin: 0 0 2px; font-size: 11px; }
        p { margin: 1px 0; }
        .header { margin-bottom: 3px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 3px; }
        th, td { border: 1px solid #ddd; padding: 1px 2px; text-align: left; }
        th { background-color: #f2f2f2; font-weight: bold; }
        .section-title { font-weight: bold; margin-top: 4px; margin-bottom: 2px; }
        .total-section { margin-top: 5px; }
        .small-font { font-size: 7px; }
        @media print {
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      <h1>BR JEWELLERS - ${isReturn ? 'Purchase Return' : 'Purchase Invoice'}</h1>
      <div class="header">
        <p><strong>Party:</strong> ${partyName}</p>
        <p><strong>Date:</strong> ${invDate}</p>
        <p><strong>Invoice:</strong> ${invNo}</p>
      </div>
  `;

  // Items table
  htmlContent += `
    <div class="section-title">INVOICE ITEMS</div>
    <table>
      <thead>
        <tr>
          <th>Sr</th>
          <th>Pagga No</th>
          <th>Weight(g)</th>
          <th>Touch</th>
          <th>Fine(g)</th>
        </tr>
      </thead>
      <tbody>
  `;

  const items = invoice.items?.filter(i => i.paggaNo || i.weight || i.touch || i.fine) || [];
  let totalWt = 0, totalFine = 0;

  items.forEach((item, i) => {
    const wt = parseFloat(item.weight) || 0;
    const touch = parseFloat(item.touch) || 0;
    const fine = wt * touch / 100;
    const dec = fine % 1;
    const roundedFine = Math.floor(fine) + (dec < 0.45 ? 0 : dec < 0.9 ? 0.5 : 1);
    totalWt += wt;
    totalFine += roundedFine;

    htmlContent += `
      <tr>
        <td>${i + 1}</td>
        <td>${item.paggaNo || '-'}</td>
        <td>${wt.toFixed(2)}</td>
        <td>${touch.toFixed(2)}</td>
        <td>${roundedFine.toFixed(2)}</td>
      </tr>
    `;
  });

  htmlContent += `
      </tbody>
    </table>
  `;

  // Sauda Cuts table (smaller font)
  if (invoice.saudaCuts && invoice.saudaCuts.length > 0) {
    const hasCrossCut = invoice.saudaCuts.some(c => c.isCrossCut);
    htmlContent += `
      <div class="section-title">SAUDA CUTS DETAILS</div>
      <table class="small-font">
        <thead>
          <tr>
            <th>Sauda No</th>
            <th>Booking Qty</th>
            <th>Delivered</th>
            <th>Rate</th>
            <th>Cut Fine</th>
            ${hasCrossCut ? '<th>Cross Qty</th>' : ''}
            ${hasCrossCut ? '<th>Buy Price</th>' : ''}
            ${hasCrossCut ? '<th>Sell Price</th>' : ''}
            ${hasCrossCut ? '<th>Amount</th>' : ''}
          </tr>
        </thead>
        <tbody>
    `;
    invoice.saudaCuts.forEach((cut) => {
      const isPurchase = invoice.type === 'Purchase' || invoice.type === 'Purchase Return';
      const buyPrice = isPurchase ? cut.rate : cut.sourceRate;
      const sellPrice = isPurchase ? cut.sourceRate : cut.rate;
      const crossCutAmount = cut.isCrossCut && cut.crosscutQuantity && cut.rate 
        ? (cut.crosscutQuantity * cut.rate / 1000).toFixed(2) 
        : '-';
      htmlContent += `
        <tr>
          <td>${cut.saudaNo || '-'}</td>
          <td>${cut.quantity?.toFixed(2) || '-'}</td>
          <td>${cut.delivered?.toFixed(2) || '-'}</td>
          <td>${cut.rate?.toFixed(2) || '-'}</td>
          <td>${cut.cutFine?.toFixed(2) || '-'}</td>
          ${hasCrossCut ? `<td>${cut.isCrossCut ? (cut.crosscutQuantity || '-') : '-'}</td>` : ''}
          ${hasCrossCut ? `<td>${cut.isCrossCut && buyPrice ? ('₹' + buyPrice.toLocaleString('en-IN')) : '-'}</td>` : ''}
          ${hasCrossCut ? `<td>${cut.isCrossCut && sellPrice ? ('₹' + sellPrice.toLocaleString('en-IN')) : '-'}</td>` : ''}
          ${hasCrossCut ? `<td>${crossCutAmount}</td>` : ''}
        </tr>
      `;
    });
    htmlContent += `
        </tbody>
      </table>
    `;
  }

  // Total section
  htmlContent += `
    <div class="section-title total-section">TOTAL</div>
    <table>
      <tbody>
        <tr>
          <td><strong>Total Weight</strong></td>
          <td>${totalWt.toFixed(2)}g</td>
        </tr>
        <tr>
          <td><strong>Total Fine</strong></td>
          <td>${totalFine.toFixed(2)}g</td>
        </tr>
      </tbody>
    </table>
    <p style="margin-top: 30px; color: #666;">Printed: ${new Date().toLocaleString('en-GB')}</p>
  `;

  htmlContent += `
    </body>
    </html>
  `;

  // Print directly without opening new tab using iframe
  const printFrame = document.createElement('iframe');
  printFrame.style.position = 'absolute';
  printFrame.style.top = '-9999px';
  printFrame.style.left = '-9999px';
  document.body.appendChild(printFrame);
  
  const printDoc = printFrame.contentDocument || printFrame.contentWindow.document;
  printDoc.open();
  printDoc.write(htmlContent.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="script-src \'none\';">'));
  printDoc.close();
  
  printFrame.contentWindow.focus();
  printFrame.contentWindow.print();
  
  setTimeout(() => {
    document.body.removeChild(printFrame);
  }, 1000);

  return true;
}

export async function printSalesInvoiceBluetooth(invoice) {
  let htmlContent = '';

  console.log(invoice)
  
  const partyName = invoice.partyId?.partyName || invoice.partyName || '-';
  const invDate = invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString('en-GB') : '-';
  const invNo = invoice.salesInvoiceNo || 'SINV-' + String(invoice._id || invoice.id).padStart(4, '0');
  const isReturn = invoice.isReturn || false;

  console.log(isReturn)

  htmlContent += `
    <html>
    <head>
      <title>Sales Invoice</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: Arial, sans-serif; 
          font-size: 16px; 
          padding: 5px;
          width: 80mm;
          text-align: center;
        }
        h1 { 
          text-align: center; 
          margin-bottom: 5px; 
          font-size: 16px; 
          font-weight: bold;
        }
        .header { margin-bottom: 10px; }
        p { margin: 2px 0; font-size: 14px; font-weight: bold; }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-bottom: 10px; 
        }
        th, td { 
          padding: 2px; 
          text-align: left; 
          font-size: 12px;
          font-weight: 700;
        }
        th { 
          background-color: #f2f2f2; 
          font-weight: bold; 
        }
        .total-section { margin-top: 10px; }
        .footer { margin-top: 10px; font-size: 10px; text-align: center; }
        @media print {
          body { padding: 0; }
          @page {
            size: 80mm auto;
            margin: 0;
          }
        }
      </style>
    </head>
    <body>
      <h1>${isReturn ? 'SALES RETURN' : 'Sales Invoice'}</h1>
      <div class="header">
        <p>Name: ${partyName}</p>
        <p>Date: ${invDate}</p>
        <p>Invoice No: ${invNo}</p>
      </div>
  `;

  // Add separator line
  htmlContent += `<hr style="border: 1px solid #ddd; margin: 5px 0;">`;

  // Table header
  htmlContent += `
    <table>
      <thead>
        <tr>
          <th>Sr</th>
          <th>Pagga</th>
          <th>Wt(g)</th>
          <th>Touch</th>
          <th>Fine(g)</th>
        </tr>
      </thead>
      <tbody>
  `;

  const items = invoice.paggaIds || [];
  let totalWt = 0, totalFine = 0;

  items.forEach((item, i) => {
    const wt = parseFloat(item.weight) || 0;
    const touch = parseFloat(item.touch) || 0;
    const fine = wt * touch / 100;
    const dec = fine % 1;
    const roundedFine = Math.floor(fine) + (dec < 0.45 ? 0 : dec < 0.9 ? 0.5 : 1);
    totalWt += wt;
    totalFine += roundedFine;

    htmlContent += `
      <tr>
        <td>${i + 1}</td>
        <td>${item.paggaNo || '-'}</td>
        <td>${wt.toFixed(2)}</td>
        <td>${touch.toFixed(2)}</td>
        <td>${roundedFine.toFixed(2)}</td>
      </tr>
    `;
  });

  htmlContent += `
      </tbody>
    </table>
  `;

  // Add separator line
  htmlContent += `<hr style="border: 1px solid #ddd; margin: 5px 0;">`;

  // Total section
  htmlContent += `
    <div class="total-section">
      <p style="font-weight: 500; font-size: 12px;">Gross Wt: ${totalWt.toFixed(2)}g</p>
      <p>Total Fine: ${totalFine.toFixed(2)}g</p>
    </div>
  `;

  // Footer
  htmlContent += `<hr style="border: 1px solid #ddd; margin: 10px 0;">`;
  htmlContent += `<div class="footer">Thank you for your business!</div>`;

  htmlContent += `
    </body>
    </html>
  `;

  // Print directly without opening new tab using iframe
  const printFrame = document.createElement('iframe');
  printFrame.style.position = 'absolute';
  printFrame.style.top = '-9999px';
  printFrame.style.left = '-9999px';
  document.body.appendChild(printFrame);
  
  const printDoc = printFrame.contentDocument || printFrame.contentWindow.document;
  printDoc.open();
  printDoc.write(htmlContent.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="script-src \'none\';">'));
  printDoc.close();
  
  printFrame.contentWindow.focus();
  printFrame.contentWindow.print();
  
  setTimeout(() => {
    document.body.removeChild(printFrame);
  }, 1000);

  return true;
}

export async function printInvoiceBluetooth(invoice) {
  let htmlContent = '';
  
  const partyName = invoice.partyId?.partyName || invoice.partyName || '-';
  const invDate = invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString('en-GB') : '-';
  const invNo = invoice.invoiceNo || 'INV-' + String(invoice.id).padStart(4, '0');
  const isReturn = invoice.isReturn || false;

  htmlContent += `
    <html>
    <head>
      <title>Invoice</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: Arial, sans-serif; 
          font-size: 16px; 
          padding: 5px;
          width: 80mm;
          text-align: center;
        }
        h1 { 
          text-align: center; 
          margin-bottom: 5px; 
          font-size: 16px; 
          font-weight: bold;
        }
        .header { margin-bottom: 10px; }
        p { margin: 2px 0; font-size: 14px; font-weight: bold; }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-bottom: 10px; 
        }
        th, td { 
          padding: 2px; 
          text-align: left; 
          font-size: 12px;
          font-weight: 700;
        }
        th { 
          background-color: #f2f2f2; 
          font-weight: bold; 
        }
        .total-section { margin-top: 10px; }
        .footer { margin-top: 10px; font-size: 10px; text-align: center; }
        @media print {
          body { padding: 0; }
          @page {
            size: 80mm auto;
            margin: 0;
          }
        }
      </style>
    </head>
    <body>
      <h1>BR JEWELLERS - ${isReturn ? 'Purchase Return' : 'Purchase Invoice'}</h1>
      <div class="header">
        <p>Name: ${partyName}</p>
        <p>Date: ${invDate}</p>
        <p>Invoice No: ${invNo}</p>
      </div>
  `;

  // Add separator line
  htmlContent += `<hr style="border: 1px solid #ddd; margin: 5px 0;">`;

  // Table header
  htmlContent += `
    <table>
      <thead>
        <tr>
          <th>Sr</th>
          <th>Pagga</th>
          <th>Wt(g)</th>
          <th>Touch</th>
          <th>Fine(g)</th>
        </tr>
      </thead>
      <tbody>
  `;

  const items = invoice.items?.filter(i => i.paggaNo || i.weight || i.touch || i.fine) || [];
  let totalWt = 0, totalFine = 0;

  items.forEach((item, i) => {
    const wt = parseFloat(item.weight) || 0;
    const touch = parseFloat(item.touch) || 0;
    const fine = wt * touch / 100;
    const dec = fine % 1;
    const roundedFine = Math.floor(fine) + (dec < 0.45 ? 0 : dec < 0.9 ? 0.5 : 1);
    totalWt += wt;
    totalFine += roundedFine;

    htmlContent += `
      <tr>
        <td>${i + 1}</td>
        <td>${item.paggaNo || '-'}</td>
        <td>${wt.toFixed(2)}</td>
        <td>${touch.toFixed(2)}</td>
        <td>${roundedFine.toFixed(2)}</td>
      </tr>
    `;
  });

  htmlContent += `
      </tbody>
    </table>
  `;

  // Add separator line
  htmlContent += `<hr style="border: 1px solid #ddd; margin: 5px 0;">`;

  // Total section
  htmlContent += `
    <div class="total-section">
      <p style="font-weight: 500; font-size: 12px;">Gross Wt: ${totalWt.toFixed(2)}g</p>
      <p>Total Fine: ${totalFine.toFixed(2)}g</p>
    </div>
  `;

  // Footer
  htmlContent += `<hr style="border: 1px solid #ddd; margin: 10px 0;">`;
  htmlContent += `<div class="footer">Thank you for your business!</div>`;

  htmlContent += `
    </body>
    </html>
  `;

  // Print directly without opening new tab using iframe
  const printFrame = document.createElement('iframe');
  printFrame.style.position = 'absolute';
  printFrame.style.top = '-9999px';
  printFrame.style.left = '-9999px';
  document.body.appendChild(printFrame);
  
  const printDoc = printFrame.contentDocument || printFrame.contentWindow.document;
  printDoc.open();
  printDoc.write(htmlContent.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="script-src \'none\';">'));
  printDoc.close();
  
  printFrame.contentWindow.focus();
  printFrame.contentWindow.print();
  
  setTimeout(() => {
    document.body.removeChild(printFrame);
  }, 1000);

  return true;
}

export function printKachiStock(stockData) {
  const puggas = (stockData?.puggas || []).filter(p => !p.isPurchaseReturn);
  const totalPuggas = puggas.length;
  const totalWeight = puggas.reduce((sum, p) => sum + (Number(p.weight) || 0), 0);
  const totalFine = puggas.reduce((sum, p) => sum + (Number(p.fine) || 0), 0);

  let rowsHtml = '';
  puggas.forEach((item, i) => {
    const wt = parseFloat(item.weight) || 0;
    const touch = parseFloat(item.touch) || 0;
    const fine = item.fine ? parseFloat(item.fine) : (wt * touch / 100);
    const dec = fine % 1;
    const roundedFine = Math.floor(fine) + (dec < 0.45 ? 0 : dec < 0.9 ? 0.5 : 1);
    const receivedFrom = item.boughtFrom || item.partyName || '-';

    rowsHtml += `
      <tr>
        <td>${i + 1}</td>
        <td>${item.paggaNo || '-'}</td>
        <td>${wt.toFixed(2)}</td>
        <td>${touch.toFixed(2)}</td>
        <td>${roundedFine.toFixed(2)}</td>
        <td>${receivedFrom}</td>
      </tr>
    `;
  });

  const htmlContent = `
    <html>
    <head>
      <title>Kachi Stock</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 8px; padding: 4px; line-height: 1.1; }
        h1 { text-align: center; margin: 0 0 2px; font-size: 11px; }
        p { margin: 1px 0; }
        .header { margin-bottom: 3px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 3px; }
        th, td { border: 1px solid #ddd; padding: 1px 2px; text-align: left; }
        th { background-color: #f2f2f2; font-weight: bold; }
        .section-title { font-weight: bold; margin-top: 4px; margin-bottom: 2px; }
        .total-section { margin-top: 5px; }
        .small-font { font-size: 7px; }
        @media print {
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      <h1>BR JEWELLERS - Kachi Stock</h1>
      <div class="header">
        <p><strong>Report:</strong> Kachi Stock (Available Paggas)</p>
        <p><strong>Date:</strong> ${new Date().toLocaleDateString('en-GB')}</p>
        <p><strong>Total Paggas in Stock:</strong> ${totalPuggas}</p>
      </div>

      <div class="section-title">KACHI STOCK ITEMS</div>
      <table>
        <thead>
          <tr>
            <th>Sr</th>
            <th>Pagga No</th>
            <th>Weight(g)</th>
            <th>Touch</th>
            <th>Fine(g)</th>
            <th>Received From</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="6" style="text-align:center;">No kachi stock records found</td></tr>'}
        </tbody>
      </table>

      <div class="section-title total-section">TOTAL</div>
      <table>
        <tbody>
          <tr>
            <td><strong>Total Paggas</strong></td>
            <td>${totalPuggas} Pcs</td>
          </tr>
          <tr>
            <td><strong>Total Weight</strong></td>
            <td>${totalWeight.toFixed(2)}g</td>
          </tr>
          <tr>
            <td><strong>Total Fine</strong></td>
            <td>${totalFine.toFixed(2)}g</td>
          </tr>
        </tbody>
      </table>
      <p style="margin-top: 25px; color: #666;">Printed: ${new Date().toLocaleString('en-GB')}</p>
    </body>
    </html>
  `;

  const printFrame = document.createElement('iframe');
  printFrame.style.position = 'absolute';
  printFrame.style.top = '-9999px';
  printFrame.style.left = '-9999px';
  document.body.appendChild(printFrame);

  const printDoc = printFrame.contentDocument || printFrame.contentWindow.document;
  printDoc.open();
  printDoc.write(htmlContent.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="script-src \'none\';">'));
  printDoc.close();

  printFrame.contentWindow.focus();
  printFrame.contentWindow.print();

  setTimeout(() => {
    if (document.body.contains(printFrame)) {
      document.body.removeChild(printFrame);
    }
  }, 1000);

  return true;
}

