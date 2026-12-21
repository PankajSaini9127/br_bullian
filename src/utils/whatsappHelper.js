/**
 * WhatsApp Payment Reminder Utility
 * Supports Meta WhatsApp Cloud API (template: payment_reminder)
 * with automatic seamless fallback to manual WhatsApp click-to-chat.
 */

import { 
  sendPaymentReminderCloudApi, 
  sendLedgerPdfCloudApi, 
  fetchLedgerPdfBlob,
  sendChorsaInvoiceCloudApi,
  sendGoldInvoiceCloudApi,
  sendPaymentWhatsAppCloudApi,
  sendPendingDeliveryCloudApi,
  sendSaudaWhatsAppCloudApi
} from '../services/whatsappService';
import { toast } from 'react-toastify';

export const getWhatsAppLedgerMessage = ({ partyName, amount, transactionType }) => {
  return getWhatsAppReminderMessage({ partyName, amount, transactionType });
};

export const getWhatsAppReminderMessage = ({ partyName, amount, transactionType }) => {
  const formattedAmount = Math.round(Math.abs(amount || 0)).toLocaleString('en-IN');
  const typeText = transactionType || 'पार्टी देगी';
  return `*TRANSACTION SUMMARY*\n• Party: *${partyName || '-'}*\n• Amount: *₹${formattedAmount}*\n• Transaction Type: *${typeText}*\n\nKindly check and clear. 🙏\nThank you!`;
};

export const getWhatsAppUrl = (phone, message) => {
  let cleanPhone = (phone || '').toString().replace(/\D/g, '');
  if (cleanPhone.length === 10) {
    cleanPhone = `91${cleanPhone}`;
  }
  const encodedText = encodeURIComponent(message);
  if (cleanPhone && cleanPhone.length >= 10) {
    return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedText}`;
  }
  return `https://api.whatsapp.com/send?text=${encodedText}`;
};

export const openWhatsAppPaymentReminder = ({ phone, partyName, amount, transactionType }) => {
  const message = getWhatsAppReminderMessage({ partyName, amount, transactionType });
  const url = getWhatsAppUrl(phone, message);
  window.open(url, '_blank');
  toast.success(`WhatsApp रिमाइंडर खोल दिया गया है (${partyName || 'पार्टी'}) 💬`, {
    autoClose: 3500,
  });
  return { success: true, manual: true, phone, message, url };
};

/**
 * Send Payment Reminder directly via normal WhatsApp (default) in the exact Meta template format,
 * or via Meta Cloud API when preferManual=false.
 */
export const sendPaymentReminder = async ({ partyId, phone, partyName, amount, transactionType, isPaymentEntry = false, preferManual = true }) => {
  if (preferManual) {
    return openWhatsAppPaymentReminder({ phone, partyName, amount, transactionType });
  }

  const toastId = toast.loading('WhatsApp Cloud API (payment_reminder) भेजा जा रहा है...');
  try {
    const res = await sendPaymentReminderCloudApi({ partyId, phone, partyName, amount, transactionType, isPaymentEntry });
    toast.dismiss(toastId);
    toast.success(`WhatsApp मैसेज सफलतापूर्वक भेज दिया गया! (${partyName || 'पार्टी'}) ✅`, {
      autoClose: 4000,
    });
    return { success: true, data: res };
  } catch (error) {
    toast.dismiss(toastId);
    const errMsg = error.response?.data?.message || error.message || 'WhatsApp मैसेज भेजने में त्रुटि हुई';
    console.error('[WhatsApp Cloud API] Error:', errMsg);
    toast.error(`WhatsApp संदेश नहीं भेजा जा सका: ${errMsg}`, { autoClose: 5000 });
    return { success: false, error: errMsg };
  }
};

/**
 * Open normal WhatsApp (without Cloud API) with Ledger PDF attached:
 * - Mobile (Web Share API): attaches the actual PDF file + message via share sheet
 *   (and copies party's mobile number to clipboard for quick 1-tap search in WhatsApp).
 * - Desktop / fallback: downloads the PDF and opens party's WhatsApp chat directly by mobile number.
 */
