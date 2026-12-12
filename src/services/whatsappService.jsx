import axios from 'axios';
import { attachLoaderInterceptors } from '../utils/loader';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

const apiInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

attachLoaderInterceptors(apiInstance);

/**
 * Send WhatsApp payment reminder via Meta Cloud API (template: payment_reminder)
 */
export const sendPaymentReminderCloudApi = async ({ partyId, phone, partyName, amount, transactionType, isPaymentEntry }) => {
  const response = await apiInstance.post('/whatsapp/send-payment-reminder', {
    partyId,
    phone,
    partyName,
    amount,
    transactionType,
    isPaymentEntry,
  });
  return response.data;
};

/**
 * Get WhatsApp Cloud API status and configuration
 */
export const getWhatsAppStatus = async () => {
  const response = await apiInstance.get('/whatsapp/status');
  return response.data;
};

/**
 * Send Party Ledger PDF via Meta Cloud API (template: party_leadger_pdf)
 */
export const sendLedgerPdfCloudApi = async ({ partyId, phone, startDate, endDate, amount, transactionType }) => {
  const response = await apiInstance.post('/whatsapp/send-ledger-pdf', {
    partyId,
    phone,
    startDate,
    endDate,
    amount,
    transactionType,
  });
  return response.data;
};

/**
 * Download Ledger PDF Blob from Server
 */
export const fetchLedgerPdfBlob = async (partyId, startDate = '', endDate = '') => {
  const response = await apiInstance.get(`/whatsapp/ledger-pdf/${partyId}`, {
    params: { startDate, endDate },
    responseType: 'blob'
  });
  return response.data;
};

/**
 * Send Chorsa/Bank Invoice via Meta WhatsApp Cloud API (Template: chorsa_invoice_template)
 */
export const sendChorsaInvoiceCloudApi = async ({ chorsaId, phone }) => {
  const response = await apiInstance.post('/whatsapp/send-chorsa-invoice', {
    chorsaId,
    phone,
  });
  return response.data;
};

/**
 * Send Payment Receipt/Voucher message via WhatsApp Cloud API (Previous format with balance)
 */
export const sendPaymentWhatsAppCloudApi = async ({ paymentId, payment, partyId, phone }) => {
  const response = await apiInstance.post('/whatsapp/send-payment', {
    paymentId,
    payment,
    partyId,
    phone,
  });
  return response.data;
};

/**
 * Send Pending Delivery statement via WhatsApp Cloud API
 */
export const sendPendingDeliveryCloudApi = async ({ partyId, phone, pendingDelivery }) => {
  const response = await apiInstance.post('/whatsapp/send-pending-delivery', {
    partyId,
    phone,
    pendingDelivery,
  });
  return response.data;
};

/**
 * Send Sauda confirmation message via Meta WhatsApp Cloud API (Template: sauda_confirmation_template)
 */
export const sendSaudaWhatsAppCloudApi = async ({ saudaId, metal = 'silver', phone }) => {
  const response = await apiInstance.post('/whatsapp/send-sauda', {
    saudaId,
    metal,
    phone,
  });
  return response.data;
};

/**
 * Send Gold Delivery invoice message via Meta WhatsApp Cloud API (Template: chorsa_invoice_template)
 */
export const sendGoldInvoiceCloudApi = async ({ invoiceId, phone }) => {
  const response = await apiInstance.post('/whatsapp/send-gold-invoice', {
    invoiceId,
    phone,
  });
  return response.data;
};

export default {
  sendPaymentReminderCloudApi,
  sendLedgerPdfCloudApi,
  fetchLedgerPdfBlob,
  getWhatsAppStatus,
  sendChorsaInvoiceCloudApi,
  sendGoldInvoiceCloudApi,
  sendPaymentWhatsAppCloudApi,
  sendPendingDeliveryCloudApi,
  sendSaudaWhatsAppCloudApi,
};
