import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Autocomplete,
  Tabs,
  Tab,
  Chip,
  Stack,
  InputAdornment,
  MenuItem,
  Pagination,
  Tooltip,
  LinearProgress,
  Divider,
  Collapse,
  Alert,
  Card,
  CardContent,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';

import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ShoppingCart as ShoppingCartIcon,
  Sell as SellIcon,
  Close as CloseIcon,
  Check as CheckIcon,
  Print as PrintIcon,
  Bluetooth as BluetoothIcon,
  Download as DownloadIcon,
  HourglassEmpty as PendingIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Inventory2 as Inventory2Icon,
  AccountBalance as AccountBalanceIcon,
  WhatsApp as WhatsAppIcon,
} from '@mui/icons-material';
import jsPDF from 'jspdf';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import partyService from '../services/partyService';
import pakkiService from '../services/pakkiService';
import saudaService from '../services/saudaService';
import { formatChorsaBankInvoiceWhatsAppMessage, getWhatsAppUrl, sendChorsaInvoiceWhatsApp } from '../utils/whatsappHelper';
import { printPakkiInvoiceEscPos } from '../utils/bluetoothPrinter';
import { gradients } from '../theme';
import PakkiFormModal from '../components/Chorsa999/PakkiFormModal';
import PakkiDeleteModal from '../components/Chorsa999/PakkiDeleteModal';
import PakkiBhavcutModal from '../components/Chorsa999/PakkiBhavcutModal';
import SaveConfirmDialog from '../components/SaveConfirmDialog';