export const openWhatsAppLedgerPdf = async ({ partyId, phone, partyName, amount, transactionType, startDate = '', endDate = '' }) => {
  const message = getWhatsAppLedgerMessage({ partyName, amount, transactionType });
  const url = getWhatsAppUrl(phone, message);
  const cleanPhone = (phone || '').toString().replace(/\D/g, '').slice(-10);
  const toastId = toast.loading('लेजर PDF तैयार किया जा रहा है...');

  try {
    const pdfBlob = await fetchLedgerPdfBlob(partyId, startDate, endDate);
    const safeName = (partyName || 'Party').replace(/[^a-zA-Z0-9_\- ]/g, '').trim().replace(/\s+/g, '_') || 'Party';
    const fileName = `Ledger_${safeName}.pdf`;
    const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

    // Mobile browsers with Web Share API file support (attaches PDF + message directly)
    if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
      try {
        if (cleanPhone && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(cleanPhone).catch(() => {});
        }
        toast.dismiss(toastId);
        if (cleanPhone) {
          toast.info(`WhatsApp चुनें — पार्टी नंबर (${cleanPhone}) कॉपी हो गया है 📋`, { autoClose: 4000 });
        }
        await navigator.share({
          files: [pdfFile],
          title: `${partyName || 'Party'} Ledger Statement`,
          text: message,
        });
        toast.success(`लेजर PDF शेयर हो गया! (${partyName || 'पार्टी'}) 💬`, { autoClose: 3500 });
        return { success: true, manual: true, shared: true };
      } catch (shareErr) {
        if (shareErr?.name === 'AbortError') {
          return { success: false, manual: true, cancelled: true };
        }
        // Fallback to download + direct WhatsApp URL below
      }
    }

    // Desktop / fallback: download PDF and open party's WhatsApp chat directly by mobile number
    const blobUrl = window.URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 5000);

    const opened = window.open(url, '_blank');
    if (!opened) {
      window.location.href = url;
    }

    toast.dismiss(toastId);
    toast.success(`लेजर PDF डाउनलोड हो गया और WhatsApp खुल गया (${partyName || 'पार्टी'}) — अब PDF अटैच करके भेज दें 💬`, { autoClose: 5000 });
    return { success: true, manual: true, downloaded: true, url };
  } catch (error) {
    toast.dismiss(toastId);
    console.error('[Normal WhatsApp] Ledger PDF download failed:', error);
    const opened = window.open(url, '_blank');
    if (!opened) {
      window.location.href = url;
    }
    toast.warning(`PDF डाउनलोड नहीं हो सका, लेकिन WhatsApp मैसेज खोल दिया गया है (${partyName || 'पार्टी'}) 💬`, { autoClose: 4500 });
    return { success: true, manual: true, pdfFailed: true, url };
  }
};

/**
 * Send Ledger PDF via Normal WhatsApp (default) or Meta Cloud API when preferManual=false
 */
export const sendLedgerPdfWhatsAppWithFallback = async ({ partyId, phone, partyName, amount, transactionType, startDate = '', endDate = '', preferManual = true }) => {
  if (preferManual) {
    return openWhatsAppLedgerPdf({ partyId, phone, partyName, amount, transactionType, startDate, endDate });
  }

  const toastId = toast.loading('WhatsApp पर लेजर PDF (party_leadger_pdf) भेजा जा रहा है...');
  try {
    const res = await sendLedgerPdfCloudApi({ partyId, phone, startDate, endDate, amount, transactionType });
    toast.dismiss(toastId);
    toast.success(`WhatsApp पर लेजर PDF सफलतापूर्वक भेज दिया गया! (${partyName}) ✅`, { autoClose: 4000 });
    return { success: true, data: res };
  } catch (error) {
    toast.dismiss(toastId);
    const errMsg = error.response?.data?.message || error.message || 'WhatsApp पर लेजर PDF भेजने में त्रुटि';
    console.error('[WhatsApp Cloud API] Ledger PDF failed:', errMsg);
    toast.error(`WhatsApp PDF संदेश नहीं भेजा जा सका: ${errMsg}`, { autoClose: 5000 });
    return { success: false, error: errMsg };
  }
};

/**
 * Format WhatsApp message for Chorsa 999 / Bank 9999 invoice
 */
export const formatChorsaBankInvoiceWhatsAppMessage = ({ partyName, invoiceNo, date, categoryName, typeText, weight, cuts = [] }) => {
  const formattedWeight = (Number(weight) || 0).toFixed(2);
  const totalAmt = Math.trunc(cuts.reduce((s, c) => s + ((Number(c.cutWeight || c.cutFine) || 0) * (Number(c.rate) || 0) / 1000), 0));
  const formattedAmt = totalAmt > 0 ? totalAmt.toLocaleString('en-IN') : '0';

  let cutsText = '-';
  if (cuts.length > 0) {
    cutsText = cuts.map((cut, i) => {
      const cutQty = (Number(cut.cutWeight || cut.cutFine) || 0).toFixed(2);
      const rate = Number(cut.rate) || 0;
      const amt = Math.trunc((cutQty * rate) / 1000);
      const saudaName = cut.saudaNo || (cut.isBhavCut ? 'Bhav Cut' : '-');
      return `• #${saudaName}: ${cutQty}g @ ₹${rate ? rate.toLocaleString('en-IN') : '-'} = ₹${amt ? amt.toLocaleString('en-IN') : '-'}`;
    }).join('\n');
  }

  let msg = `• Party: *${partyName || '-'}*\n`;
  msg += `• Invoice No: *${invoiceNo || '-'}*\n`;
  msg += `• Date: *${date || '-'}*\n`;
  msg += `• Category: *${categoryName || 'Chorsa 999'}*\n`;
  msg += `• Type: *${typeText || 'Purchase'}*\n`;
  msg += `• Weight: *${formattedWeight}g*\n\n`;
  msg += `📊 *SAUDA CUT DETAILS:*\n`;
  msg += `${cutsText}\n\n`;
  msg += `• Total Amount: *₹${formattedAmt}*\n\n`;
  msg += `Thank you for your business! 🙏`;

  return msg;
};

