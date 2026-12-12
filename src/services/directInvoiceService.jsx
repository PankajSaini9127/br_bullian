import axios from 'axios';
import { attachLoaderInterceptors } from '../utils/loader';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

const apiInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Create Direct Invoice (Purchase or Sales)
async function createDirectInvoice(invoiceData) {
  try {
    const response = await apiInstance.post('/direct-invoices', invoiceData);
    return response.data;
  } catch (error) {
    console.error('Error creating direct invoice:', error.response?.data || error.message);
    throw error;
  }
}

// Get all Direct Invoices
async function getDirectInvoices(params = {}) {
  try {
    const response = await apiInstance.get('/direct-invoices', { params });
    return response?.data?.data || { invoices: [], pagination: {} };
  } catch (error) {
    console.error('Error fetching direct invoices:', error.response?.data || error.message);
    throw error;
  }
}

// Get Direct Invoice by ID
async function getDirectInvoiceById(id, type) {
  try {
    const params = {};
    if (type) params.type = type;
    const response = await apiInstance.get(`/direct-invoices/${id}`, { params });
    return response?.data?.data?.invoice || response?.data?.data || null;
  } catch (error) {
    console.error('Error fetching direct invoice by ID:', error.response?.data || error.message);
    throw error;
  }
}

// Delete Direct Invoice
async function deleteDirectInvoice(id, type) {
  try {
    const params = {};
    if (type) params.type = type;
    const response = await apiInstance.delete(`/direct-invoices/${id}`, { params });
    return response.data;
  } catch (error) {
    console.error('Error deleting direct invoice:', error.response?.data || error.message);
    throw error;
  }
}

// Get Party Pending Kachi Saudas
async function getPartyPendingKachiSaudas(partyId, saudaType) {
  try {
    const params = {};
    if (saudaType) params.saudaType = saudaType;
    const response = await apiInstance.get(`/sauda/party/${partyId}/pending-kachi`, { params });
    return response?.data?.data || { groups: [], partyId };
  } catch (error) {
    console.error('Error fetching party pending kachi saudas:', error.response?.data || error.message);
    throw error;
  }
}

attachLoaderInterceptors(apiInstance);

export default {
  createDirectInvoice,
  getDirectInvoices,
  getDirectInvoiceById,
  deleteDirectInvoice,
  getPartyPendingKachiSaudas,
};