const Chorsa999 = () => {
  const theme = useTheme();
  const pageTitle = location.pathname.includes('/bank') ? 'Bank 9999' : 'Chorsa 999';
  const [chorsaList, setChorsaList] = useState([]);
  const [parties, setParties] = useState([]);
  const [partySearchQuery, setPartySearchQuery] = useState('');
  const [partySearchResults, setPartySearchResults] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingChorsa, setEditingChorsa] = useState(null);
  const [confirmSavePayload, setConfirmSavePayload] = useState(null);
  const [savingChorsa, setSavingChorsa] = useState(false);
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const [chorsaToDelete, setChorsaToDelete] = useState(null);
  const [tabValue, setTabValue] = useState('buy');
  const [stockData, setStockData] = useState({
    chorsaStock: 0, chorsaBuyWeight: 0, chorsaSellWeight: 0, chorsaBadlaWeight: 0, chorsaInitialStock: 0,
    bankStock: 0, bankBuyWeight: 0, bankSellWeight: 0, bankInitialStock: 0,
    latestVerificationDate: null
  });
  const getTodayDate = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const [loadingStock, setLoadingStock] = useState(false);
  const [searchPartyId, setSearchPartyId] = useState('');
  const [filterStartDate, setFilterStartDate] = useState(() => getTodayDate());
  const [filterEndDate, setFilterEndDate] = useState(() => getTodayDate());
  const [page, setPage] = useState(1);
  const limit = 10;
  const [totalPages, setTotalPages] = useState(1);
  const [pendingPakkiGroups, setPendingPakkiGroups] = useState([]);
  const [loadingPending, setLoadingPending] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [formPendingPakkiGroups, setFormPendingPakkiGroups] = useState([]);
  const [loadingFormPending, setLoadingFormPending] = useState(false);
  const [expandedFormGroups, setExpandedFormGroups] = useState({});
  const [bhavcutModalOpen, setBhavcutModalOpen] = useState(false);
  const [bhavcutWeight, setBhavcutWeight] = useState('');
  const [bhavcutRate, setBhavcutRate] = useState('');
  const [bhavcutDate, setBhavcutDate] = useState('');
  const [formData, setFormData] = useState({
    partyName: '',
    partyId: '',
    date: new Date().toISOString().split('T')[0],
    weight: '',
    pcs: '',
    type: 'buy',
    chorsaType: 'chorsa-999',
    isFullCloseSauda: false,
    closeSaudaId: '',
  });

  const numberToWords = (num) => {
    const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    if (num === 0) return 'Zero';

    const convertGroup = (n) => {
      if (n === 0) return '';
      if (n < 10) return units[n];
      if (n < 20) return teens[n - 10];
      if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + units[n % 10] : '');
      return units[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' ' + convertGroup(n % 100) : '');
    };

    const crore = Math.floor(num / 10000000);
    const lakh = Math.floor((num % 10000000) / 100000);
    const thousand = Math.floor((num % 100000) / 1000);
    const remainder = num % 1000;

    let result = '';
    if (crore > 0) result += convertGroup(crore) + ' Crore ';
    if (lakh > 0) result += convertGroup(lakh) + ' Lakh ';
    if (thousand > 0) result += convertGroup(thousand) + ' Thousand ';
    if (remainder > 0) result += convertGroup(remainder);

    return result.trim();
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  useEffect(() => {
    const fetchParties = async () => {
      try {
        const response = await partyService.getParties();
        if (response && response.parties) {
          setParties(response.parties);
        }
      } catch (error) {
        console.error('Error fetching parties:', error);
      }
    };

    fetchParties();
  }, []);

  useEffect(() => {
    const debounceTimer = setTimeout(async () => {
      if (partySearchQuery) {
        try {
          const response = await partyService.searchParties(partySearchQuery);
          setPartySearchResults(response?.data?.parties || []);
        } catch (error) {
          console.error('Error searching parties:', error);
        }
      } else {
        setPartySearchResults(parties);
      }
    }, 1000);

    return () => clearTimeout(debounceTimer);
  }, [partySearchQuery, parties]);

  useEffect(() => {
    fetchPakkiList();
  }, [tabValue, searchPartyId, filterStartDate, filterEndDate, page]);

  const fetchStock = async () => {
    setLoadingStock(true);
    try {
      const data = await pakkiService.getPakkiStock();
      setStockData(data);
    } catch (error) {
      console.error('Error fetching pakki stock:', error);
    } finally {
      setLoadingStock(false);
    }
  };

  useEffect(() => {
    fetchStock();
  }, [location.pathname]);

  // Fetch pending pakki saudas for selected party
  useEffect(() => {
    if (!searchPartyId) {
      setPendingPakkiGroups([]);
      return;
    }
    const fetchPending = async () => {
      setLoadingPending(true);
      try {
        const category = location.pathname.includes('/bank') ? 'bank-9999' : (location.pathname.includes('/chorsa') ? 'chorsa-999' : null);
        const data = await saudaService.getPartyPendingPakkiSaudas(searchPartyId, null, category);
        setPendingPakkiGroups(data?.groups || []);
      } catch (e) {
        console.error('Error fetching pending pakki saudas:', e);
      } finally {
        setLoadingPending(false);
      }
    };
    fetchPending();
  }, [searchPartyId, location.pathname]);

  useEffect(() => {
    if (!formData.partyId) {
      setFormPendingPakkiGroups([]);
      return;
    }
    const fetchFormPending = async () => {
      setLoadingFormPending(true);
      try {
        const category = location.pathname.includes('/bank') ? 'bank-9999' : (location.pathname.includes('/chorsa') ? 'chorsa-999' : null);
        const data = await saudaService.getPartyPendingPakkiSaudas(formData.partyId, null, category);
        setFormPendingPakkiGroups(data?.groups || []);
      } catch (e) {
        console.error('Error fetching form pending pakki saudas:', e);
      } finally {
        setLoadingFormPending(false);
      }
    };
    fetchFormPending();
  }, [formData.partyId, location.pathname]);

  const fetchPakkiList = async () => {
    try {
      const filters = {
        type: tabValue,
        page,
        limit
      };
      if (searchPartyId) filters.partyId = searchPartyId;
      if (filterStartDate) filters.startDate = filterStartDate;
      if (filterEndDate) filters.endDate = filterEndDate;

      // Determine which endpoint to call based on the URL path
      if (location.pathname.includes('/chorsa')) {
        // Chorsa 999 specific listing
        const data = await pakkiService.getChorsaPakkiList(filters);
        setChorsaList(data?.records || data || []);
        setTotalPages(data?.pagination?.totalPages || 1);
      } else if (location.pathname.includes('/bank')) {
        // Bank 9999 specific listing
        const data = await pakkiService.getBankPakkiList(filters);
        setChorsaList(data?.records || data || []);
        setTotalPages(data?.pagination?.totalPages || 1);
      } else {
        // Generic listing with filters
        const response = await pakkiService.getPakkiList(filters);
        const responseData = response?.data || response;
        setChorsaList(responseData?.records || responseData);
        setTotalPages(responseData?.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching pakki list:', error);
      toast.error('Failed to fetch pakki list');
    }
  };
// Duplicate fetch block removed – handled by fetchPakkiList function above

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    // Calculate quantity (weight * pcs) and total amount when weight, pcs or rate changes
    if (name === 'weight' || name === 'pcs') {
      setFormData((prev) => ({ ...prev, [name]: value }));
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleOpenModal = () => {
    setModalOpen(true);
    setEditingChorsa(null);
    const defaultChorsaType = location.pathname.includes('/bank') ? 'bank-9999' : 'chorsa-999';
    setFormData({
      partyName: '',
      partyId: '',
      date: new Date().toISOString().split('T')[0],
      weight: '',
      pcs: '',
      type: tabValue,
      chorsaType: defaultChorsaType,
      settlementMode: 'sauda',
      isFullCloseSauda: false,
      closeSaudaId: '',
    });
  };

  const handleEditChorsa = (chorsa) => {
    setEditingChorsa(chorsa);
    setFormData({
      partyName: chorsa.partyId?.partyName || chorsa.partyName,
      partyId: chorsa.partyId?._id || chorsa.partyId || '',
      date: chorsa.date ? chorsa.date.split('T')[0] : '',
      weight: chorsa.weight || '',
      pcs: chorsa.pcs || '',
      type: chorsa.type || tabValue,
      chorsaType: chorsa.chorsaType || (location.pathname.includes('/bank') ? 'bank-9999' : 'chorsa-999'),
      settlementMode: chorsa.skipSaudaCut ? 'direct_fine' : 'sauda',
      isFullCloseSauda: false,
      closeSaudaId: '',
    });
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingChorsa(null);
    setFormPendingPakkiGroups([]);
    setExpandedFormGroups({});
    const defaultChorsaType = location.pathname.includes('/bank') ? 'bank-9999' : 'chorsa-999';
    setFormData({
      partyName: '',
      partyId: '',
      date: new Date().toISOString().split('T')[0],
      weight: '',
      pcs: '',
      type: 'buy',
      chorsaType: defaultChorsaType,
      settlementMode: 'sauda',
      isFullCloseSauda: false,
      closeSaudaId: '',
    });
  };  const handleBhavcutSubmit = async () => {
    if (!bhavcutDate) {
      toast.error('Please select a valid date');
      return;
    }
    if (!bhavcutRate || isNaN(bhavcutRate) || Number(bhavcutRate) <= 0) {
      toast.error('Please enter a valid rate');
      return;
    }

    const chorsaData = {
      partyName: formData.partyName,
      partyId: formData.partyId,
      date: formData.date,
      weight: formData.weight,
      pcs: formData.pcs,
      type: formData.type,
      chorsaType: formData.chorsaType,
      bhavcut: {
        weight: Number(bhavcutWeight),
        rate: Number(bhavcutRate),
        date: bhavcutDate,
      }
    };

    try {
      if (editingChorsa) {
        await pakkiService.updatePakki(editingChorsa._id || editingChorsa.id, chorsaData);
        toast.success('Pakki updated successfully');
      } else {
        await pakkiService.createPakki(chorsaData);
        toast.success('Pakki added successfully');
      }
      setBhavcutModalOpen(false);
      handleCloseModal();
      fetchPakkiList();
      fetchStock();
    } catch (error) {
      console.error('Error saving pakki with bhavcut:', error);
      toast.error(error.response?.data?.message || 'Failed to save pakki');
    }
  };

  const handleSaveWithoutBhavcut = async () => {
    const chorsaData = {
      partyName: formData.partyName,
      partyId: formData.partyId,
      date: formData.date,
      weight: formData.weight,
      pcs: formData.pcs,
      type: formData.type,
      chorsaType: formData.chorsaType,
    };

    try {
      if (editingChorsa) {
        await pakkiService.updatePakki(editingChorsa._id || editingChorsa.id, chorsaData);
        toast.success(`${pageTitle} updated successfully (Metal ${formData.type === 'buy' ? 'Jama' : 'Leni'})`);
      } else {
        await pakkiService.createPakki(chorsaData);
        toast.success(`${pageTitle} added successfully (Metal ${formData.type === 'buy' ? 'Jama' : 'Leni'})`);
      }
      setBhavcutModalOpen(false);
      handleCloseModal();
      fetchPakkiList();
      fetchStock();
    } catch (error) {
      console.error('Error saving pakki without bhavcut:', error);
      toast.error(error.response?.data?.message || 'Failed to save pakki');
    }
  };

  const handleSaveFullCloseSauda = async () => {
    const activeCategory = location.pathname.includes('/bank') ? 'bank-9999' : 'chorsa-999';
    const activeSaudaType = formData.type === 'buy' ? 'purchase' : 'sales';
    const matchingGroup = formPendingPakkiGroups.find(g => g.saudaType === activeSaudaType && g.saudaCategory === activeCategory);
    const targetCloseSaudaId = formData.closeSaudaId || matchingGroup?.saudas?.[0]?._id || null;

    const chorsaData = {
      partyName: formData.partyName,
      partyId: formData.partyId,
      date: formData.date,
      weight: formData.weight,
      pcs: formData.pcs,
      type: formData.type,
      chorsaType: formData.chorsaType,
      isFullCloseSauda: true,
      closeSaudaId: targetCloseSaudaId,
    };

    try {
      if (editingChorsa) {
        await pakkiService.updatePakki(editingChorsa._id || editingChorsa.id, chorsaData);
        toast.success(`${pageTitle} updated and Sauda marked full delivered!`);
      } else {
        await pakkiService.createPakki(chorsaData);
        toast.success(`${pageTitle} added and Sauda marked full delivered!`);
      }
      setBhavcutModalOpen(false);
      handleCloseModal();
      fetchPakkiList();
      fetchStock();
    } catch (error) {
      console.error('Error saving pakki with full sauda close:', error);
      toast.error(error.response?.data?.message || 'Failed to save pakki');
    }
  };

  const handleSaveChorsa = async () => {
    if (!formData.partyId || !formData.date) {
      toast.error('Please fill all required fields');
      return;
    }

    if (formData.type === 'sell') {
      const currentStock = location.pathname.includes('/bank') ? stockData.bankStock : stockData.chorsaStock;
      let availableStock = currentStock;
      if (editingChorsa) {
        availableStock = currentStock + (editingChorsa.type === 'sell' ? Number(editingChorsa.weight) : 0) - (editingChorsa.type === 'buy' ? Number(editingChorsa.weight) : 0);
      }
      if (Number(formData.weight) > availableStock) {
        toast.error(`Insufficient stock! Available stock is ${availableStock}g`);
        return;
      }
    }

    if (formData.settlementMode === 'direct_fine') {
      const chorsaData = {
        partyName: formData.partyName,
        partyId: formData.partyId,
        date: formData.date,
        weight: formData.weight,
        pcs: formData.pcs,
        type: formData.type,
        chorsaType: formData.chorsaType,
        skipSaudaCut: true,
      };
      setConfirmSavePayload({ mode: 'direct_fine', data: chorsaData });
      return;
    }

    const activeCategory = location.pathname.includes('/bank') ? 'bank-9999' : 'chorsa-999';
    const activeSaudaType = formData.type === 'buy' ? 'purchase' : 'sales';
    const matchingGroup = formPendingPakkiGroups.find(g => g.saudaType === activeSaudaType && g.saudaCategory === activeCategory);
    let remainingSaudaQty = matchingGroup ? Number(matchingGroup.totalRemaining) || 0 : 0;

    if (editingChorsa && editingChorsa.partyId === formData.partyId) {
      const oldWeight = Number(editingChorsa.weight) || 0;
      if (editingChorsa.type === formData.type && editingChorsa.chorsaType === formData.chorsaType) {
        remainingSaudaQty += oldWeight;
      }
    }

    const inputWeight = Number(formData.weight) || 0;
    if (!formData.isFullCloseSauda && inputWeight > remainingSaudaQty) {
      const excess = inputWeight - remainingSaudaQty;
      setBhavcutWeight(excess);
      setBhavcutRate('');
      setBhavcutDate(formData.date || new Date().toISOString().split('T')[0]);
      setBhavcutModalOpen(true);
      return;
    }

    const targetCloseSaudaId = formData.isFullCloseSauda ? (formData.closeSaudaId || matchingGroup?.saudas?.[0]?._id || null) : null;

    const chorsaData = {
      partyName: formData.partyName,
      partyId: formData.partyId,
      date: formData.date,
      weight: formData.weight,
      pcs: formData.pcs,
      type: formData.type,
      chorsaType: formData.chorsaType,
      isFullCloseSauda: Boolean(formData.isFullCloseSauda),
      closeSaudaId: targetCloseSaudaId,
    };

    setConfirmSavePayload({ mode: 'sauda_cut', data: chorsaData });
  };

  const executeSaveChorsa = async () => {
    if (!confirmSavePayload) return;
    const { mode, data: chorsaData } = confirmSavePayload;
    setSavingChorsa(true);
    try {
      if (mode === 'direct_fine') {
        if (editingChorsa) {
          await pakkiService.updatePakki(editingChorsa._id || editingChorsa.id, chorsaData);
          toast.success(`${pageTitle} updated as Metal ${formData.type === 'buy' ? 'Jama' : 'Leni'} (Sauda untouched)`);
        } else {
          await pakkiService.createPakki(chorsaData);
          toast.success(`${pageTitle} added as Metal ${formData.type === 'buy' ? 'Jama' : 'Leni'} (Sauda untouched)`);
        }
      } else {
        if (editingChorsa) {
          await pakkiService.updatePakki(editingChorsa._id || editingChorsa.id, chorsaData);
          toast.success('Pakki updated successfully');
        } else {
          await pakkiService.createPakki(chorsaData);
          toast.success('Pakki added successfully');
        }
      }
      setConfirmSavePayload(null);
      handleCloseModal();
      fetchPakkiList();
      fetchStock();
    } catch (error) {
      console.error('Error saving pakki:', error);
      toast.error(error?.response?.data?.message || 'Failed to save pakki');
      setConfirmSavePayload(null);
    } finally {
      setSavingChorsa(false);
    }
  };

  const handleDeleteChorsa = (chorsa) => {
    setChorsaToDelete(chorsa);
    setDeleteConfirmationOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!chorsaToDelete) return;

    try {
      await pakkiService.deletePakki(chorsaToDelete._id || chorsaToDelete.id);
      toast.success('Pakki deleted successfully');
      setDeleteConfirmationOpen(false);
      setChorsaToDelete(null);
      fetchPakkiList();
      fetchStock();
    } catch (error) {
      console.error('Error deleting pakki:', error);
      toast.error('Failed to delete pakki');
    }
  };

  const handleCancelDelete = () => {
    setDeleteConfirmationOpen(false);
    setChorsaToDelete(null);
  };

  const handleDownloadPdf = (chorsa) => {
    const cuts = chorsa.saudaCuts || [];
    const cutsCount = cuts.length;
    const baseHeight = 85;
    const extraHeight = cutsCount > 0 ? (cutsCount * 6 + 25) : 0;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, Math.max(80, baseHeight + extraHeight)],
    });

    const typeStr = (chorsa.type || tabValue || '').toLowerCase();
    const isBuy = typeStr === 'buy' || typeStr === 'purchase' || (chorsa.invoiceNo && chorsa.invoiceNo.startsWith('PKP'));
    const title = isBuy ? 'Incoming Invoice' : 'Outgoing Sales Invoice';
    const partyName = chorsa.partyId?.partyName || chorsa.partyName || '-';
    const invDate = chorsa.date ? new Date(chorsa.date).toLocaleDateString('en-GB') : 'N/A';
    const invNo = chorsa.invoiceNo || ((isBuy ? 'PKP-' : 'PKS-') + String(chorsa._id || chorsa.id || '').slice(-4));
    const categoryName = chorsa.chorsaType === 'bank-9999' ? 'Bank 9999' : 'Chorsa 999';
    const pcs = chorsa.pcs || 1;
    const weight = (Number(chorsa.weight) || 0).toFixed(2);

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('BR JEWELLERS', 40, 10, { align: 'center' });

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(title, 40, 16, { align: 'center' });

    doc.line(5, 18, 75, 18);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(`Party: ${partyName}`, 5, 24);
    doc.text(`Date: ${invDate}`, 5, 30);
    doc.text(`Invoice No: ${invNo}`, 5, 36);

    doc.line(5, 38, 75, 38);

    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text('Sr', 5, 44);
    doc.text('Item', 15, 44);
    doc.text('Pcs', 45, 44);
    doc.text('Wt(g)', 60, 44);

    doc.line(5, 46, 75, 46);

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    let yPosition = 52;
    doc.text('1', 5, yPosition);
    doc.text(categoryName, 15, yPosition);
    doc.text(String(pcs), 45, yPosition);
    doc.text(weight, 60, yPosition);

    yPosition += 6;
    doc.line(5, yPosition, 75, yPosition);

    if (cuts.length > 0) {
      yPosition += 5;
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.text('SAUDA CUTS DETAILS', 5, yPosition);
      yPosition += 3;
      doc.line(5, yPosition, 75, yPosition);
      yPosition += 4;

      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'bold');
      doc.text('#', 5, yPosition);
      doc.text('Sauda No', 10, yPosition);
      doc.text('Rate', 38, yPosition, { align: 'right' });
      doc.text('Cut(g)', 54, yPosition, { align: 'right' });
      doc.text('Amt(Rs)', 75, yPosition, { align: 'right' });

      yPosition += 2;
      doc.line(5, yPosition, 75, yPosition);
      yPosition += 4;

      doc.setFont('helvetica', 'normal');
      cuts.forEach((cut, idx) => {
        const cutQty = Number(cut.cutWeight || cut.cutFine) || 0;
        const rate = Number(cut.rate) || 0;
        const amt = Math.trunc(cutQty * rate / 1000);
        doc.text(String(idx + 1), 5, yPosition);
        doc.text(String(cut.saudaNo || (cut.isBhavCut ? 'Bhav Cut' : '-')), 10, yPosition);
        doc.text(rate ? rate.toLocaleString('en-IN') : '-', 38, yPosition, { align: 'right' });
        doc.text(cutQty.toFixed(2), 54, yPosition, { align: 'right' });
        doc.text(amt ? amt.toLocaleString('en-IN') : '-', 75, yPosition, { align: 'right' });
        yPosition += 5;
      });

      doc.line(5, yPosition, 75, yPosition);
    }

    yPosition += 5;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total Pcs: ${pcs}`, 5, yPosition);
    doc.text(`Gross Wt: ${weight}g`, 5, yPosition + 5);
    let nextY = yPosition + 10;

    if (cuts.length > 0) {
      const totalCutWt = cuts.reduce((s, c) => s + (Number(c.cutWeight || c.cutFine) || 0), 0).toFixed(2);
      const totalAmt = Math.trunc(cuts.reduce((s, c) => s + ((Number(c.cutWeight || c.cutFine) || 0) * (Number(c.rate) || 0) / 1000), 0));
      doc.text(`Total Cut Wt: ${totalCutWt}g`, 5, nextY);
      nextY += 5;
      doc.text(`Total Amount: Rs. ${totalAmt.toLocaleString('en-IN')}`, 5, nextY);
      nextY += 5;
    }

    doc.line(5, nextY, 75, nextY);
    doc.setFontSize(6);
    doc.setFont('helvetica', 'normal');
    doc.text('Thank you for your business!', 40, nextY + 6, { align: 'center' });

    doc.save(`${partyName}-${invNo}.pdf`);
  };

  const handleBluetoothPrintChorsa = async (chorsa) => {
    const toastId = toast.loading('Connecting Xprinter Bluetooth...');
    try {
      await printPakkiInvoiceEscPos(chorsa, tabValue);
      toast.dismiss(toastId);
      toast.success('Invoice printed via Xprinter Bluetooth!');
    } catch (error) {
      toast.dismiss(toastId);
      if (error?.name !== 'NotFoundError') {
        toast.error('Bluetooth print failed: ' + (error.message || 'Printer not connected'));
      }
    }
  };

  const handlePrintChorsa = (chorsa) => {
    const typeStr = (chorsa.type || tabValue || '').toLowerCase();
    const isBuy = typeStr === 'buy' || typeStr === 'purchase' || (chorsa.invoiceNo && chorsa.invoiceNo.startsWith('PKP'));
    const title = isBuy ? 'Incoming Invoice' : 'Outgoing Sales Invoice';
    const partyName = chorsa.partyId?.partyName || chorsa.partyName || '-';
    const invDate = chorsa.date ? new Date(chorsa.date).toLocaleDateString('en-GB') : '-';
    const invNo = chorsa.invoiceNo || ((isBuy ? 'PKP-' : 'PKS-') + String(chorsa._id || chorsa.id || '').slice(-4));
    const categoryName = chorsa.chorsaType === 'bank-9999' ? 'Bank 9999' : 'Chorsa 999';
    const pcs = chorsa.pcs || 1;
    const weight = (Number(chorsa.weight) || 0).toFixed(2);
    const cuts = chorsa.saudaCuts || [];

    let htmlContent = `
      <html>
      <head>
        <title>${title} - ${invNo}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: Arial, sans-serif; 
            font-size: 14px; 
            padding: 8px;
            width: 80mm;
            text-align: center;
          }
          h1 { 
            text-align: center; 
            margin-bottom: 3px; 
            font-size: 16px; 
            font-weight: bold;
          }
          .title {
            text-align: center;
            font-size: 12px;
            margin-bottom: 8px;
            color: #333;
          }
          .header { 
            text-align: left;
            margin-bottom: 8px; 
          }
          p { margin: 2px 0; font-size: 12px; font-weight: bold; }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 6px 0; 
          }
          th, td { 
            padding: 3px 2px; 
            text-align: left; 
            font-size: 11px;
            font-weight: 600;
          }
          th { 
            background-color: #f2f2f2; 
            font-weight: bold; 
          }
          .text-right { text-align: right; }
          .text-center { text-align: center; }
          .total-section { 
            text-align: left;
            margin-top: 6px; 
          }
          .footer { 
            margin-top: 10px; 
            font-size: 10px; 
            text-align: center; 
          }
          hr {
            border: none;
            border-top: 1px solid #333;
            margin: 5px 0;
          }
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
        <h1>BR JEWELLERS</h1>
        <div class="title">${title}</div>
        <div class="header">
          <p>Party: ${partyName}</p>
          <p>Date: ${invDate}</p>
          <p>Invoice No: ${invNo}</p>
        </div>
        <hr>
        <table>
          <thead>
            <tr>
              <th style="width: 15%;">Sr</th>
              <th style="width: 45%;">Item</th>
              <th class="text-center" style="width: 15%;">Pcs</th>
              <th class="text-right" style="width: 25%;">Wt(g)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td>
              <td>${categoryName}</td>
              <td class="text-center">${pcs}</td>
              <td class="text-right">${weight}</td>
            </tr>
          </tbody>
        </table>
        <hr>

        ${cuts.length > 0 ? `
          <div style="font-weight: bold; font-size: 11px; margin: 4px 0 2px 0; text-align: left;">SAUDA CUTS DETAILS</div>
          <table>
            <thead>
              <tr>
                <th style="width: 8%;">#</th>
                <th style="width: 32%;">Sauda No</th>
                <th class="text-right" style="width: 20%;">Rate</th>
                <th class="text-right" style="width: 20%;">Cut(g)</th>
                <th class="text-right" style="width: 20%;">Amt(₹)</th>
              </tr>
            </thead>
            <tbody>
              ${cuts.map((cut, idx) => {
                const cutQty = Number(cut.cutWeight || cut.cutFine) || 0;
                const rate = Number(cut.rate) || 0;
                const amt = Math.trunc(cutQty * rate / 1000);
                return `
                <tr>
                  <td>${idx + 1}</td>
                  <td>${cut.saudaNo || (cut.isBhavCut ? 'Bhav Cut' : '-')}</td>
                  <td class="text-right">${rate ? rate.toLocaleString('en-IN') : '-'}</td>
                  <td class="text-right">${cutQty.toFixed(2)}</td>
                  <td class="text-right">${amt ? amt.toLocaleString('en-IN') : '-'}</td>
                </tr>
              `;}).join('')}
            </tbody>
          </table>
          <hr>
        ` : ''}

        <div class="total-section">
          <p>Total Pcs: ${pcs}</p>
          <p>Gross Wt: ${weight}g</p>
          ${cuts.length > 0 ? `
            <p>Total Cut Wt: ${(cuts.reduce((s, c) => s + (Number(c.cutWeight || c.cutFine) || 0), 0)).toFixed(2)}g</p>
            <p>Total Amount: ₹${Math.trunc(cuts.reduce((s, c) => s + ((Number(c.cutWeight || c.cutFine) || 0) * (Number(c.rate) || 0) / 1000), 0)).toLocaleString('en-IN')}</p>
          ` : ''}
        </div>
        <hr>
        <div class="footer">Thank you for your business!</div>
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
    printDoc.write(htmlContent);
    printDoc.close();
    
    printFrame.contentWindow.focus();
    printFrame.contentWindow.print();
    
    setTimeout(() => {
      document.body.removeChild(printFrame);
    }, 1000);
  };

  const handleSendWhatsAppChorsa = async (chorsa) => {
    const partyObj = chorsa.partyId && typeof chorsa.partyId === 'object' ? chorsa.partyId : {};
    const partyName = partyObj.partyName || chorsa.partyName || '-';
    const phone = partyObj.contactNo || chorsa.contactNo || '';
    const invDate = chorsa.date ? new Date(chorsa.date).toLocaleDateString('en-GB') : '-';
    const typeStr = (chorsa.type || tabValue || '').toLowerCase();
    const isBuy = typeStr === 'buy' || typeStr === 'purchase' || (chorsa.invoiceNo && chorsa.invoiceNo.startsWith('PKP'));
    const invNo = chorsa.invoiceNo || ((isBuy ? 'PKP-' : 'PKS-') + String(chorsa._id || chorsa.id || '').slice(-4));
    const categoryName = chorsa.chorsaType === 'bank-9999' ? 'Bank 9999' : 'Chorsa 999';
    const typeText = isBuy ? 'Purchase' : 'Sale';
    const weight = chorsa.weight || 0;
    const cuts = chorsa.saudaCuts || [];

    await sendChorsaInvoiceWhatsApp({
      chorsaId: chorsa._id || chorsa.id,
      phone,
      partyName,
      invoiceNo: invNo,
      date: invDate,
      categoryName,
      typeText,
      weight,
      cuts
    });
  };

  const getFilteredList = () => {
    return chorsaList.filter((s) => {
      const recordDate = s.date ? String(s.date).split('T')[0] : '';
      const matchesType = s.type === tabValue;
      const matchesParty = !searchPartyId || (s.partyId?._id === searchPartyId || s.partyId === searchPartyId);
      const matchesStartDate = !filterStartDate || recordDate >= filterStartDate;
      const matchesEndDate = !filterEndDate || recordDate <= filterEndDate;
      return matchesType && matchesParty && matchesStartDate && matchesEndDate;
    });
  };

  const handleResetFilters = () => {
    setSearchPartyId('');
    setFilterStartDate('');
    setFilterEndDate('');
    setPage(1);
  };

  const handlePrintAllChorsa = () => {
    const filteredList = getFilteredList();
    if (filteredList.length === 0) {
      toast.error(`No ${pageTitle} to print`);
      return;
    }

    const selectedParty = parties.find((p) => p._id === searchPartyId);

    let htmlContent = `
      <html>
      <head>
        <title>${pageTitle.toUpperCase()} LIST</title>
        <style>
          body { font-family: Arial, sans-serif; font-size: 12px; padding: 20px; }
          h1 { text-align: center; margin-bottom: 15px; font-size: 18px; }
          .header { margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; font-weight: bold; }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <h1>${tabValue === 'buy' ? 'BUY' : 'SELL'} ${pageTitle.toUpperCase()} LIST</h1>
        <div class="header">
          ${selectedParty ? `<p><strong>Party:</strong> ${selectedParty.partyName}</p>` : ''}
          ${filterStartDate || filterEndDate ? `<p><strong>Period:</strong> ${filterStartDate || '...'} to ${filterEndDate || '...'}</p>` : ''}
          <p><strong>Total Records:</strong> ${filteredList.length}</p>
        </div>

        <table>
          <thead>
            <tr>
              <th>Sr</th>
              <th>Invoice No</th>
              <th>Party Name</th>
              <th>Type</th>
              <th>Date</th>
              <th>Weight (g)</th>
              <th>Pcs</th>
            </tr>
          </thead>
          <tbody>
    `;

    filteredList.forEach((chorsa, index) => {
      htmlContent += `
        <tr>
          <td>${index + 1}</td>
          <td>${chorsa.invoiceNo || '-'}</td>
          <td>${chorsa.partyId?.partyName || chorsa.partyName || '-'}</td>
          <td>${chorsa.chorsaType === 'bank-9999' ? 'Bank 9999' : 'Chorsa 999'}</td>
          <td>${formatDate(chorsa.date)}</td>
          <td>${chorsa.weight || '-'}</td>
          <td>${chorsa.pcs || '-'}</td>
        </tr>
      `;
    });

    htmlContent += `
          </tbody>
        </table>

        <p style="margin-top: 30px; color: #666; text-align: center;">Printed: ${new Date().toLocaleString('en-GB')}</p>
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
    printDoc.write(htmlContent);
    printDoc.close();
    
    printFrame.contentWindow.focus();
    printFrame.contentWindow.print();
    
    setTimeout(() => {
      document.body.removeChild(printFrame);
    }, 1000);
  };

  return (
    <Container maxWidth="xl" sx={{ px: { xs: 1, sm: 2, md: 3 }, py: { xs: 1, sm: 2 } }}>
      <Box sx={{ mb: { xs: 2, sm: 3, md: 4 }, display: 'flex', flexDirection: 'column', gap: { xs: 1.5, sm: 2 } }}>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            fontSize: { xs: '1.25rem', sm: '1.75rem', md: '2.125rem' },
            background: gradients.primary,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {pageTitle}
        </Typography>
        {/* Current Stock Dashboard Cards */}
        {(() => {
          const isBank = location.pathname.includes('/bank');
          const netStock = isBank ? stockData.bankStock : stockData.chorsaStock;
          const buyW = isBank ? stockData.bankBuyWeight : stockData.chorsaBuyWeight;
          const sellW = isBank ? stockData.bankSellWeight : (stockData.chorsaSellWeight + (stockData.chorsaBadlaWeight || 0));
          const openW = isBank ? stockData.bankInitialStock : stockData.chorsaInitialStock;

          const StatCard = ({ title, value, subtitle, icon, color }) => (
            <Card
              sx={{
                borderRadius: { xs: 2, sm: 3 },
                background: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : '#fff',
                borderTop: theme.palette.mode === 'dark' ? '1px solid rgba(255,255,255,0.05)' : 'none',
                borderRight: theme.palette.mode === 'dark' ? '1px solid rgba(255,255,255,0.05)' : 'none',
                borderBottom: theme.palette.mode === 'dark' ? '1px solid rgba(255,255,255,0.05)' : 'none',
                overflow: 'hidden',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                boxShadow: theme.palette.mode === 'dark' ? '0 4px 20px rgba(0,0,0,0.5)' : '0 4px 12px rgba(0,0,0,0.05)',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: theme.palette.mode === 'dark' ? '0 6px 24px rgba(0,0,0,0.5)' : '0 6px 16px rgba(0,0,0,0.08)',
                  transition: 'all 0.3s ease',
                },
              }}
            >
              <CardContent
                sx={{
                  p: { xs: 1, sm: 2, md: 2.5 },
                  '&:last-child': { pb: { xs: 1, sm: 2, md: 2.5 } },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0.5, mb: { xs: 0.5, sm: 1.25, md: 1.5 } }}>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      color: 'text.secondary',
                      fontWeight: 600,
                      fontSize: { xs: '0.62rem', sm: '0.82rem', md: '0.9rem' },
                      lineHeight: 1.2,
                    }}
                  >
                    {title}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', opacity: 0.8, flexShrink: 0 }}>
                    {React.cloneElement(icon, { sx: { color: color, fontSize: { xs: 15, sm: 22, md: 24 } } })}
                  </Box>
                </Box>
                <Typography
                  variant="h5"
                  sx={{
                    fontWeight: 700,
                    color: 'text.primary',
                    mb: { xs: 0.25, sm: 0.5 },
                    fontSize: { xs: '0.78rem', sm: '1.2rem', md: '1.45rem' },
                    lineHeight: 1.2,
                    wordBreak: 'break-word',
                  }}
                >
                  {loadingStock ? '...' : value}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: 'text.secondary',
                    fontWeight: 500,
                    fontSize: { xs: '0.58rem', sm: '0.75rem' },
                    lineHeight: 1.2,
                  }}
                >
                  {subtitle}
                </Typography>
              </CardContent>
            </Card>
          );

          return (
            <Grid container spacing={{ xs: 1, sm: 2, md: 3 }} sx={{ width: '100%' }}>
              <Grid size={{ xs: 4, sm: 4 }}>
                <StatCard 
                  title="Total Buy"
                  value={`+${Number(buyW).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}g`}
                  subtitle="Purchased"
                  icon={<ShoppingCartIcon />}
                  color="#10b981"
                />
              </Grid>
              <Grid size={{ xs: 4, sm: 4 }}>
                <StatCard 
                  title={isBank ? "Total Sell" : "Total Sell + Badla"}
                  value={`-${Number(sellW).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}g`}
                  subtitle="Sold & Given"
                  icon={<SellIcon />}
                  color="#ef4444"
                />
              </Grid>
              <Grid size={{ xs: 4, sm: 4 }}>
                <StatCard 
                  title={`Current ${pageTitle}`}
                  value={`${Number(netStock).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}g`}
                  subtitle="Available right now"
                  icon={<Inventory2Icon />}
                  color="#f59e0b"
                />
              </Grid>
            </Grid>
          );
        })()}
      </Box>

      <Box sx={{ mb: { xs: 2, sm: 3 } }}>
        <Paper
          elevation={3}
          sx={{
            p: { xs: 1.5, sm: 2.5, md: 3 },
            borderRadius: 2,
            boxShadow: '0 8px 32px rgba(99, 102, 241, 0.15)',
            border: '1px solid', borderColor: 'divider',
          }}
        >
            <Tabs
              value={tabValue}
              onChange={(e, newValue) => {
                setTabValue(newValue);
                setPage(1);
              }}
              sx={{
                minHeight: { xs: 40, sm: 48 },
                '& .MuiTab-root': {
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: { xs: '0.85rem', sm: '1rem' },
                  minHeight: { xs: 40, sm: 48 },
                  py: { xs: 0.75, sm: 1.5 },
                  px: { xs: 1.5, sm: 2 },
                },
              }}
            >
              <Tab
                value="buy"
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 } }}>
                    <ShoppingCartIcon sx={{ color: '#6366f1', fontSize: { xs: 18, sm: 22 } }} />
                    Buy
                  </Box>
                }
              />
              <Tab
                value="sell"
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 } }}>
                    <SellIcon sx={{ color: '#ec4899', fontSize: { xs: 18, sm: 22 } }} />
                    Sell
                  </Box>
                }
              />
            </Tabs>

            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: { xs: 1.25, sm: 2 }, mb: 2, mt: { xs: 1.5, sm: 2 } }}>
              <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary', fontSize: { xs: '0.95rem', sm: '1.15rem', md: '1.25rem' } }}>
                {tabValue === 'buy' ? 'Buy' : 'Sell'} {pageTitle} List
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                <Button
                  variant="contained"
                  startIcon={<PrintIcon sx={{ fontSize: { xs: 16, sm: 20 } }} />}
                  onClick={handlePrintAllChorsa}
                  sx={{
                    flex: { xs: 1, sm: 'none' },
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    px: { xs: 1.25, sm: 2 },
                    py: { xs: 0.75, sm: 1 },
                    background: gradients.success,
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                    '&:hover': {
                      background: gradients.successHover,
                    },
                  }}
                >
                  Print All
                </Button>
                <Button
                  variant="contained"
                  startIcon={<AddIcon sx={{ fontSize: { xs: 16, sm: 20 } }} />}
                  onClick={handleOpenModal}
                  sx={{
                    flex: { xs: 1.4, sm: 'none' },
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    px: { xs: 1.25, sm: 2 },
                    py: { xs: 0.75, sm: 1 },
                    background: gradients.primary,
                    boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)',
                    '&:hover': {
                      background: gradients.primaryHover,
                    },
                  }}
                >
                  Add {tabValue === 'buy' ? 'Buy' : 'Sell'} {pageTitle}
                </Button>
              </Box>
            </Box>

            {/* Filters */}
            <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: 2 }}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Autocomplete
                  fullWidth
                  sx={{ minWidth: { md: '200px' } }}
                  options={partySearchQuery ? partySearchResults : parties}
                  getOptionLabel={(option) => option.partyName || ''}
                  isOptionEqualToValue={(option, value) => option?._id === value?._id}
                  value={parties.find((p) => p._id === searchPartyId) || null}
                  onChange={(e, newValue) => {
                    setSearchPartyId(newValue?._id || '');
                    setPartySearchQuery('');
                  }}
                  onInputChange={(event, newInputValue, reason) => {
                    if (reason === 'input') {
                      setPartySearchQuery(newInputValue);
                    }
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Search by Party"
                      size="small"
                      fullWidth
                    />
                  )}
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Start Date"
                  type="date"
                  value={filterStartDate}
                  onChange={(e) => {
                    setFilterStartDate(e.target.value);
                    setPage(1);
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="End Date"
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => {
                    setFilterEndDate(e.target.value);
                    setPage(1);
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 2 }}>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={handleResetFilters}
                  sx={{
                    borderColor: '#6366f1',
                    color: '#6366f1',
                    '&:hover': {
                      borderColor: '#4338ca',
                      background: 'rgba(99, 102, 241, 0.1)',
                    },
                  }}
                >
                  Reset
                </Button>
              </Grid>
            </Grid>

            {/* ── Pending Pakki Saudas Section ── */}
            {searchPartyId && (
              <Box sx={{ mt: 2, mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <PendingIcon sx={{ color: '#f59e0b', fontSize: 22 }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                    Pending Pakki Saudas
                  </Typography>
                  {loadingPending && (
                    <LinearProgress sx={{ width: 80, ml: 1, borderRadius: 2 }} />
                  )}
                </Box>

                {!loadingPending && pendingPakkiGroups.length === 0 && (
                  <Alert
                    severity="success"
                    sx={{ borderRadius: 2, fontWeight: 500 }}
                  >
                    🎉 Is party ke saare pakki saudas deliver ho gaye hain!
                  </Alert>
                )}

                <Grid container spacing={2}>
                  {pendingPakkiGroups.map((group) => {
                    const groupKey = `${group.saudaType}-${group.saudaCategory}`;
                    const isExpanded = expandedGroups[groupKey];
                    const deliveredPct = group.totalQuantity > 0
                      ? Math.round((group.totalDelivered / group.totalQuantity) * 100)
                      : 0;
                    const isBuy = group.saudaType === 'purchase';
                    const categoryLabel = group.saudaCategory === 'bank-9999' ? 'Bank 9999' : 'Chorsa 999';
                    const cardColor = isBuy
                      ? (group.saudaCategory === 'bank-9999' ? '#0ea5e9' : '#6366f1')
                      : (group.saudaCategory === 'bank-9999' ? '#14b8a6' : '#ec4899');

                    return (
                      <Grid size={{ xs: 12, md: 6 }} key={groupKey}>
                        <Paper
                          elevation={2}
                          sx={{
                            borderRadius: 3,
                            overflow: 'hidden',
                            border: `2px solid ${cardColor}22`,
                            boxShadow: `0 4px 16px ${cardColor}22`,
                          }}
                        >
                          {/* Card Header */}
                          <Box
                            sx={{
                              background: `linear-gradient(135deg, ${cardColor}dd, ${cardColor}99)`,
                              px: { xs: 1.5, sm: 2.5 },
                              py: { xs: 1, sm: 1.5 },
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: 1,
                            }}
                          >
                            <Box>
                              <Typography variant="subtitle2" sx={{ color: '#fff', fontWeight: 700, fontSize: { xs: '0.8rem', sm: '0.9rem' } }}>
                                {isBuy ? '🛒 Purchase' : '💰 Sales'} — {categoryLabel}
                              </Typography>
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>
                                {group.saudas.length} sauda{group.saudas.length > 1 ? 's' : ''} pending
                              </Typography>
                            </Box>
                            <Chip
                              label={`${group.totalRemaining} g remaining`}
                              size="small"
                              sx={{
                                background: 'rgba(255,255,255,0.25)',
                                color: '#fff',
                                fontWeight: 700,
                                fontSize: { xs: '0.68rem', sm: '0.75rem' },
                                backdropFilter: 'blur(4px)',
                              }}
                            />
                          </Box>

                          {/* Progress Bar */}
                          <Box sx={{ px: { xs: 1.5, sm: 2.5 }, pt: 1.5 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                Total: {group.totalQuantity} g
                              </Typography>
                              <Typography variant="caption" sx={{ color: cardColor, fontWeight: 700 }}>
                                Delivered: {group.totalDelivered} g ({deliveredPct}%)
                              </Typography>
                            </Box>
                            <LinearProgress
                              variant="determinate"
                              value={deliveredPct}
                              sx={{
                                height: 8,
                                borderRadius: 4,
                                backgroundColor: `${cardColor}22`,
                                '& .MuiLinearProgress-bar': {
                                  backgroundColor: cardColor,
                                  borderRadius: 4,
                                },
                              }}
                            />
                          </Box>

                          {/* Expand/Collapse Toggle */}
                          <Box
                            sx={{
                              px: 2.5,
                              py: 1,
                              display: 'flex',
                              justifyContent: 'flex-end',
                              cursor: 'pointer',
                            }}
                            onClick={() =>
                              setExpandedGroups((prev) => ({
                                ...prev,
                                [groupKey]: !prev[groupKey],
                              }))
                            }
                          >
                            <Typography
                              variant="caption"
                              sx={{ color: cardColor, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}
                            >
                              {isExpanded ? 'Hide details' : 'Show details'}
                              {isExpanded ? <ExpandLessIcon sx={{ fontSize: 16 }} /> : <ExpandMoreIcon sx={{ fontSize: 16 }} />}
                            </Typography>
                          </Box>

                          {/* Sauda Detail Rows */}
                          <Collapse in={isExpanded}>
                            <Divider />
                            <TableContainer sx={{ px: { xs: 1, sm: 2 }, pb: 1.5, overflowX: 'auto' }}>
                                  <Table size="small" sx={{ minWidth: { xs: 440, sm: '100%' } }}>
                                <TableHead>
                                  <TableRow>
                                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Sauda No</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Date</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Qty (g)</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Delivered</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Remaining</TableCell>
                                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Status</TableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {group.saudas.map((s) => (
                                    <TableRow key={s._id} sx={{ '&:hover': { background: `${cardColor}11` } }}>
                                      <TableCell sx={{ fontSize: '0.78rem', py: 0.75, fontWeight: 600, color: cardColor }}>#{s.saudaNo}</TableCell>
                                      <TableCell sx={{ fontSize: '0.78rem', py: 0.75 }}>{formatDate(s.saudaDate)}</TableCell>
                                      <TableCell sx={{ fontSize: '0.78rem', py: 0.75 }}>{s.quantity}</TableCell>
                                      <TableCell sx={{ fontSize: '0.78rem', py: 0.75, color: '#10b981', fontWeight: 600 }}>{s.delivered}</TableCell>
                                      <TableCell sx={{ fontSize: '0.78rem', py: 0.75, color: '#ef4444', fontWeight: 700 }}>{s.remaining}</TableCell>
                                      <TableCell sx={{ py: 0.75 }}>
                                        <Chip
                                          label={s.status}
                                          size="small"
                                          sx={{
                                            fontSize: '0.68rem',
                                            fontWeight: 700,
                                            backgroundColor: s.status === 'pending' ? '#fef3c7' : '#dbeafe',
                                            color: s.status === 'pending' ? '#92400e' : '#1e40af',
                                          }}
                                        />
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </TableContainer>
                          </Collapse>
                        </Paper>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            )}

            <Divider sx={{ my: { xs: 1.5, sm: 2 } }} />
            <TableContainer sx={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>

              <Table
                sx={{
                  minWidth: { xs: 720, sm: '100%' },
                  '& .MuiTableCell-root': {
                    px: { xs: 1, sm: 2 },
                    py: { xs: 0.75, sm: 1.5 },
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                  },
                }}
              >
                <TableHead>
                  <TableRow sx={{ background: gradients.primary }}>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>Sr No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>Invoice No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>Party Name</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>Type</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>Date</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>Weight</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>Pcs</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>Amount (₹)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, width: { xs: '130px', sm: '150px' }, whiteSpace: 'nowrap' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {chorsaList.filter(c => !c.type || c.type === tabValue).map((chorsa, index) => (
                    <TableRow
                      key={chorsa._id || chorsa.id}
                    >
                      <TableCell sx={{ fontWeight: 600 }}>{(page - 1) * limit + index + 1}</TableCell>
                      <TableCell>{chorsa.invoiceNo || '-'}</TableCell>
                      <TableCell>{chorsa.partyId?.partyName || chorsa.partyName || "-"}</TableCell>
                      <TableCell>
                        <Chip
                          label={chorsa.chorsaType === 'bank-9999' ? 'Bank 9999' : 'Chorsa 999'}
                          size="small"
                          sx={{ fontWeight: 600, fontSize: '0.72rem' }}
                        />
                      </TableCell>
                      <TableCell>{formatDate(chorsa.date)}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 600 }}>{chorsa.weight || '-'} g</span>
                          {(() => {
                            const cuts = chorsa.saudaCuts || [];
                            const cutWt = cuts.reduce((s, c) => s + (Number(c.cutWeight) || 0), 0);
                            const uncutWt = Math.max(0, (Number(chorsa.weight) || 0) - cutWt);
                            if (uncutWt > 0.001) {
                              const isBuy = (chorsa.type || tabValue) === 'buy';
                              return (
                                <Chip
                                  label={`${isBuy ? 'Jama' : 'Leni'}: ${uncutWt.toFixed(2)}g`}
                                  size="small"
                                  sx={{
                                    height: 20,
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    bgcolor: isBuy ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                                    color: isBuy ? '#047857' : '#b45309',
                                  }}
                                />
                              );
                            }
                            return null;
                          })()}
                        </Box>
                      </TableCell>
                      <TableCell>{chorsa.pcs || '-'}</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#047857' }}>
                        {(() => {
                          const cuts = chorsa.saudaCuts || [];
                          const totalAmt = cuts.reduce((s, c) => s + ((Number(c.cutWeight || c.cutFine) || 0) * (Number(c.rate) || 0) / 1000), 0);
                          return totalAmt > 0 ? `₹${Math.trunc(totalAmt).toLocaleString('en-IN')}` : '-';
                        })()}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'nowrap' }}>
                        <Tooltip title="Download PDF">
                          <IconButton
                            size="small"
                            onClick={() => handleDownloadPdf(chorsa)}
                            sx={{ color: '#10b981', p: { xs: 0.5, sm: 0.75 }, '&:hover': { background: 'rgba(16, 185, 129, 0.1)' } }}
                          >
                            <DownloadIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Print Invoice">
                          <IconButton
                            size="small"
                            onClick={() => handlePrintChorsa(chorsa)}
                            sx={{ color: '#3b82f6', p: { xs: 0.5, sm: 0.75 }, '&:hover': { background: 'rgba(59, 130, 246, 0.1)' } }}
                          >
                            <PrintIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Bluetooth Print (Xprinter)">
                          <IconButton
                            size="small"
                            onClick={() => handleBluetoothPrintChorsa(chorsa)}
                            sx={{ color: '#0284c7', p: { xs: 0.5, sm: 0.75 }, '&:hover': { background: 'rgba(2, 132, 199, 0.1)' } }}
                          >
                            <BluetoothIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="WhatsApp भेजें">
                          <IconButton
                            size="small"
                            onClick={() => handleSendWhatsAppChorsa(chorsa)}
                            sx={{ color: '#25D366', p: { xs: 0.5, sm: 0.75 }, '&:hover': { background: 'rgba(37, 211, 102, 0.12)' } }}
                          >
                            <WhatsAppIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit">
                          <IconButton
                            size="small"
                            onClick={() => handleEditChorsa(chorsa)}
                            sx={{ color: '#6366f1', p: { xs: 0.5, sm: 0.75 }, '&:hover': { background: 'rgba(99, 102, 241, 0.1)' } }}
                          >
                            <EditIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton
                            size="small"
                            onClick={() => handleDeleteChorsa(chorsa)}
                            sx={{ color: '#ef4444', p: { xs: 0.5, sm: 0.75 }, '&:hover': { background: 'rgba(239, 68, 68, 0.1)' } }}
                          >
                            <DeleteIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                          </IconButton>
                        </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                  {chorsaList.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          No {tabValue === 'buy' ? 'buy' : 'sell'} {pageTitle} records found
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {totalPages > 1 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: { xs: 2, sm: 3 } }}>
                <Pagination
                  count={totalPages}
                  page={page}
                  onChange={(event, value) => {
                    setPage(value);
                  }}
                  color="primary"
                  sx={{
                    '& .MuiPaginationItem-root': {
                      fontSize: { xs: '0.75rem', sm: '0.9rem' },
                      minWidth: { xs: 28, sm: 36 },
                      height: { xs: 28, sm: 36 },
                    },
                  }}
                />
              </Box>
            )}
        </Paper>
      </Box>

      
      <PakkiFormModal 
        modalOpen={modalOpen}
        handleCloseModal={handleCloseModal}
        editingChorsa={editingChorsa}
        formData={formData}
        setFormData={setFormData}
        parties={parties}
        partySearchQuery={partySearchQuery}
        setPartySearchQuery={setPartySearchQuery}
        partySearchResults={partySearchResults}
        formPendingPakkiGroups={formPendingPakkiGroups}
        loadingFormPending={loadingFormPending}
        expandedFormGroups={expandedFormGroups}
        setExpandedFormGroups={setExpandedFormGroups}
        handleInputChange={handleInputChange}
        handleSaveChorsa={handleSaveChorsa}
        formatDate={formatDate}
        pageTitle={pageTitle}
      />


      
      <PakkiDeleteModal 
        deleteConfirmationOpen={deleteConfirmationOpen}
        handleCancelDelete={handleCancelDelete}
        handleConfirmDelete={handleConfirmDelete}
      />


      
      <PakkiBhavcutModal 
        bhavcutModalOpen={bhavcutModalOpen}
        setBhavcutModalOpen={setBhavcutModalOpen}
        formData={formData}
        bhavcutWeight={bhavcutWeight}
        bhavcutDate={bhavcutDate}
        setBhavcutDate={setBhavcutDate}
        bhavcutRate={bhavcutRate}
        setBhavcutRate={setBhavcutRate}
        handleBhavcutSubmit={handleBhavcutSubmit}
        handleSaveWithoutBhavcut={handleSaveWithoutBhavcut}
        handleSaveFullCloseSauda={handleSaveFullCloseSauda}
        hasPendingSauda={formPendingPakkiGroups.length > 0}
        pageTitle={pageTitle}
      />

      <SaveConfirmDialog
        open={Boolean(confirmSavePayload)}
        title={editingChorsa ? `Confirm Update ${pageTitle}` : `Confirm Save ${pageTitle}`}
        confirmText={editingChorsa ? 'Confirm & Update' : 'Confirm & Save'}
        loading={savingChorsa}
        onClose={() => setConfirmSavePayload(null)}
        onConfirm={executeSaveChorsa}
        rows={confirmSavePayload ? [
          { label: 'Party', value: formData.partyName || parties.find(p => p._id === formData.partyId)?.partyName || '-' },
          { label: 'Type', value: formData.type === 'buy' ? 'Purchase (Buy)' : 'Sales (Sell)' },
          { label: 'Category', value: pageTitle },
          { label: 'Date', value: formData.date ? new Date(formData.date).toLocaleDateString('en-GB') : '-' },
          { label: 'Weight', value: `${formData.weight || 0} g`, highlight: true },
          formData.pcs ? { label: 'Pieces', value: String(formData.pcs) } : null,
          { label: 'Mode', value: confirmSavePayload.mode === 'direct_fine' ? 'Direct Metal (Sauda Untouched)' : 'Sauda Cut' },
          formData.isFullCloseSauda ? { label: 'Full Close Sauda', value: 'Yes' } : null,
        ] : []}
      />

    </Container>
  );
};

export default Chorsa999;