/**
 * Send Chorsa/Bank Invoice via WhatsApp Cloud API (Template: chorsa_invoice_template)
 */
export const sendChorsaInvoiceWhatsApp = async ({ chorsaId, phone, partyName, invoiceNo, date, categoryName, typeText, weight, cuts = [] }) => {
  const toastId = toast.loading('WhatsApp (chorsa_invoice_template) भेजा जा रहा है...');
  try {
    const res = await sendChorsaInvoiceCloudApi({ chorsaId, phone });
    toast.dismiss(toastId);
    toast.success(`WhatsApp इनवॉइस सफलतापूर्वक भेज दिया गया! (${partyName}) ✅`, { autoClose: 4000 });
    return { success: true, data: res };
  } catch (error) {
    toast.dismiss(toastId);
    const errMsg = error.response?.data?.message || error.message || 'WhatsApp संदेश भेजने में त्रुटि हुई';
    console.error('[WhatsApp Cloud API] Chorsa invoice failed:', errMsg);
    toast.error(`WhatsApp संदेश नहीं भेजा जा सका: ${errMsg}`, { autoClose: 5000 });
    return { success: false, error: errMsg };
  }
};

/**
 * Format WhatsApp message for Gold Delivery Invoice (matching chorsa_invoice_template)
 */
export const formatGoldDeliveryWhatsAppMessage = ({
  partyName,
  invoiceNo,
  date,
  categoryName,
  typeText,
  weight,
  cuts = [],
  totalAmount
}) => {
  const formattedWeight = (Number(weight) || 0).toFixed(2);
  let cutsAmount = 0;
  let cutsText = '-';
  if (cuts.length > 0) {
    cutsText = cuts.map((cut) => {
      const cutQty = (Number(cut.cutWeight || cut.cutFine || cut.fine || cut.weight) || 0).toFixed(2);
      const rate = Number(cut.rate || cut.saudaId?.rate) || 0;
      const amt = Math.trunc((cutQty * rate) / 10);
      cutsAmount += amt;
      const saudaName = cut.saudaNo || cut.saudaId?.saudaNo || (cut.isBhavCut || cut.saudaId?.isBhavCut ? 'Bhav Cut' : '-');
      return `• #${saudaName}: ${cutQty}g @ ₹${rate ? rate.toLocaleString('en-IN') : '-'} / 10g = ₹${amt ? amt.toLocaleString('en-IN') : '-'}`;
    }).join('\n');
  }

  const finalAmt = (totalAmount != null && Number(totalAmount) > 0) ? Math.max(Number(totalAmount), cutsAmount) : cutsAmount;
  const formattedAmt = finalAmt > 0 ? Math.trunc(finalAmt).toLocaleString('en-IN') : '0';

  let msg = `• Party: *${partyName || '-'}*\n`;
  msg += `• Invoice No: *${invoiceNo || '-'}*\n`;
  msg += `• Date: *${date || '-'}*\n`;
  msg += `• Category: *${categoryName || 'Gold Fine 99.50'}*\n`;
  msg += `• Type: *${typeText || 'Sale'}*\n`;
  msg += `• Weight: *${formattedWeight}g*\n\n`;
  msg += `📊 *SAUDA CUT DETAILS:*\n`;
  msg += `${cutsText}\n\n`;
  msg += `• Total Amount: *₹${formattedAmt}*\n\n`;
  msg += `Thank you for your business! 🙏\n*BR BULLION*`;

  return msg;
};

/**
 * Open manual WhatsApp click-to-chat for Gold Delivery Invoice
 */
export const openWhatsAppGoldDelivery = ({
  phone,
  partyName,
  invoiceNo,
  date,
  categoryName,
  typeText,
  weight,
  cuts = [],
  totalAmount
}) => {
  const message = formatGoldDeliveryWhatsAppMessage({
    partyName,
    invoiceNo,
    date,
    categoryName,
    typeText,
    weight,
    cuts,
    totalAmount
  });
  const url = getWhatsAppUrl(phone, message);
  if (typeof window !== 'undefined') {
    window.open(url, '_blank');
  }
  toast.info(`WhatsApp Web पर गोल्ड डिलीवरी बिल खोल दिया गया है (${partyName || 'पार्टी'}) 💬`, { autoClose: 3500 });
  return { phone, message, url };
};

/**
 * Send Gold Delivery Invoice via WhatsApp Cloud API (Template: chorsa_invoice_template)
 * with automatic manual fallback
 */
