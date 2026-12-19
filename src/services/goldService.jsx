import axios from 'axios';
import { attachLoaderInterceptors } from '../utils/loader';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

const apiInstance = attachLoaderInterceptors(axios.create({
  baseURL: `${API_URL}/gold`,
}));

apiInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    config.headers['Content-Type'] = 'application/json';
    return config;
  },
  (error) => Promise.reject(error)
);

// --- Gold Sauda ---
export const addGoldSauda = async (data) => {
  const res = await apiInstance.post('/sauda', data);
  return res.data;
};

export const getGoldSaudas = async (params = {}) => {
  const res = await apiInstance.get('/sauda', { params });
  return res.data;
};

export const getGoldSaudaById = async (id) => {
  const res = await apiInstance.get(`/sauda/${id}`);
  return res.data;
};

export const updateGoldSauda = async (id, data) => {
  const res = await apiInstance.put(`/sauda/${id}`, data);
  return res.data;
};

export const deleteGoldSauda = async (id) => {
  const res = await apiInstance.delete(`/sauda/${id}`);
  return res.data;
};

export const getPartyPendingGoldSaudas = async (partyId, params = {}) => {
  const res = await apiInstance.get(`/sauda/party/${partyId}/pending`, { params });
  return res.data;
};

export const crossCutGoldSauda = async (id, data) => {
  const res = await apiInstance.post(`/sauda/${id}/crosscut`, data);
  return res.data;
};

export const closeOrAdjustGoldSauda = async (id, data) => {
  const res = await apiInstance.post(`/sauda/${id}/close-adjust`, data);
  return res.data;
};

// --- Gold Invoices (Purchase & Sales Delivery) ---
export const addGoldInvoice = async (data) => {
  const res = await apiInstance.post('/invoice', data);
  return res.data;
};

export const getGoldInvoices = async (params = {}) => {
  const res = await apiInstance.get('/invoice', { params });
  return res.data;
};

export const getGoldInvoiceById = async (id) => {
  const res = await apiInstance.get(`/invoice/${id}`);
  return res.data;
};

export const deleteGoldInvoice = async (id) => {
  const res = await apiInstance.delete(`/invoice/${id}`);
  return res.data;
};

// --- Gold Palta (Melting / Refining) ---
export const addGoldPalta = async (data) => {
  const res = await apiInstance.post('/palta', data);
  return res.data;
};

export const getGoldPaltas = async (params = {}) => {
  const res = await apiInstance.get('/palta', { params });
  return res.data;
};

export const getGoldPaltaById = async (id) => {
  const res = await apiInstance.get(`/palta/${id}`);
  return res.data;
};

export const receiveGoldPalta = async (id, data) => {
  const res = await apiInstance.post(`/palta/${id}/receive`, data);
  return res.data;
};

export const updateGoldPalta = async (id, data) => {
  const res = await apiInstance.put(`/palta/${id}`, data);
  return res.data;
};

export const deleteGoldPalta = async (id) => {
  const res = await apiInstance.delete(`/palta/${id}`);
  return res.data;
};

// --- Gold Stock ---
export const getGoldStockSummary = async (params = {}) => {
  const res = await apiInstance.get('/stock', { params });
  return res.data;
};

// --- Party Gold Ledger ---
export const getPartyGoldLedger = async (partyId, params = {}) => {
  const res = await apiInstance.get(`/party/${partyId}/ledger`, { params });
  return res.data;
};

export default {
  addGoldSauda,
  getGoldSaudas,
  getGoldSaudaById,
  updateGoldSauda,
  deleteGoldSauda,
  getPartyPendingGoldSaudas,
  closeOrAdjustGoldSauda,
  crossCutGoldSauda,
  addGoldInvoice,
  getGoldInvoices,
  getGoldInvoiceById,
  deleteGoldInvoice,
  addGoldPalta,
  getGoldPaltas,
  getGoldPaltaById,
  receiveGoldPalta,
  updateGoldPalta,
  deleteGoldPalta,
  getGoldStockSummary,
  getPartyGoldLedger
};