export const sendGoldDeliveryWhatsAppWithFallback = async ({
  invoiceId,
  phone,
  partyName,
  invoiceNo,
  date,
  categoryName,
  typeText,
  weight,
  cuts = [],
  totalAmount,
  silent = false
}) => {
  if (!phone) {
    if (!silent) toast.error('इस पार्टी का मोबाइल नंबर उपलब्ध नहीं है!');
    return { success: false, error: 'No phone number' };
  }

  let toastId = null;
  if (!silent) {
    toastId = toast.loading('WhatsApp पर गोल्ड डिलीवरी विवरण भेजा जा रहा है...');
  }

  try {
    const res = await sendGoldInvoiceCloudApi({ invoiceId, phone });
    if (toastId) toast.dismiss(toastId);
    toast.success(`WhatsApp पर गोल्ड डिलीवरी विवरण सफलतापूर्वक भेज दिया गया! (${partyName || 'पार्टी'}) ✅`, { autoClose: 4000 });
    return { success: true, data: res };
  } catch (error) {
    if (toastId) toast.dismiss(toastId);
    const errMsg = error.response?.data?.message || error.message || 'WhatsApp Cloud API failed';
    console.warn('[WhatsApp Cloud API] Gold delivery send failed, falling back to WhatsApp Web:', errMsg);
    openWhatsAppGoldDelivery({
      phone,
      partyName,
      invoiceNo,
      date,
      categoryName,
      typeText,
      weight,
      cuts,
      totalAmount
    });
    return { success: true, fallback: true };
  }
};

/**
 * Send Payment Receipt / Voucher WhatsApp message in previous receipt format with live balance
 */
export const sendPaymentWhatsApp = async ({ payment, party }) => {
  const isIncoming = payment.paymentType === 'incoming';
  const resolvedParty = party || payment.party || payment.partyId || {};
  const pName = resolvedParty.partyName || payment.partyName || '-';
  const pId = resolvedParty._id || payment.partyId;
  const phone = resolvedParty.contactNo || payment.contactNo || '';

  const toastId = toast.loading('WhatsApp पर पेमेंट रसीद भेजी जा रही है...');
  try {
    const res = await sendPaymentWhatsAppCloudApi({
      paymentId: payment._id,
      payment,
      partyId: typeof pId === 'object' ? pId?._id : pId,
      phone
    });
    toast.dismiss(toastId);
    toast.success(`WhatsApp मैसेज सफलतापूर्वक भेज दिया गया! (${pName}) ✅`, { autoClose: 4000 });
    return { success: true, data: res };
  } catch (error) {
    toast.dismiss(toastId);
    const errMsg = error.response?.data?.message || error.message || 'WhatsApp संदेश नहीं भेजा जा सका';
    console.error('[WhatsApp Cloud API] Payment error:', errMsg);
    toast.error(`WhatsApp संदेश नहीं भेजा जा सका: ${errMsg}`, { autoClose: 5000 });
    return { success: false, error: errMsg };
  }
};

/**
 * Format WhatsApp message for Pending Delivery Statement with avg rates
 */
/**
 * Helper to parse and calculate pending delivery totals for both Silver and Gold
 */
export const parsePendingDeliverySaudas = (allSaudas, pendingDelivery = {}) => {
  const silverBuySaudas = [];
  const silverSellSaudas = [];
  const goldBuySaudas = [];
  const goldSellSaudas = [];

  allSaudas.forEach(s => {
    const isBuy = s.saudaType === 'purchase' || s.type === 'purchase' || s.saudaType === 'buy' || s.direction === 'buy' || s.direction === 'jama';
    const isSell = s.saudaType === 'sales' || s.type === 'sales' || s.saudaType === 'sell' || s.direction === 'sell' || s.direction === 'leni';

    const rawQty = parseFloat(s.pendingQty ?? s.pending ?? (parseFloat(s.quantity || 0) - parseFloat(s.delivered || 0) - parseFloat(s.crossQuantity || 0))) || 0;
    if (rawQty <= 0.001) return;

    const rate = parseFloat(s.rate) || 0;
    const rawDate = s.saudaDate || s.date || s.createdAt;
    let dateStr = '-';
    if (rawDate) {
      const d = new Date(rawDate);
      if (!isNaN(d.getTime())) {
        dateStr = d.toLocaleDateString('en-GB');
      }
    }

    const isGold = s.isGold === true || s.ratePer === 10 || !!s.goldCategory || (s.metal === 'gold');
    const rawCat = (s.goldCategory || s.saudaCategory || s.category || '').toLowerCase();

    let catStr = 'Kachi Fine';
    if (isGold || rawCat === 'fine' || rawCat.includes('gold')) {
      catStr = rawCat === 'kacha' ? 'Gold Kacha' : 'Gold Fine 99.50';
    } else if (rawCat.includes('chorsa') || rawCat.includes('pakki') || (rawCat.includes('999') && !rawCat.includes('9999'))) {
      catStr = 'Chorsa 999';
    } else if (rawCat.includes('bank') || rawCat.includes('9999')) {
      catStr = 'Bank 9999';
    } else {
      catStr = 'Kachi Fine';
    }

    const item = {
      saudaNo: s.saudaNo,
      date: dateStr,
      qty: rawQty,
      rate,
      ratePer: isGold ? (s.ratePer || 10) : (s.ratePer || 1000),
      category: catStr,
      isGold,
      totalVal: rawQty * rate,
    };

    if (isGold) {
      if (isBuy) goldBuySaudas.push(item);
      else if (isSell) goldSellSaudas.push(item);
    } else {
      if (isBuy) silverBuySaudas.push(item);
      else if (isSell) silverSellSaudas.push(item);
    }
  });

  // Silver Totals
  const calcSilverBuyQty = silverBuySaudas.reduce((acc, s) => acc + s.qty, 0);
  const calcSilverBuyVal = silverBuySaudas.reduce((acc, s) => acc + s.totalVal, 0);
  const silverBuyQty = calcSilverBuyQty > 0 ? calcSilverBuyQty : Number(pendingDelivery.silverSummary?.pQty ?? pendingDelivery.purchaseQty ?? pendingDelivery.pQty ?? 0);
  const silverBuyAvg = calcSilverBuyQty > 0 ? Math.round(calcSilverBuyVal / calcSilverBuyQty) : Number(pendingDelivery.silverSummary?.pAvg ?? pendingDelivery.purchaseAvgRate ?? pendingDelivery.pAvg ?? 0);
  const silverBuyAmt = Math.round((silverBuyQty * silverBuyAvg) / 1000);

  const calcSilverSellQty = silverSellSaudas.reduce((acc, s) => acc + s.qty, 0);
  const calcSilverSellVal = silverSellSaudas.reduce((acc, s) => acc + s.totalVal, 0);
  const silverSellQty = calcSilverSellQty > 0 ? calcSilverSellQty : Number(pendingDelivery.silverSummary?.sQty ?? pendingDelivery.salesQty ?? pendingDelivery.sQty ?? 0);
  const silverSellAvg = calcSilverSellQty > 0 ? Math.round(calcSilverSellVal / calcSilverSellQty) : Number(pendingDelivery.silverSummary?.sAvg ?? pendingDelivery.salesAvgRate ?? pendingDelivery.sAvg ?? 0);
  const silverSellAmt = Math.round((silverSellQty * silverSellAvg) / 1000);

  const silverNetQty = silverBuyQty - silverSellQty;
  const silverAbsNet = Math.abs(silverNetQty);
  const silverNetAvg = silverNetQty > 0 ? silverBuyAvg : (silverNetQty < 0 ? silverSellAvg : 0);
  const silverNetStatus = silverNetQty > 0 ? 'लेनी (Buy)' : (silverNetQty < 0 ? 'देनी (Sell)' : 'बराबर');

  // Gold Totals
  const calcGoldBuyQty = goldBuySaudas.reduce((acc, s) => acc + s.qty, 0);
  const calcGoldBuyVal = goldBuySaudas.reduce((acc, s) => acc + s.totalVal, 0);
  const goldBuyQty = calcGoldBuyQty > 0 ? calcGoldBuyQty : Number(pendingDelivery.goldSummary?.pQty ?? pendingDelivery.goldPurchaseQty ?? 0);
  const goldBuyAvg = calcGoldBuyQty > 0 ? Math.round(calcGoldBuyVal / calcGoldBuyQty) : Number(pendingDelivery.goldSummary?.pAvg ?? pendingDelivery.goldPurchaseAvgRate ?? 0);
  const goldBuyAmt = Math.round((goldBuyQty * goldBuyAvg) / 10);

  const calcGoldSellQty = goldSellSaudas.reduce((acc, s) => acc + s.qty, 0);
  const calcGoldSellVal = goldSellSaudas.reduce((acc, s) => acc + s.totalVal, 0);
  const goldSellQty = calcGoldSellQty > 0 ? calcGoldSellQty : Number(pendingDelivery.goldSummary?.sQty ?? pendingDelivery.goldSalesQty ?? 0);
  const goldSellAvg = calcGoldSellQty > 0 ? Math.round(calcGoldSellVal / calcGoldSellQty) : Number(pendingDelivery.goldSummary?.sAvg ?? pendingDelivery.goldSalesAvgRate ?? 0);
  const goldSellAmt = Math.round((goldSellQty * goldSellAvg) / 10);

  const goldNetQty = goldBuyQty - goldSellQty;
  const goldAbsNet = Math.abs(goldNetQty);
  const goldNetAvg = goldNetQty > 0 ? goldBuyAvg : (goldNetQty < 0 ? goldSellAvg : 0);
  const goldNetStatus = goldNetQty > 0 ? 'लेना है (Buy)' : (goldNetQty < 0 ? 'देना है (Sell)' : 'बराबर');

  const hasSilver = silverBuySaudas.length > 0 || silverSellSaudas.length > 0 || silverBuyQty > 0 || silverSellQty > 0;
  const hasGold = goldBuySaudas.length > 0 || goldSellSaudas.length > 0 || goldBuyQty > 0 || goldSellQty > 0;

  return {
    silverBuySaudas,
    silverSellSaudas,
    silverBuyQty,
    silverBuyAvg,
    silverBuyAmt,
    silverSellQty,
    silverSellAvg,
    silverSellAmt,
    silverNetQty,
    silverAbsNet,
    silverNetAvg,
    silverNetStatus,
    goldBuySaudas,
    goldSellSaudas,
    goldBuyQty,
    goldBuyAvg,
    goldBuyAmt,
    goldSellQty,
    goldSellAvg,
    goldSellAmt,
    goldNetQty,
    goldAbsNet,
    goldNetAvg,
    goldNetStatus,
    hasSilver,
    hasGold
  };
};

/**
 * Format WhatsApp message for Pending Delivery Statement with avg rates
 */
export const getWhatsAppPendingDeliveryMessage = ({ partyName, pendingDelivery = {} }) => {
  const currentDate = new Date().toLocaleDateString('en-GB');

  // Collect all individual saudas (from pendingDelivery.saudas or nested in categories)
  let allSaudas = Array.isArray(pendingDelivery.saudas) ? [...pendingDelivery.saudas] : [];
  if (allSaudas.length === 0 && Array.isArray(pendingDelivery.categories)) {
    pendingDelivery.categories.forEach(cat => {
      if (Array.isArray(cat.saudas) && cat.saudas.length > 0) {
        allSaudas.push(...cat.saudas);
      }
    });
  }

  const {
    silverBuySaudas,
    silverSellSaudas,
    silverBuyQty,
    silverBuyAvg,
    silverBuyAmt,
    silverSellQty,
    silverSellAvg,
    silverSellAmt,
    silverAbsNet,
    silverNetAvg,
    silverNetStatus,
    goldBuySaudas,
    goldSellSaudas,
    goldBuyQty,
    goldBuyAvg,
    goldBuyAmt,
    goldSellQty,
    goldSellAvg,
    goldSellAmt,
    goldAbsNet,
    goldNetAvg,
    goldNetStatus,
    hasSilver,
    hasGold
  } = parsePendingDeliverySaudas(allSaudas, pendingDelivery);

  let message = `📦 *PENDING SAUDA STATEMENT (बाकी सौदे)*\n`;
  message += `• Party: *${partyName || '-'}*\n`;
  message += `• Date: *${currentDate}*\n\n`;

  if (hasSilver) {
    if (hasGold) {
      message += `🥈 *SILVER SAUDAS (चांदी के बाकी सौदे)*\n`;
      message += `━━━━━━━━━━━━━━━━━━━━━\n`;
    }
    // Silver Buy Saudas
    message += `🟢 *BUY SAUDE (खरीद - चांदी लेनी)*\n`;
    message += `─────────────────────\n`;
    if (silverBuySaudas.length > 0) {
      silverBuySaudas.forEach((s, idx) => {
        const noTag = s.saudaNo ? ` (#${s.saudaNo})` : '';
        message += `${idx + 1}. ${s.date}${noTag} | *${s.qty.toFixed(1)}g @ ₹${s.rate.toLocaleString('en-IN')}* | *${s.category}*\n`;
      });
    } else if (silverBuyQty > 0) {
      message += `• कुल खरीद: ${silverBuyQty.toFixed(1)}g @ Avg ₹${silverBuyAvg.toLocaleString('en-IN')}\n`;
    } else {
      message += `_कोई चांदी खरीद सौदा बाकी नहीं_\n`;
    }
    message += `\n`;

    // Silver Sell Saudas
    message += `🔴 *SELL SAUDE (बिक्री - चांदी देनी)*\n`;
    message += `─────────────────────\n`;
    if (silverSellSaudas.length > 0) {
      silverSellSaudas.forEach((s, idx) => {
        const noTag = s.saudaNo ? ` (#${s.saudaNo})` : '';
        message += `${idx + 1}. ${s.date}${noTag} | *${s.qty.toFixed(1)}g @ ₹${s.rate.toLocaleString('en-IN')}* | *${s.category}*\n`;
      });
    } else if (silverSellQty > 0) {
      message += `• कुल बिक्री: ${silverSellQty.toFixed(1)}g @ Avg ₹${silverSellAvg.toLocaleString('en-IN')}\n`;
    } else {
      message += `_कोई चांदी बिक्री सौदा बाकी नहीं_\n`;
    }
    message += `\n`;

    // Silver Summary
    message += `📊 *चांदी कुल हिसाब (Silver Summary):*\n`;
    if (silverBuyQty > 0) {
      message += `🔹 कुल खरीद: ${silverBuyQty.toFixed(1)} g @ Avg भाव: *₹${silverBuyAvg.toLocaleString('en-IN')}* (मूल्य: ₹${silverBuyAmt.toLocaleString('en-IN')})\n`;
    }
    if (silverSellQty > 0) {
      message += `🔸 कुल बिक्री: ${silverSellQty.toFixed(1)} g @ Avg भाव: *₹${silverSellAvg.toLocaleString('en-IN')}* (मूल्य: ₹${silverSellAmt.toLocaleString('en-IN')})\n`;
    }
    message += `⚖️ *नेट चांदी बाकी:* *${silverAbsNet.toFixed(1)} g ${silverNetStatus}*`;
    if (silverNetAvg > 0) {
      message += ` @ Avg भाव: *₹${silverNetAvg.toLocaleString('en-IN')}*`;
    }
    message += `\n\n`;
  }

  if (hasGold) {
    message += `━━━━━━━━━━━━━━━━━━━━━\n`;
    message += `🥇 *GOLD SAUDAS (सोने के बाकी सौदे)*\n`;
    message += `━━━━━━━━━━━━━━━━━━━━━\n`;

    // Gold Buy Saudas
    message += `🟢 *BUY SAUDE (खरीद - सोना लेना)*\n`;
    message += `─────────────────────\n`;
    if (goldBuySaudas.length > 0) {
      goldBuySaudas.forEach((s, idx) => {
        const noTag = s.saudaNo ? ` (#${s.saudaNo})` : '';
        message += `${idx + 1}. ${s.date}${noTag} | *${s.qty.toFixed(2)}g @ ₹${s.rate.toLocaleString('en-IN')}/10g* | *${s.category}*\n`;
      });
    } else if (goldBuyQty > 0) {
      message += `• कुल खरीद: ${goldBuyQty.toFixed(2)}g @ Avg ₹${goldBuyAvg.toLocaleString('en-IN')}/10g\n`;
    } else {
      message += `_कोई सोना खरीद सौदा बाकी नहीं_\n`;
    }
    message += `\n`;

    // Gold Sell Saudas
    message += `🔴 *SELL SAUDE (बिक्री - सोना देना)*\n`;
    message += `─────────────────────\n`;
    if (goldSellSaudas.length > 0) {
      goldSellSaudas.forEach((s, idx) => {
        const noTag = s.saudaNo ? ` (#${s.saudaNo})` : '';
        message += `${idx + 1}. ${s.date}${noTag} | *${s.qty.toFixed(2)}g @ ₹${s.rate.toLocaleString('en-IN')}/10g* | *${s.category}*\n`;
      });
    } else if (goldSellQty > 0) {
      message += `• कुल बिक्री: ${goldSellQty.toFixed(2)}g @ Avg ₹${goldSellAvg.toLocaleString('en-IN')}/10g\n`;
    } else {
      message += `_कोई सोना बिक्री सौदा बाकी नहीं_\n`;
    }
    message += `\n`;

    // Gold Summary
    message += `📊 *सोना कुल हिसाब (Gold Summary):*\n`;
    if (goldBuyQty > 0) {
      message += `🔹 कुल खरीद: ${goldBuyQty.toFixed(2)} g @ Avg भाव: *₹${goldBuyAvg.toLocaleString('en-IN')}/10g* (मूल्य: ₹${goldBuyAmt.toLocaleString('en-IN')})\n`;
    }
    if (goldSellQty > 0) {
      message += `🔸 कुल बिक्री: ${goldSellQty.toFixed(2)} g @ Avg भाव: *₹${goldSellAvg.toLocaleString('en-IN')}/10g* (मूल्य: ₹${goldSellAmt.toLocaleString('en-IN')})\n`;
    }
    message += `⚖️ *नेट सोना बाकी:* *${goldAbsNet.toFixed(2)} g ${goldNetStatus}*`;
    if (goldNetAvg > 0) {
      message += ` @ Avg भाव: *₹${goldNetAvg.toLocaleString('en-IN')}/10g*`;
    }
    message += `\n\n`;
  }

  if (!hasSilver && !hasGold) {
    message += `_कोई बाकी सौदा उपलब्ध नहीं है_\n\n`;
  }

  message += `━━━━━━━━━━━━━━━━━━━━━\n`;
  message += `Kindly review and confirm. 🙏\n*BR BULLION*`;
  return message;
};

/**
 * Open manual WhatsApp click-to-chat for Pending Delivery
 */
export const openWhatsAppPendingDelivery = ({ phone, partyName, pendingDelivery }) => {
  const message = getWhatsAppPendingDeliveryMessage({ partyName, pendingDelivery });
  const url = getWhatsAppUrl(phone, message);
  window.open(url, '_blank');
  toast.success(`WhatsApp मैसेज सफलतापूर्वक भेज दिया गया! (${partyName || 'पार्टी'}) 💬`, {
    autoClose: 3500,
  });
  return { phone, message, url };
};

/**
 * Send Pending Delivery statement via Cloud API with automatic manual fallback
 */
export const sendPendingDeliveryWhatsApp = async ({ partyId, phone, partyName, pendingDelivery, preferManual = false }) => {
  if (preferManual) {
    return openWhatsAppPendingDelivery({ phone, partyName, pendingDelivery });
  }

  const toastId = toast.loading('WhatsApp पर बाकी डिलीवरी विवरण भेजा जा रहा है...');
  try {
    const res = await sendPendingDeliveryCloudApi({ partyId, phone, pendingDelivery });
    toast.dismiss(toastId);
    toast.success(`WhatsApp पर बाकी डिलीवरी विवरण सफलतापूर्वक भेज दिया गया! (${partyName || 'पार्टी'}) ✅`, {
      autoClose: 4000,
    });
    return { success: true, data: res };
  } catch (error) {
    toast.dismiss(toastId);
    console.warn('[WhatsApp Cloud API] Pending delivery send failed, falling back to manual WhatsApp:', error.message);
    openWhatsAppPendingDelivery({ phone, partyName, pendingDelivery });
    return { success: true, fallback: true };
  }
};

/**
 * Format Sauda confirmation message matching template (sauda_confirmation_template)
 */
export const getWhatsAppSaudaMessage = ({ partyName, saudaNo, saudaType, category, quantity, rate, date, isGold = false, isBhavCut = false }) => {
  const pName = partyName || '-';
  const sNo = saudaNo || '-';
  const type = (saudaType === 'sales' || saudaType === 'sell') ? 'Sale (बिक्री)' : 'Purchase (खरीद)';

  let cat = category;
  if (!cat) {
    cat = isGold ? 'Gold Fine 99.50 (सोना)' : 'Silver Kachi (चांदी कच्ची)';
  } else if (typeof cat === 'string') {
    if (cat === 'fine') cat = 'Gold Fine 99.50 (सोना)';
    else if (cat === 'kacha') cat = 'Gold Kacha (सोना कच्चा)';
    else if (cat === 'kachi') cat = 'Silver Kachi (चांदी कच्ची)';
    else if (cat === 'chorsa-999') cat = 'Silver Chorsa 999 (चौरसा)';
    else if (cat === 'bank-9999') cat = 'Silver Bank 9999 (बैंक)';
  }

  if (isBhavCut && !cat.includes('[भाव काट]')) {
    cat += ' [भाव काट]';
  }

  const numQty = Number(quantity) || 0;
  let qtyFormatted = '';
  if (isGold) {
    qtyFormatted = numQty >= 1000 
      ? `${(numQty / 1000).toFixed(3)} Kg (${numQty.toFixed(2)} g)` 
      : `${numQty.toFixed(2)} g`;
  } else {
    qtyFormatted = numQty >= 1000 
      ? `${(numQty / 1000).toFixed(3)} Kg` 
      : `${numQty.toFixed(2)} g`;
  }

  const numRate = Number(rate) || 0;
  const rateLabel = isGold 
    ? `₹${numRate.toLocaleString('en-IN')} / 10g` 
    : `₹${numRate.toLocaleString('en-IN')}`;

  let dt = '-';
  if (date) {
    const d = new Date(date);
    if (!isNaN(d.getTime())) {
      dt = d.toLocaleDateString('en-GB');
    } else {
      dt = String(date);
    }
  } else {
    dt = new Date().toLocaleDateString('en-GB');
  }

  return `*सौदा पुष्टि / SAUDA CONFIRMATION*\nनमस्ते *${pName}*,\n\nआपका सौदा सफलतापूर्वक बुक हो गया है:\n\n📋 सौदा नंबर: *#${sNo}*\n🔹 सौदा प्रकार: *${type}*\n🔹 मेटल: *${cat}*\n⚖️ वज़न: *${qtyFormatted}*\n💰 भाव (Rate): *${rateLabel}*\n📅 तारीख: *${dt}*\n\nधन्यवाद! 🙏\n*BR BULLION*`;
};

/**
 * Open manual WhatsApp click-to-chat for Sauda
 */
export const openWhatsAppSauda = ({ phone, partyName, saudaNo, saudaType, category, quantity, rate, date, isGold = false, isBhavCut = false }) => {
  const message = getWhatsAppSaudaMessage({ partyName, saudaNo, saudaType, category, quantity, rate, date, isGold, isBhavCut });
  const url = getWhatsAppUrl(phone, message);
  if (typeof window !== 'undefined') {
    window.open(url, '_blank');
  }
  toast.info(`WhatsApp Web पर सौदा पुष्टि खोल दी गई है (${partyName || 'पार्टी'}) 💬`, { autoClose: 3500 });
  return { phone, message, url };
};

/**
 * Send Sauda confirmation via Cloud API with automatic manual WhatsApp fallback
 */
export const sendSaudaWhatsAppWithFallback = async ({
  saudaId,
  metal = 'silver',
  phone,
  partyName,
  saudaNo,
  saudaType,
  category,
  quantity,
  rate,
  date,
  isGold = false,
  isBhavCut = false,
  silent = false
}) => {
  if (!phone) {
    if (!silent) toast.error('इस पार्टी का मोबाइल नंबर उपलब्ध नहीं है!');
    return { success: false, error: 'No phone number' };
  }

  let toastId = null;
  if (!silent) {
    toastId = toast.loading('WhatsApp पर सौदा पुष्टि भेजी जा रही है...');
  }

  try {
    const res = await sendSaudaWhatsAppCloudApi({
      saudaId,
      metal: metal || (isGold ? 'gold' : 'silver'),
      phone
    });
    if (toastId) toast.dismiss(toastId);
    toast.success(`WhatsApp सौदा पुष्टि सफलतापूर्वक भेजी गई! (${partyName || 'पार्टी'}) ✅`, { autoClose: 4000 });
    return { success: true, data: res };
  } catch (error) {
    if (toastId) toast.dismiss(toastId);
    const errMsg = error.response?.data?.message || error.message || 'WhatsApp Cloud API failed';
    console.warn('[WhatsApp Cloud API] Sauda confirmation failed, falling back to WhatsApp Web:', errMsg);
    openWhatsAppSauda({ phone, partyName, saudaNo, saudaType, category, quantity, rate, date, isGold, isBhavCut });
    return { success: true, fallback: true };
  }
};

