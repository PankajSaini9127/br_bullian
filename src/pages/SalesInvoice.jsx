import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  Container,
  Paper,
  Typography,
  Grid,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Checkbox,
  FormControl,
  FormControlLabel,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Pagination,
  Autocomplete,
  Tooltip,
  Stack,
  LinearProgress,
  Divider,
  Collapse,
  Alert,
  Card,
  CardContent,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import BluetoothIcon from '@mui/icons-material/Bluetooth';
import AssignmentReturnIcon from '@mui/icons-material/AssignmentReturn';
import PendingIcon from '@mui/icons-material/HourglassEmpty';
import ExpandMoreIcon from '@mui/icons-material/KeyboardArrowDown';
import ExpandLessIcon from '@mui/icons-material/KeyboardArrowUp';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import jsPDF from 'jspdf';
import partyService from '../services/partyService';
import salesInvoiceService from '../services/salesInvoiceService';
import saudaService from '../services/saudaService';
import { roundOffFine, roundOffFineFormatted } from '../utils/roundOff';
import { printSalesInvoiceBluetooth } from '../utils/thermalPrinter';
import { printSalesInvoiceEscPos } from '../utils/bluetoothPrinter';
import { gradients } from '../theme';
import SaveConfirmDialog from '../components/SaveConfirmDialog';

const SalesInvoice = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [selectedPartyName, setSelectedPartyName] = useState('');
  const [partySearchQuery, setPartySearchQuery] = useState('');
  const [partySearchResults, setPartySearchResults] = useState([]);
  const [partySaudaSummary, setPartySaudaSummary] = useState(null);
  const [pendingKachiGroups, setPendingKachiGroups] = useState([]);
  const [loadingKachiPending, setLoadingKachiPending] = useState(false);
  const [expandedKachiGroups, setExpandedKachiGroups] = useState({});
  const [isFullCloseSauda, setIsFullCloseSauda] = useState(false);
  const [selectedCloseSaudaId, setSelectedCloseSaudaId] = useState('');
  const [excessFineModalOpen, setExcessFineModalOpen] = useState(false);
  const [confirmSaveState, setConfirmSaveState] = useState(null);
  const [savingSalesInvoice, setSavingSalesInvoice] = useState(false);
  const [isEditingExcess, setIsEditingExcess] = useState(false);
  const [excessWeight, setExcessWeight] = useState('');
  const [excessRate, setExcessRate] = useState('');
  const [excessFine, setExcessFine] = useState(0);
  const [filterPartySearchQuery, setFilterPartySearchQuery] = useState('');
  const [filterPartySearchResults, setFilterPartySearchResults] = useState([]);
  const [paggaSearchTerm, setPaggaSearchTerm] = useState('');
  const today = new Date().toISOString().split('T')[0];
  const [invoiceDate, setInvoiceDate] = useState(today);
  const [parties, setParties] = useState([]);
  const [availablePagga, setAvailablePagga] = useState([]);
  const [filteredPagga, setFilteredPagga] = useState([]);
  const [filterParty, setFilterParty] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [checkedPagga, setCheckedPagga] = useState({});
  const [selectAll, setSelectAll] = useState(false);
  const [formError, setFormError] = useState('');
  const [salesInvoices, setSalesInvoices] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [editItems, setEditItems] = useState([]);
  const [editPartyId, setEditPartyId] = useState('');
  const [editInvoiceDate, setEditInvoiceDate] = useState('');
  const [editAvailablePagga, setEditAvailablePagga] = useState([]);
  const [editCurrentPagga, setEditCurrentPagga] = useState([]);
  const [deletePaggaConfirmOpen, setDeletePaggaConfirmOpen] = useState(false);
  const [paggaToDelete, setPaggaToDelete] = useState(null);
  const [editPartySearchQuery, setEditPartySearchQuery] = useState('');
  const [editPartySearchResults, setEditPartySearchResults] = useState([]);
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [returnInvoice, setReturnInvoice] = useState(null);
  const [returnItems, setReturnItems] = useState([]);
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [returnPartyId, setReturnPartyId] = useState('');
  const [returnPartyName, setReturnPartyName] = useState('');
  const [returnCheckedPagga, setReturnCheckedPagga] = useState({});
  const [returnSelectAll, setReturnSelectAll] = useState(false);
  const [returnAvailablePagga, setReturnAvailablePagga] = useState([]);
  const [returnInvoiceDate, setReturnInvoiceDate] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [filterPartyId, setFilterPartyId] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const fetchParties = async () => {
      try {
        const response = await partyService.getParties({ limit: 1000 });
        if (response && response.parties) {
          setParties(response.parties);
        }
      } catch (error) {
        console.error('Error fetching parties:', error);
      }
    };

    const fetchAvailablePagga = async () => {
      try {
        const response = await salesInvoiceService.getAvailablePagga();
        setAvailablePagga(response?.puggas || []);
      } catch (error) {
        console.error('Error fetching available pagga:', error);
      }
    };

    const fetchSalesInvoices = async () => {
      try {
        const params = {
          page,
          limit,
        };
        if (filterStartDate) params.startDate = filterStartDate;
        if (filterEndDate) params.endDate = filterEndDate;
        if (filterPartyId) params.partyId = filterPartyId;

        const response = await salesInvoiceService.getSalesInvoices(params);

        // Handle response structure: response.salesInvoices and response.pagination
        let salesInvoiceList = [];
        if (response && Array.isArray(response.salesInvoices)) {
          salesInvoiceList = response.salesInvoices;
        } else if (Array.isArray(response)) {
          salesInvoiceList = response;
        } else if (response && Array.isArray(response.data)) {
          salesInvoiceList = response.data;
        }

        setSalesInvoices(salesInvoiceList);
        setTotalPages(response?.pagination?.totalPages || response?.totalPages || 1);
      } catch (error) {
        console.error('Error fetching sales invoices:', error);
      }
    };

    fetchParties();
    fetchAvailablePagga();
    fetchSalesInvoices();
  }, [filterStartDate, filterEndDate, filterPartyId, page, limit]);

  useEffect(() => {
    const fetchPendingKachi = async () => {
      if (!selectedPartyId) {
        setPendingKachiGroups([]);
        return;
      }
      setLoadingKachiPending(true);
      try {
        const response = await saudaService.getPartyPendingKachiSaudas(selectedPartyId, 'sales');
        setPendingKachiGroups(response?.groups || response?.data?.groups || []);
      } catch (error) {
        console.error('Error fetching pending kachi:', error);
      } finally {
        setLoadingKachiPending(false);
      }
    };
    fetchPendingKachi();
  }, [selectedPartyId]);

  useEffect(() => {
    const filtered = availablePagga.filter(pagga => {
      const partyMatch = !filterParty ||
        pagga.invoiceId?.partyId?._id === filterParty ||
        pagga.invoiceId?.partyId === filterParty;

      const paggaDate = pagga.invoiceId?.invoiceDate || pagga.createdAt;
      const dateMatch = !filterDate ||
        (paggaDate && paggaDate.split('T')[0] === filterDate);

      const paggaSearchMatch = !paggaSearchTerm ||
        (pagga.paggaNo && pagga.paggaNo.toLowerCase().includes(paggaSearchTerm.toLowerCase())) ||
        (pagga.weight && String(pagga.weight).includes(paggaSearchTerm)) ||
        (pagga.touch && String(pagga.touch).includes(paggaSearchTerm));

      return partyMatch && dateMatch && paggaSearchMatch;
    });
    setFilteredPagga(filtered);
  }, [filterParty, filterDate, paggaSearchTerm, availablePagga]);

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
    const debounceTimer = setTimeout(async () => {
      if (filterPartySearchQuery) {
        try {
          const response = await partyService.searchParties(filterPartySearchQuery);
          setFilterPartySearchResults(response?.data?.parties || []);
        } catch (error) {
          console.error('Error searching parties:', error);
        }
      } else {
        setFilterPartySearchResults(parties);
      }
    }, 1000);

    return () => clearTimeout(debounceTimer);
  }, [filterPartySearchQuery, parties]);

  useEffect(() => {
    const debounceTimer = setTimeout(async () => {
      if (editPartySearchQuery) {
        try {
          const response = await partyService.searchParties(editPartySearchQuery);
          setEditPartySearchResults(response?.data?.parties || []);
        } catch (error) {
          console.error('Error searching parties:', error);
        }
      } else {
        setEditPartySearchResults(parties);
      }
    }, 1000);

    return () => clearTimeout(debounceTimer);
  }, [editPartySearchQuery, parties]);

  const handleSelectAll = (event) => {
    const isChecked = event.target.checked;
    setSelectAll(isChecked);
    const newCheckedPagga = {};
    filteredPagga.forEach(pagga => {
      newCheckedPagga[pagga._id] = isChecked;
    });
    setCheckedPagga(newCheckedPagga);
  };

  const handleCheckPagga = (paggaId) => {
    setCheckedPagga(prev => ({
      ...prev,
      [paggaId]: !prev[paggaId]
    }));
    setSelectAll(false);
  };

  const handleAddToDukanStock = async () => {
    try {
      const selectedPaggaIds = Object.keys(checkedPagga).filter(id => checkedPagga[id]);
      if (selectedPaggaIds.length === 0) {
        toast.error('Please select at least one pagga');
        return;
      }
      
      await salesInvoiceService.markDukanStock(selectedPaggaIds);
      toast.success(`${selectedPaggaIds.length} pagga(s) added to Dukan Stock`);
      
      // Clear selections and refresh available pagga
      setCheckedPagga({});
      setSelectAll(false);
      const response = await salesInvoiceService.getAvailablePagga();
      setAvailablePagga(response?.puggas || []);
    } catch (error) {
      console.error('Error adding to Dukan Stock:', error);
      toast.error('Failed to add to Dukan Stock');
    }
  };

  const getTotalFine = () => {
    let total = 0;
    availablePagga.forEach(pagga => {
      if (checkedPagga[pagga._id]) {
        const weight = parseFloat(pagga.weight) || 0;
        const touch = parseFloat(pagga.touch) || 0;
        const fine = weight * touch / 100;
        total += roundOffFine(fine);
      }
    });
    return total.toFixed(2);
  };

  const handleExcessFineSubmit = async () => {
    const toastId = toast.loading(isEditingExcess ? 'Updating sales invoice...' : 'Creating sales invoice...');
    try {
      setFormError('');

      if (!excessWeight || excessRate === '' || excessRate === null || excessRate === undefined) {
        toast.dismiss(toastId);
        setFormError('Please fill weight and rate');
        return;
      }

      if (isEditingExcess) {
        const salesInvoiceData = {
          partyId: editPartyId,
          invoiceDate: editInvoiceDate,
          paggaIds: editCurrentPagga,
          bhavcut: {
            weight: Number(excessWeight),
            rate: Number(excessRate),
            amount: excessFine
          }
        };
        await salesInvoiceService.updateSalesInvoiceDetails(editingInvoice._id || editingInvoice.id, salesInvoiceData);

        const params = { page, limit };
        if (filterStartDate) params.startDate = filterStartDate;
        if (filterEndDate) params.endDate = filterEndDate;
        if (filterPartyId) params.partyId = filterPartyId;

        const response = await salesInvoiceService.getSalesInvoices(params);
        setSalesInvoices(response?.salesInvoices || response || []);

        setEditModalOpen(false);
        setEditingInvoice(null);
        setEditAvailablePagga([]);
        setEditCurrentPagga([]);
        setEditPartyId('');
        setEditInvoiceDate('');
        handleCloseExcessFineModal();
        toast.dismiss(toastId);
        toast.success('Sales invoice updated successfully');
        return;
      }

      const selectedPaggaIds = Object.keys(checkedPagga).filter(id => checkedPagga[id]);

      const salesInvoiceData = {
        partyId: selectedPartyId,
        invoiceDate: invoiceDate,
        paggaIds: selectedPaggaIds,
        bhavcut: {
          weight: excessWeight,
          rate: excessRate,
          amount: excessFine
        }
      };

      const createdRes = await salesInvoiceService.createSalesInvoice(salesInvoiceData);
      const createdInvoice = createdRes?.data?.salesInvoice || createdRes?.salesInvoice || createdRes;

      // Refresh sales invoices list with filter params
      const params = {
        page,
        limit,
      };
      if (filterStartDate) params.startDate = filterStartDate;
      if (filterEndDate) params.endDate = filterEndDate;
      if (filterPartyId) params.partyId = filterPartyId;

      const response = await salesInvoiceService.getSalesInvoices(params);

      let salesInvoiceList = [];
      if (response && Array.isArray(response.salesInvoices)) {
        salesInvoiceList = response.salesInvoices;
      } else if (Array.isArray(response)) {
        salesInvoiceList = response;
      } else if (response && Array.isArray(response.data)) {
        salesInvoiceList = response.data;
      }

      setSalesInvoices(salesInvoiceList);

      const paggaResponse = await salesInvoiceService.getAvailablePagga();
      setAvailablePagga(paggaResponse?.puggas || []);

      if (createdInvoice) {
        const fullParty = parties.find(p => String(p._id) === String(selectedPartyId));
        if (!createdInvoice.partyId || typeof createdInvoice.partyId !== 'object') {
          createdInvoice.partyId = fullParty || { _id: selectedPartyId, partyName: selectedPartyName };
        }
        const selectedPaggaObjects = availablePagga.filter(p => selectedPaggaIds.includes(String(p._id)));
        if (!createdInvoice.paggaIds || createdInvoice.paggaIds.length === 0 || typeof createdInvoice.paggaIds[0] === 'string') {
          createdInvoice.paggaIds = selectedPaggaObjects;
        }
      }

      setSelectedPartyId('');
      setSelectedPartyName('');
      setInvoiceDate(today);
      setCheckedPagga({});
      setSelectAll(false);
      setShowAddForm(false);
      setFormError('');
      setExcessFineModalOpen(false);
      setExcessWeight('');
      setExcessRate('');
      setExcessFine(0);
      toast.dismiss(toastId);
      toast.success('Sales invoice created successfully');
    } catch (error) {
      console.error('Error creating sales invoice:', error);
      setFormError('Failed to save sales invoice. Please try again.');
      toast.dismiss(toastId);
      toast.error('Failed to create sales invoice');
    }
  };

  const handleSaveWithoutBhavcut = async () => {
    const toastId = toast.loading(isEditingExcess ? 'Updating sales invoice...' : 'Saving sales invoice...');
    try {
      setFormError('');

      if (isEditingExcess) {
        const salesInvoiceData = {
          partyId: editPartyId,
          invoiceDate: editInvoiceDate,
          paggaIds: editCurrentPagga,
          bhavcut: null
        };
        await salesInvoiceService.updateSalesInvoiceDetails(editingInvoice._id || editingInvoice.id, salesInvoiceData);

        const params = { page, limit };
        if (filterStartDate) params.startDate = filterStartDate;
        if (filterEndDate) params.endDate = filterEndDate;
        if (filterPartyId) params.partyId = filterPartyId;

        const response = await salesInvoiceService.getSalesInvoices(params);
        setSalesInvoices(response?.salesInvoices || response || []);

        setEditModalOpen(false);
        setEditingInvoice(null);
        setEditAvailablePagga([]);
        setEditCurrentPagga([]);
        setEditPartyId('');
        setEditInvoiceDate('');
        handleCloseExcessFineModal();
        toast.dismiss(toastId);
        toast.success('Sales invoice updated successfully without bhav cut');
        return;
      }

      const selectedPaggaIds = Object.keys(checkedPagga).filter(id => checkedPagga[id]);

      const salesInvoiceData = {
        partyId: selectedPartyId,
        invoiceDate: invoiceDate,
        paggaIds: selectedPaggaIds,
        bhavcut: null
      };

      const createdRes = await salesInvoiceService.createSalesInvoice(salesInvoiceData);
      const createdInvoice = createdRes?.data?.salesInvoice || createdRes?.salesInvoice || createdRes;

      const params = { page, limit };
      if (filterStartDate) params.startDate = filterStartDate;
      if (filterEndDate) params.endDate = filterEndDate;
      if (filterPartyId) params.partyId = filterPartyId;

      const response = await salesInvoiceService.getSalesInvoices(params);
      let salesInvoiceList = [];
      if (response && Array.isArray(response.salesInvoices)) {
        salesInvoiceList = response.salesInvoices;
      } else if (Array.isArray(response)) {
        salesInvoiceList = response;
      } else if (response && Array.isArray(response.data)) {
        salesInvoiceList = response.data;
      }
      setSalesInvoices(salesInvoiceList);

      if (createdInvoice) {
        if (!createdInvoice.partyId || typeof createdInvoice.partyId !== 'object') {
          const fullParty = parties.find(p => p._id === selectedPartyId);
          createdInvoice.partyId = fullParty || { _id: selectedPartyId, partyName: selectedPartyName };
        }
        const selectedPaggaObjects = availablePagga.filter(p => selectedPaggaIds.includes(String(p._id)));
        if (!createdInvoice.paggaIds || createdInvoice.paggaIds.length === 0 || typeof createdInvoice.paggaIds[0] === 'string') {
          createdInvoice.paggaIds = selectedPaggaObjects;
        }
      }

      setSelectedPartyId('');
      setSelectedPartyName('');
      setInvoiceDate(today);
      setCheckedPagga({});
      setSelectAll(false);
      setShowAddForm(false);
      setFormError('');
      handleCloseExcessFineModal();
      setExcessWeight('');
      setExcessRate('');
      setExcessFine(0);
      toast.dismiss(toastId);
      toast.success(`Sales invoice saved! ${excessFine.toFixed(2)}g fine logged as fine leni.`);
    } catch (error) {
      console.error('Error saving sales invoice without bhavcut:', error);
      toast.dismiss(toastId);
      toast.error('Failed to save sales invoice');
    }
  };

  const handleExcessRateChange = (value) => {
    const cleanValue = value.replace(/,/g, '');
    setExcessRate(cleanValue);
  };

  const formatRate = (value) => {
    if (value === '' || value === null || value === undefined) return '';
    const numStr = value.toString();
    let lastThree = numStr.substring(numStr.length - 3);
    let otherNumbers = numStr.substring(0, numStr.length - 3);
    if (otherNumbers !== '') {
      lastThree = ',' + lastThree;
    }
    return otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree;
  };

  const handleCloseExcessFineModal = () => {
    setExcessFineModalOpen(false);
    setIsEditingExcess(false);
    setExcessWeight('');
    setExcessRate('');
    setExcessFine(0);
  };

  const handleSaveFullCloseFromModal = async () => {
    const toastId = toast.loading(isEditingExcess ? 'Updating sales invoice...' : 'Creating sales invoice...');
    try {
      setFormError('');

      const targetSalesSauda = pendingKachiGroups.find(g => g.saudaType === 'sales')?.saudas?.[0];
      const targetSaudaId = selectedCloseSaudaId || targetSalesSauda?._id || null;

      if (isEditingExcess) {
        const salesInvoiceData = {
          partyId: editPartyId,
          invoiceDate: editInvoiceDate,
          paggaIds: editCurrentPagga,
          bhavcut: null,
          isFullCloseSauda: true,
          closeSaudaId: targetSaudaId,
        };
        await salesInvoiceService.updateSalesInvoiceDetails(editingInvoice._id || editingInvoice.id, salesInvoiceData);

        const params = { page, limit };
        if (filterStartDate) params.startDate = filterStartDate;
        if (filterEndDate) params.endDate = filterEndDate;
        if (filterPartyId) params.partyId = filterPartyId;

        const response = await salesInvoiceService.getSalesInvoices(params);
        setSalesInvoices(response?.salesInvoices || response || []);

        setEditModalOpen(false);
        setEditingInvoice(null);
        setEditAvailablePagga([]);
        setEditCurrentPagga([]);
        setEditPartyId('');
        setEditInvoiceDate('');
        handleCloseExcessFineModal();
        toast.dismiss(toastId);
        toast.success('Sales invoice updated and Sauda marked full delivered!');
        return;
      }

      const selectedPaggaIds = Object.keys(checkedPagga).filter(id => checkedPagga[id]);

      const salesInvoiceData = {
        partyId: selectedPartyId,
        invoiceDate: invoiceDate,
        paggaIds: selectedPaggaIds,
        bhavcut: null,
        isFullCloseSauda: true,
        closeSaudaId: targetSaudaId,
      };

      const createdRes = await salesInvoiceService.createSalesInvoice(salesInvoiceData);
      const createdInvoice = createdRes?.data?.salesInvoice || createdRes?.salesInvoice || createdRes;

      const params = { page, limit };
      if (filterStartDate) params.startDate = filterStartDate;
      if (filterEndDate) params.endDate = filterEndDate;
      if (filterPartyId) params.partyId = filterPartyId;

      const response = await salesInvoiceService.getSalesInvoices(params);
      let salesInvoiceList = [];
      if (response && Array.isArray(response.salesInvoices)) {
        salesInvoiceList = response.salesInvoices;
      } else if (Array.isArray(response)) {
        salesInvoiceList = response;
      } else if (response && Array.isArray(response.data)) {
        salesInvoiceList = response.data;
      }
      setSalesInvoices(salesInvoiceList);

      const paggaResponse = await salesInvoiceService.getAvailablePagga();
      setAvailablePagga(paggaResponse?.puggas || []);

      setSelectedPartyId('');
      setSelectedPartyName('');
      setInvoiceDate(today);
      setCheckedPagga({});
      setSelectAll(false);
      setShowAddForm(false);
      setFormError('');
      setIsFullCloseSauda(false);
      setSelectedCloseSaudaId('');
      handleCloseExcessFineModal();
      toast.dismiss(toastId);
      toast.success('Sales invoice saved and Sauda marked full delivered!');
    } catch (error) {
      console.error('Error saving sales invoice with full close:', error);
      toast.dismiss(toastId);
      toast.error('Failed to save sales invoice');
    }
  };

  const fetchPartySaudaSummary = async (partyId) => {
    try {
      const response = await partyService.getPartySaudaSummary(partyId);
      setPartySaudaSummary(response?.data || {});
    } catch (error) {
      console.error('Error fetching party sauda summary:', error);
      setPartySaudaSummary({});
    }
  };

  const handleSaveSalesInvoice = async () => {
    const toastId = toast.loading('Creating sales invoice...');
    try {
      setFormError('');

      if (!selectedPartyId) {
        toast.dismiss(toastId);
        setFormError('Please select a party');
        return;
      }

      const selectedPaggaIds = Object.keys(checkedPagga).filter(id => checkedPagga[id]);

      if (selectedPaggaIds.length === 0) {
        toast.dismiss(toastId);
        setFormError('Please select at least one pagga');
        return;
      }

      // Calculate total fine from selected pagga
      const totalFine = availablePagga.reduce((total, pagga) => {
        if (checkedPagga[pagga._id]) {
          const weight = parseFloat(pagga.weight) || 0;
          const touch = parseFloat(pagga.touch) || 0;
          const fine = weight * touch / 100;
          return total + roundOffFine(fine);
        }
        return total;
      }, 0);

      // Check if invoice fine exceeds remaining sales fine
      const remainingSalesFine = partySaudaSummary?.sales?.remaining || 0;
      if (!isFullCloseSauda && totalFine > remainingSalesFine) {
        toast.dismiss(toastId);
        const excess = totalFine - remainingSalesFine;
        setExcessFine(excess);
        setExcessWeight(excess.toFixed(2));
        setExcessFineModalOpen(true);
        return;
      }

      const targetSalesSauda = pendingKachiGroups.find(g => g.saudaType === 'sales')?.saudas?.[0];
      const targetSaudaId = selectedCloseSaudaId || targetSalesSauda?._id || null;

      const salesInvoiceData = {
        partyId: selectedPartyId,
        invoiceDate: invoiceDate,
        paggaIds: selectedPaggaIds,
        isFullCloseSauda: Boolean(isFullCloseSauda),
        closeSaudaId: targetSaudaId,
      };

      const totalWeight = availablePagga.reduce((sum, pagga) => {
        if (checkedPagga[pagga._id]) return sum + (parseFloat(pagga.weight) || 0);
        return sum;
      }, 0);

      toast.dismiss(toastId);
      setConfirmSaveState({
        type: 'create',
        payload: salesInvoiceData,
        selectedPaggaIds,
        summary: {
          partyName: selectedPartyName || parties.find(p => String(p._id) === String(selectedPartyId))?.partyName || '-',
          invoiceDate,
          paggaCount: selectedPaggaIds.length,
          totalWeight,
          totalFine,
          isFullCloseSauda: Boolean(isFullCloseSauda),
        },
      });
    } catch (error) {
      console.error('Error creating sales invoice:', error);
      setFormError('Failed to save sales invoice. Please try again.');
      toast.dismiss(toastId);
      toast.error('Failed to create sales invoice');
    }
  };

  const handleViewSalesInvoice = (invoice) => {
    setSelectedInvoice(invoice);
    setViewModalOpen(true);
  };

  const handleCloseViewModal = () => {
    setViewModalOpen(false);
    setSelectedInvoice(null);
  };

  const  handlePrintSalesInvoice = (invoice) => {
    // Calculate required height based on content
    const itemCount = invoice.paggaIds?.length || 0;
    const itemHeight = itemCount * 6; // 6mm per item
    const headerHeight = 44; // Header content
    const footerHeight = 28; // Footer content
    const requiredHeight = headerHeight + itemHeight + footerHeight + 20; // +20mm padding

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, Math.max(requiredHeight, 50)], // 80mm fixed width, dynamic height (min 50mm)
    });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Outgoing Sales Invoice', 40, 16, { align: 'center' });

    doc.line(5, 18, 75, 18);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(`Party: ${invoice.partyId?.partyName || invoice.partyName || '-'}`, 5, 24);
    doc.text(`Date: ${invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString('en-GB') : 'N/A'}`, 5, 30);
    doc.text(`Invoice No: ${invoice.salesInvoiceNo || 'SINV-' + String(invoice._id).padStart(4, '0')}`, 5, 36);

    doc.line(5, 38, 75, 38);

    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text('Sr', 5, 44);
    doc.text('Pagga', 15, 44);
    doc.text('Wt(g)', 40, 44);
    doc.text('Touch', 50, 44);
    doc.text('Fine(g)', 62, 44);

    doc.line(5, 46, 75, 46);

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    let yPosition = 52;

    invoice.paggaIds?.forEach((item, index) => {
      const weight = parseFloat(item.weight) || 0;
      const touch = parseFloat(item.touch) || 0;
      const fine = weight * touch / 100;
      const roundedFine = roundOffFineFormatted(fine);

      doc.text(`${index + 1}`, 5, yPosition);
      doc.text(item.paggaNo || '-', 15, yPosition);
      doc.text(String(item.weight) || '0', 40, yPosition);
      doc.text(String(item.touch) || '0', 50, yPosition);
      doc.text(roundedFine, 62, yPosition);
      yPosition += 6;
    });

    doc.line(5, yPosition, 75, yPosition);
    yPosition += 6;

    const totalGrossWeight = invoice.paggaIds?.reduce((total, item) => total + (parseFloat(item.weight) || 0), 0).toFixed(2);
    const totalFine = invoice.paggaIds?.reduce((total, item) => {
      const weight = parseFloat(item.weight) || 0;
      const touch = parseFloat(item.touch) || 0;
      const fine = weight * touch / 100;
      return total + roundOffFine(fine);
    }, 0).toFixed(2);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total Items: ${invoice.paggaIds?.length || 0}`, 5, yPosition);
    doc.text(`Gross Wt: ${totalGrossWeight}g`, 5, yPosition + 6);
    doc.text(`Total Fine: ${totalFine}g`, 5, yPosition + 12);

    doc.line(5, yPosition + 16, 75, yPosition + 16);
    doc.setFontSize(6);
    doc.setFont('helvetica', 'normal');
    doc.text('Thank you for your business!', 40, yPosition + 22, { align: 'center' });

    const partyName = invoice?.partyId?.partyName || invoice?.partyName || 'invoice';
    doc.save(`${partyName}-${invoice?.salesInvoiceNo || invoice._id}.pdf`);
  };

  const handleShareWhatsApp = async (invoice, shouldDownloadPdf = false) => {
    if (!invoice) return;
    if (shouldDownloadPdf) {
      try {
        handlePrintSalesInvoice(invoice);
      } catch (err) {
        console.error('Error generating PDF:', err);
      }
    }

    const invId = invoice._id || invoice.id;
    if (!invId) return;

    const toastId = toast.loading('Sending WhatsApp sales invoice via Meta API...');
    try {
      await salesInvoiceService.sendInvoiceWhatsApp(invId, 'sale');
      toast.dismiss(toastId);
      toast.success('WhatsApp sales invoice sent successfully!');
    } catch (err) {
      toast.dismiss(toastId);
      toast.error(err.response?.data?.message || 'Failed to send WhatsApp sales invoice');
    }
  };

  const handleBluetoothPrintSalesInvoice = async (invoice) => {
    const toastId = toast.loading('Printing sales invoice...');
    try {
      await printSalesInvoiceBluetooth(invoice);
      toast.dismiss(toastId);
      toast.success('Print sent to thermal printer');
    } catch (error) {
      console.error('Print failed:', error);
      toast.dismiss(toastId);
      toast.error('Print failed: ' + (error.message || 'Printer not available'));
    }
  };

  const handleXprinterBluetoothSalesInvoice = async (invoice) => {
    const toastId = toast.loading('Connecting Xprinter Bluetooth...');
    try {
      await printSalesInvoiceEscPos(invoice);
      toast.dismiss(toastId);
      toast.success('Sales invoice printed via Xprinter Bluetooth!');
    } catch (error) {
      toast.dismiss(toastId);
      if (error?.name !== 'NotFoundError') {
        toast.error('Bluetooth print failed: ' + (error.message || 'Printer not connected'));
      }
    }
  };

  const handleEditSalesInvoice = async (invoice) => {
    setEditingInvoice(invoice);
    const pId = invoice.partyId?._id || invoice.partyId;
    setEditPartyId(pId);
    setEditInvoiceDate(invoice.invoiceDate);

    // Set current pagga from the invoice
    setEditCurrentPagga(invoice.paggaIds || []);

    if (pId) {
      fetchPartySaudaSummary(pId);
    }

    // Fetch available pagga
    try {
      const response = await salesInvoiceService.getAvailablePagga();
      const available = response?.puggas || [];
      setEditAvailablePagga(available);
    } catch (error) {
      console.error('Error fetching available pagga:', error);
      setEditAvailablePagga([]);
    }

    setEditModalOpen(true);
  };

  const handleReturnSalesInvoice = async (invoice) => {
    setReturnInvoice(invoice);
    setReturnItems(invoice.paggaIds?.map(item => ({
      ...item,
      returnQuantity: item.weight,
      returnTouch: item.touch,
      returnFine: item.weight * item.touch / 100
    })) || []);
    setReturnModalOpen(true);
  };

  const handleOpenReturnForm = async () => {
    setShowReturnForm(true);
    setReturnPartyId('');
    setReturnPartyName('');
    setReturnCheckedPagga({});
    setReturnSelectAll(false);
    setReturnInvoiceDate(new Date().toISOString().split('T')[0]);
    setReturnAvailablePagga([]);
  };

  const handleReturnFromInvoice = async (invoice) => {
    setShowReturnForm(true);
    setReturnPartyId(invoice.partyId?._id || invoice.partyId);
    setReturnPartyName(invoice.partyId?.partyName || invoice.partyName || '');
    setReturnCheckedPagga({});
    setReturnSelectAll(false);
    setReturnInvoiceDate(new Date().toISOString().split('T')[0]);
    setReturnAvailablePagga([]);
    if (invoice.partyId?._id || invoice.partyId) {
      try {
        const response = await salesInvoiceService.getAvailablePagga(true, invoice.partyId?._id || invoice.partyId);
        setReturnAvailablePagga(response?.puggas || []);
      } catch (error) {
        console.error('Error fetching available pagga:', error);
        setReturnAvailablePagga([]);
      }
    }
  };

  const handleCloseReturnForm = () => {
    setShowReturnForm(false);
    setReturnPartyId('');
    setReturnPartyName('');
    setReturnCheckedPagga({});
    setReturnSelectAll(false);
    setReturnAvailablePagga([]);
  };

  const getReturnTotalFine = () => {
    return returnAvailablePagga.reduce((total, pagga) => {
      if (returnCheckedPagga[pagga._id]) {
        const weight = parseFloat(pagga.weight) || 0;
        const touch = parseFloat(pagga.touch) || 0;
        const fine = weight * touch / 100;
        return total + roundOffFine(fine);
      }
      return total;
    }, 0).toFixed(2);
  };

  const handleReturnSelectAll = (event) => {
    const isChecked = event.target.checked;
    setReturnSelectAll(isChecked);
    const newCheckedPagga = {};
    returnAvailablePagga.forEach(pagga => {
      newCheckedPagga[pagga._id] = isChecked;
    });
    setReturnCheckedPagga(newCheckedPagga);
  };

  const handleReturnPaggaToggle = (paggaId) => {
    setReturnCheckedPagga(prev => ({
      ...prev,
      [paggaId]: !prev[paggaId]
    }));
    setReturnSelectAll(false);
  };

  const handleCloseReturnModal = () => {
    setReturnModalOpen(false);
    setReturnInvoice(null);
    setReturnItems([]);
  };

  const handleReturnQuantityChange = (index, value) => {
    const updatedItems = [...returnItems];
    updatedItems[index].returnQuantity = value;
    updatedItems[index].returnFine = value * updatedItems[index].returnTouch / 100;
    setReturnItems(updatedItems);
  };

  const handleSaveReturnInvoice = async () => {
    const toastId = toast.loading('Creating return invoice...');
    try {
      if (!returnPartyId) {
        toast.dismiss(toastId);
        toast.error('Please select a party');
        return;
      }

      const selectedReturnPaggaIds = Object.keys(returnCheckedPagga).filter(id => returnCheckedPagga[id]);

      if (selectedReturnPaggaIds.length === 0) {
        toast.dismiss(toastId);
        toast.error('Please select at least one pagga');
        return;
      }

      const selectedReturnPagga = returnAvailablePagga.filter(p => selectedReturnPaggaIds.includes(p._id));

      const returnInvoiceData = {
        partyId: returnPartyId,
        invoiceDate: returnInvoiceDate,
        paggaIds: selectedReturnPagga,
        isReturn: true,
      };

      await salesInvoiceService.createSalesInvoice(returnInvoiceData);

      toast.dismiss(toastId);
      toast.success('Return invoice created successfully');
      handleCloseReturnForm();

      // Refresh sales invoices list
      const params = { page, limit };
      if (filterStartDate) params.startDate = filterStartDate;
      if (filterEndDate) params.endDate = filterEndDate;
      if (filterPartyId) params.partyId = filterPartyId;

      const response = await salesInvoiceService.getSalesInvoices(params);
      let salesInvoiceList = [];
      if (response && Array.isArray(response.salesInvoices)) {
        salesInvoiceList = response.salesInvoices;
      } else if (Array.isArray(response)) {
        salesInvoiceList = response;
      } else if (response && Array.isArray(response.data)) {
        salesInvoiceList = response.data;
      }

      setSalesInvoices(salesInvoiceList);

      // Refetch available pagga list
      const paggaResponse = await salesInvoiceService.getAvailablePagga();
      setAvailablePagga(paggaResponse?.puggas || []);
    } catch (error) {
      console.error('Error creating return invoice:', error);
      toast.dismiss(toastId);
      toast.error('Failed to create return invoice');
    }
  };

  const handleInitiateRemovePagga = (pagga) => {
    setPaggaToDelete(pagga);
    setDeletePaggaConfirmOpen(true);
  };

  const handleConfirmRemovePagga = () => {
    if (paggaToDelete) {
      setEditCurrentPagga(prev => prev.filter(p => p._id !== paggaToDelete._id));
      toast.info(`Pagga #${paggaToDelete.paggaNo} invoice se hata diya gaya`);
    }
    setDeletePaggaConfirmOpen(false);
    setPaggaToDelete(null);
  };

  const handleCancelRemovePagga = () => {
    setDeletePaggaConfirmOpen(false);
    setPaggaToDelete(null);
  };

  const handleRemoveEditPagga = (paggaId) => {
    setEditCurrentPagga(prev => prev.filter(p => p._id !== paggaId));
  };

  const handleAddEditPagga = (pagga) => {
    setEditCurrentPagga(prev => [...prev, pagga]);
  };

  const handleEditItemChange = (id, field, value) => {
    const updatedItems = editItems.map((item) => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };

        if (field === 'touch') {
          // Format touch as XX.XX
          let formattedValue = value.replace(/\D/g, '');
          if (formattedValue.length > 2) {
            formattedValue = formattedValue.slice(0, 2) + '.' + formattedValue.slice(2, 4);
          }
          updatedItem.touch = formattedValue;
        }

        if (field === 'weight' || field === 'touch') {
          const weight = field === 'weight' ? value : item.weight;
          const touch = field === 'touch' ? updatedItem.touch : item.touch;
          if (weight && touch) {
            const fine = parseFloat(weight) * (parseFloat(touch) / 100);
            updatedItem.fine = roundOffFineFormatted(fine);
          } else {
            updatedItem.fine = '';
          }
        }

        return updatedItem;
      }
      return item;
    });
    setEditItems(updatedItems);
  };

  const handleRemoveEditItem = (id) => {
    if (editItems.length > 1) {
      const updatedItems = editItems.filter(item => item.id !== id);
      setEditItems(updatedItems);
    }
  };

  const handleAddEditItem = () => {
    const newId = Math.max(...editItems.map(item => item.id)) + 1;
    setEditItems([...editItems, { id: newId, paggaNo: '', weight: '', touch: '', fine: '' }]);
  };

  const handleUpdateSalesInvoice = async () => {
    const toastId = toast.loading('Updating sales invoice...');
    try {
      if (!editPartyId) {
        toast.dismiss(toastId);
        toast.error('Please select a party');
        return;
      }

      // Check if not return invoice and fine exceeds available pending sales fine
      if (!editingInvoice?.isReturn) {
        const newTotalFine = editCurrentPagga.reduce((total, item) => {
          const weight = parseFloat(item.weight) || 0;
          const touch = parseFloat(item.touch) || 0;
          const fine = weight * touch / 100;
          return total + roundOffFine(fine);
        }, 0);

        const oldTotalFine = (editingInvoice.paggaIds || []).reduce((total, item) => {
          const weight = parseFloat(item.weight) || 0;
          const touch = parseFloat(item.touch) || 0;
          const fine = weight * touch / 100;
          return total + roundOffFine(fine);
        }, 0);
        const oldBhavcutWeight = Number(editingInvoice.bhavcutSaudaId?.quantity || 0);
        const oldNormalCut = Math.max(0, oldTotalFine - oldBhavcutWeight);

        const currentPartyRemaining = Number(partySaudaSummary?.sales?.remaining || 0);
        const effectiveAvailable = currentPartyRemaining + oldNormalCut;

        if (!isFullCloseSauda && newTotalFine > effectiveAvailable) {
          toast.dismiss(toastId);
          const excess = roundOffFine(newTotalFine - effectiveAvailable);
          setExcessFine(excess);
          setExcessWeight(excess.toFixed(2));
          setExcessRate(editingInvoice.bhavcutSaudaId?.rate ? String(editingInvoice.bhavcutSaudaId.rate) : '');
          setIsEditingExcess(true);
          setExcessFineModalOpen(true);
          return;
        }
      }

      const targetSalesSauda = pendingKachiGroups.find(g => g.saudaType === 'sales')?.saudas?.[0];
      const targetSaudaId = selectedCloseSaudaId || targetSalesSauda?._id || null;

      const invoiceData = {
        partyId: editPartyId,
        invoiceDate: editInvoiceDate,
        paggaIds: editCurrentPagga,
        isFullCloseSauda: Boolean(isFullCloseSauda),
        closeSaudaId: targetSaudaId,
      };

      const editTotalWeight = editCurrentPagga.reduce((sum, item) => sum + (parseFloat(item.weight) || 0), 0);
      const editTotalFine = editCurrentPagga.reduce((sum, item) => {
        const w = parseFloat(item.weight) || 0;
        const t = parseFloat(item.touch) || 0;
        return sum + roundOffFine((w * t) / 100);
      }, 0);
      const editPartyObj = parties.find(p => String(p._id) === String(editPartyId));

      toast.dismiss(toastId);
      setConfirmSaveState({
        type: 'update',
        payload: invoiceData,
        summary: {
          invoiceNo: editingInvoice?.invoiceNo,
          partyName: editPartyObj?.partyName || editingInvoice?.partyId?.partyName || '-',
          invoiceDate: editInvoiceDate,
          paggaCount: editCurrentPagga.length,
          totalWeight: editTotalWeight,
          totalFine: editTotalFine,
          isFullCloseSauda: Boolean(isFullCloseSauda),
        },
      });
    } catch (error) {
      console.error('Error updating sales invoice:', error);
      toast.dismiss(toastId);
      toast.error('Failed to update sales invoice');
    }
  };

  const executeConfirmedSalesInvoiceSave = async () => {
    if (!confirmSaveState) return;
    const { type, payload } = confirmSaveState;
    setSavingSalesInvoice(true);
    const toastId = toast.loading(type === 'update' ? 'Updating sales invoice...' : 'Creating sales invoice...');
    try {
      if (type === 'update') {
        await salesInvoiceService.updateSalesInvoiceDetails(editingInvoice._id || editingInvoice.id, payload);
      } else {
        await salesInvoiceService.createSalesInvoice(payload);
      }

      const params = { page, limit };
      if (filterStartDate) params.startDate = filterStartDate;
      if (filterEndDate) params.endDate = filterEndDate;
      if (filterPartyId) params.partyId = filterPartyId;

      const response = await salesInvoiceService.getSalesInvoices(params);
      let salesInvoiceList = [];
      if (response && Array.isArray(response.salesInvoices)) {
        salesInvoiceList = response.salesInvoices;
      } else if (Array.isArray(response)) {
        salesInvoiceList = response;
      } else if (response && Array.isArray(response.data)) {
        salesInvoiceList = response.data;
      }
      setSalesInvoices(salesInvoiceList);

      if (type === 'create') {
        const paggaResponse = await salesInvoiceService.getAvailablePagga();
        setAvailablePagga(paggaResponse?.puggas || []);
        setSelectedPartyId('');
        setSelectedPartyName('');
        setInvoiceDate(today);
        setCheckedPagga({});
        setSelectAll(false);
        setShowAddForm(false);
        setFormError('');
      } else {
        setEditModalOpen(false);
        setEditingInvoice(null);
        setEditAvailablePagga([]);
        setEditCurrentPagga([]);
        setEditPartyId('');
        setEditInvoiceDate('');
      }

      setConfirmSaveState(null);
      toast.dismiss(toastId);
      toast.success(type === 'update' ? 'Sales invoice updated successfully' : 'Sales invoice created successfully');
    } catch (error) {
      console.error('Error saving sales invoice:', error);
      if (type === 'create') setFormError('Failed to save sales invoice. Please try again.');
      toast.dismiss(toastId);
      toast.error(type === 'update' ? 'Failed to update sales invoice' : 'Failed to create sales invoice');
      setConfirmSaveState(null);
    } finally {
      setSavingSalesInvoice(false);
    }
  };

  return (
    <Container maxWidth={false} sx={{ mt: 1, mb: 1, px: { xs: 0.5, sm: 2, md: 3 }, height: { xs: 'auto', md: 'calc(100vh - 88px)' }, display: 'flex', flexDirection: 'column' }}>
      <Paper
        elevation={3}
        sx={{
          p: { xs: 1.25, sm: 2, md: 2 },
          borderRadius: 2,
          boxShadow: '0 8px 32px rgba(99, 102, 241, 0.15)',
          border: '1px solid', borderColor: 'divider',
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          overflow: { xs: 'visible', md: 'hidden' },
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: { xs: 1.25, sm: 2 }, mb: 2 }}>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 700,
              fontSize: { xs: '1.25rem', sm: '1.5rem' },
              background: gradients.primary,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {showAddForm ? 'Create Sales Invoice' : showReturnForm ? 'Return Invoice' : 'Sales Invoices'}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              size={isMobile ? 'small' : 'medium'}
              startIcon={showAddForm || showReturnForm ? null : <AddIcon />}
              onClick={() => { setShowAddForm(!showAddForm); if (showReturnForm) setShowReturnForm(false); }}
              sx={{
                flex: { xs: 1, sm: 'none' },
                background: gradients.primary,
                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)',
                '&:hover': { background: gradients.primaryHover },
              }}
            >
              {showAddForm || showReturnForm ? 'Back to List' : 'Create New'}
            </Button>
            {!showAddForm && !showReturnForm && (
              <Button
                variant="contained"
                size={isMobile ? 'small' : 'medium'}
                startIcon={<AssignmentReturnIcon />}
                onClick={handleOpenReturnForm}
                sx={{
                  flex: { xs: 1, sm: 'none' },
                  background: gradients.warning,
                  boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)',
                  '&:hover': { background: gradients.warningHover },
                }}
              >
                Return Invoice
              </Button>
            )}
          </Box>
        </Box>

        {formError && (
          <Box sx={{ mb: 2, p: 1.5, background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #fecaca', borderRadius: 1 }}>
            <Typography variant="body2" sx={{ color: '#dc2626', fontWeight: 600 }}>
              {formError}
            </Typography>
          </Box>
        )}

        {showAddForm ? (
          <>
            {/* Top row: Party, Date, Sauda Summary, Total Fine - sticky on desktop */}
            <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: 2, position: { xs: 'static', md: 'sticky' }, top: 0, zIndex: 2, bgcolor: 'background.paper', pt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Autocomplete
              fullWidth
              sx={{ minWidth: { md: '200px' } }}
              loading={false}
              options={partySearchQuery ? partySearchResults : parties}
              getOptionLabel={(option) => option.partyName || ''}
              isOptionEqualToValue={(option, value) => option?._id === value?._id}
              value={parties.find(p => p._id === selectedPartyId) || partySearchResults.find(p => p._id === selectedPartyId) || null}
              onChange={(event, newValue) => {
                setSelectedPartyId(newValue?._id || '');
                setSelectedPartyName(newValue?.partyName || '');
                setFormError('');
                setPartySearchQuery('');
                if (newValue?._id) {
                  fetchPartySaudaSummary(newValue._id);
                } else {
                  setPartySaudaSummary(null);
                }
              }}
              onInputChange={(event, newInputValue, reason) => {
                if (reason === 'input') {
                  setPartySearchQuery(newInputValue);
                }
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Party Name"
                  size="small"
                  error={!!formError && !selectedPartyId}
                  helperText={formError && !selectedPartyId ? formError : ''}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': { borderColor: '#818cf8' },
                      '&.Mui-focused fieldset': { borderColor: '#6366f1', borderWidth: 2 },
                    },
                  }}
                />
              )}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth
              label="Invoice Date"
              type="date"
              size="small"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  '&:hover fieldset': { borderColor: '#818cf8' },
                  '&.Mui-focused fieldset': { borderColor: '#6366f1', borderWidth: 2 },
                },
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 6 }}>
            <Box sx={{ p: 1.5, background: gradients.primary, borderRadius: 2, color: '#fff', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>Total Fine:</Typography>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>{getTotalFine()} g</Typography>
            </Box>
          </Grid>
        </Grid>

        {pendingKachiGroups.length > 0 && (
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, mt: 1 }}>
                <PendingIcon sx={{ color: '#f59e0b', fontSize: 22 }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  Pending Kachi Saudas
                </Typography>
                {loadingKachiPending && (
                  <LinearProgress sx={{ width: 80, ml: 1, borderRadius: 2 }} />
                )}
              </Box>

              <Grid container spacing={2}>
                {pendingKachiGroups.map((group) => {
                  const groupKey = `${group.saudaType}`;
                  const isExpanded = expandedKachiGroups[groupKey];
                  const deliveredPct = group.totalQuantity > 0
                    ? Math.round((group.totalDelivered / group.totalQuantity) * 100)
                    : 0;
                  const isBuy = group.saudaType === 'purchase';
                  const cardColor = isBuy ? '#f59e0b' : '#3b82f6';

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
                            py: 1.5,
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 1,
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <Box>
                            <Typography variant="subtitle2" sx={{ color: '#fff', fontWeight: 700, fontSize: '0.9rem' }}>
                              {isBuy ? '🛒 Purchase (Kachi)' : '💰 Sales (Kachi)'}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)' }}>
                              {group.saudas.length} sauda{group.saudas.length > 1 ? 's' : ''} pending
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
                            {group.saudas.some(s => s.status === 'cross') && (
                              <Chip label="Cross" color="warning" size="small" sx={{ backgroundColor: 'rgba(255,165,0,0.2)', color: '#fff' }} />
                            )}
                            <Chip
                              label={`${group.totalRemaining} g remaining`}
                              size="small"
                              sx={{
                                background: 'rgba(255,255,255,0.25)',
                                color: '#fff',
                                fontWeight: 700,
                                backdropFilter: 'blur(4px)',
                              }}
                            />
                          </Box>
                        </Box>

                        {/* Progress Bar */}
                        <Box sx={{ px: { xs: 1.5, sm: 2.5 }, pt: 1.5 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mb: 0.5 }}>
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
                            px: { xs: 1.5, sm: 2.5 },
                            py: 1,
                            display: 'flex',
                            justifyContent: 'flex-end',
                            cursor: 'pointer',
                          }}
                          onClick={() =>
                            setExpandedKachiGroups((prev) => ({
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
                          {isMobile ? (
                            <Stack spacing={1} sx={{ p: 1.25 }}>
                              {group.saudas.map((s) => (
                                <Box
                                  key={s._id}
                                  sx={{
                                    p: 1,
                                    borderRadius: 1.5,
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    bgcolor: 'background.default',
                                  }}
                                >
                                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: cardColor }}>
                                      #{s.saudaNo} • {s.saudaDate ? new Date(s.saudaDate).toLocaleDateString('en-GB') : '-'}
                                    </Typography>
                                    <Chip
                                      label={s.status}
                                      size="small"
                                      sx={{
                                        height: 18,
                                        fontSize: '0.65rem',
                                        fontWeight: 700,
                                        backgroundColor: s.status === 'pending' ? '#fef3c7' : '#dbeafe',
                                        color: s.status === 'pending' ? '#92400e' : '#1e40af',
                                      }}
                                    />
                                  </Box>
                                  <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5 }}>
                                    <Typography variant="caption">Qty: <b>{s.quantity}g</b></Typography>
                                    <Typography variant="caption" sx={{ color: '#10b981' }}>Del: <b>{s.delivered}g</b></Typography>
                                    <Typography variant="caption" sx={{ color: '#ef4444' }}>Rem: <b>{s.remaining}g</b></Typography>
                                    <Typography variant="caption">Rate: <b>{s.rate || '-'}</b></Typography>
                                  </Box>
                                  {group.saudaType === 'sales' && (
                                    <Box sx={{ mt: 0.75, display: 'flex', justifyContent: 'flex-end' }}>
                                      <Button
                                        size="small"
                                        variant={isFullCloseSauda && (selectedCloseSaudaId === s._id || (!selectedCloseSaudaId && s._id === group.saudas[0]?._id)) ? 'contained' : 'outlined'}
                                        color="success"
                                        onClick={() => {
                                          setIsFullCloseSauda(true);
                                          setSelectedCloseSaudaId(s._id);
                                        }}
                                        sx={{ textTransform: 'none', fontSize: '0.7rem', py: 0.2, px: 1, fontWeight: 700 }}
                                      >
                                        {isFullCloseSauda && (selectedCloseSaudaId === s._id || (!selectedCloseSaudaId && s._id === group.saudas[0]?._id)) ? '✓ Selected' : 'पूरा क्लोज'}
                                      </Button>
                                    </Box>
                                  )}
                                </Box>
                              ))}
                            </Stack>
                          ) : (
                          <Box sx={{ px: 2, pb: 1.5, overflowX: 'auto' }}>
                            <Table size="small" sx={{ minWidth: 520 }}>
                              <TableHead>
                                <TableRow>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Sauda No</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Date</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Qty (g)</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Delivered</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Remaining</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Rate</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Status</TableCell>
                                  {group.saudaType === 'sales' && <TableCell align="right" sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Full Close</TableCell>}
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {group.saudas.map((s) => (
                                  <TableRow key={s._id} sx={{ '&:hover': { background: `${cardColor}11` } }}>
                                    <TableCell sx={{ fontSize: '0.78rem', py: 0.75, fontWeight: 600, color: cardColor }}>#{s.saudaNo}</TableCell>
                                    <TableCell sx={{ fontSize: '0.78rem', py: 0.75 }}>
                                      {s.saudaDate ? new Date(s.saudaDate).toLocaleDateString('en-GB') : '-'}
                                    </TableCell>
                                    <TableCell sx={{ fontSize: '0.78rem', py: 0.75 }}>{s.quantity}</TableCell>
                                    <TableCell sx={{ fontSize: '0.78rem', py: 0.75, color: '#10b981', fontWeight: 600 }}>{s.delivered}</TableCell>
                                    <TableCell sx={{ fontSize: '0.78rem', py: 0.75, color: '#ef4444', fontWeight: 700 }}>{s.remaining}</TableCell>
                                    <TableCell sx={{ fontSize: '0.78rem', py: 0.75 }}>{s.rate || '-'}</TableCell>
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
                                    {group.saudaType === 'sales' && (
                                      <TableCell align="right" sx={{ py: 0.75 }}>
                                        <Button
                                          size="small"
                                          variant={isFullCloseSauda && (selectedCloseSaudaId === s._id || (!selectedCloseSaudaId && s._id === group.saudas[0]?._id)) ? 'contained' : 'outlined'}
                                          color="success"
                                          onClick={() => {
                                            setIsFullCloseSauda(true);
                                            setSelectedCloseSaudaId(s._id);
                                          }}
                                          sx={{ textTransform: 'none', fontSize: '0.68rem', py: 0.2, px: 0.8, minWidth: 'auto', fontWeight: 700 }}
                                        >
                                          {isFullCloseSauda && (selectedCloseSaudaId === s._id || (!selectedCloseSaudaId && s._id === group.saudas[0]?._id)) ? '✓ Selected' : 'पूरा क्लोज'}
                                        </Button>
                                      </TableCell>
                                    )}
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </Box>
                          )}
                        </Collapse>
                      </Paper>
                    </Grid>
                  );
                })}
              </Grid>

              {/* Full Close Sauda Banner */}
                {pendingKachiGroups.some(g => g.saudaType === 'sales') && (
                  <Paper
                    elevation={0}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: isFullCloseSauda ? '#ecfdf5' : '#f8fafc',
                      border: `1.5px solid ${isFullCloseSauda ? '#10b981' : '#e2e8f0'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 1.5,
                      mt: 2,
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <CheckCircleIcon sx={{ color: isFullCloseSauda ? '#059669' : '#94a3b8', fontSize: 22 }} />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: isFullCloseSauda ? '#065f46' : '#1e293b' }}>
                          🔒 सौदा पूरा क्लोज करें (Full Deliver & Close Sauda)
                        </Typography>
                        <Typography variant="caption" sx={{ color: isFullCloseSauda ? '#047857' : '#64748b' }}>
                          {isFullCloseSauda
                            ? 'यह बिक्री डिलीवरी चुने हुए सौदा पर 100% एडजस्ट होगी और सौदा क्लोज हो जाएगा (0g Pending, नो एक्सेस भावकट)।'
                            : 'यदि डिलीवरी वजन सौदा से थोड़ा कम या ज्यादा है और सौदा क्लोज करना चाहते हैं, तो यह ऑप्शन चालू करें।'}
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      size="small"
                      fullWidth={isMobile}
                      variant={isFullCloseSauda ? 'contained' : 'outlined'}
                      color="success"
                      onClick={() => {
                        setIsFullCloseSauda(!isFullCloseSauda);
                        if (!isFullCloseSauda && !selectedCloseSaudaId) {
                          const firstSalesSauda = pendingKachiGroups.find(g => g.saudaType === 'sales')?.saudas?.[0];
                          if (firstSalesSauda) setSelectedCloseSaudaId(firstSalesSauda._id);
                        }
                      }}
                      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 1.5 }}
                    >
                      {isFullCloseSauda ? '✓ फुल क्लोज एक्टिव' : 'सौदा पूरा क्लोज करें'}
                    </Button>
                  </Paper>
                )}
              </Grid>
            </Grid>
        )}

        {selectedPartyId && !loadingKachiPending && pendingKachiGroups.length === 0 && (
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12 }}>
              <Alert severity="info" sx={{ mt: 1, mb: 1, borderRadius: 2 }}>
                Is party ke koi pending kachi saudas nahi hain!
              </Alert>
            </Grid>
          </Grid>
        )}

        {/* Filters row */}
        <Box sx={{ mb: 1.5 }}>
          <Grid container spacing={{ xs: 1.25, sm: 2 }}>
            <Grid size={{ xs: 6, sm: 4 }}>
              <TextField
                fullWidth
                placeholder="Search pagga..."
                variant="outlined"
                size="small"
                value={paggaSearchTerm}
                onChange={(e) => setPaggaSearchTerm(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Filter by Date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Autocomplete
                loading={false}
                fullWidth
                options={filterPartySearchQuery ? filterPartySearchResults : parties}
                getOptionLabel={(option) => option.partyName || ''}
                isOptionEqualToValue={(option, value) => option?._id === value?._id}
                value={parties.find(p => p._id === filterParty) || null}
                onChange={(event, newValue) => {
                  setFilterParty(newValue?._id || '');
                }}
                onInputChange={(event, newInputValue, reason) => {
                  if (reason === 'input') {
                    setFilterPartySearchQuery(newInputValue);
                  }
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Filter by Party"
                    size="small"
                  />
                )}
              />
            </Grid>
          </Grid>
        </Box>

        <Box sx={{ flex: 1, overflow: { xs: 'visible', md: 'auto' } }}>
        {isMobile ? (
          <Stack spacing={1} sx={{ pb: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 0.5 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={selectAll}
                    onChange={handleSelectAll}
                  />
                }
                label={<Typography variant="body2" fontWeight={600}>Select All ({filteredPagga.length})</Typography>}
              />
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Selected: {Object.keys(checkedPagga).filter(id => checkedPagga[id]).length}
              </Typography>
            </Box>
            {filteredPagga.length === 0 ? (
              <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary', py: 3 }}>
                No available pagga for sale
              </Typography>
            ) : (
              filteredPagga.map((pagga, index) => {
                const weight = parseFloat(pagga.weight) || 0;
                const touch = parseFloat(pagga.touch) || 0;
                const fine = weight * touch / 100;
                const roundedFine = roundOffFineFormatted(fine);
                const isChecked = checkedPagga[pagga._id] || false;
                const dateStr = pagga.invoiceId?.invoiceDate
                  ? new Date(pagga.invoiceId.invoiceDate).toLocaleDateString('en-GB')
                  : pagga.createdAt
                  ? new Date(pagga.createdAt).toLocaleDateString('en-GB')
                  : '-';
                return (
                  <Card
                    key={pagga._id}
                    variant="outlined"
                    onClick={() => handleCheckPagga(pagga._id)}
                    sx={{
                      borderRadius: 2,
                      cursor: 'pointer',
                      borderColor: isChecked ? '#6366f1' : 'divider',
                      bgcolor: isChecked ? 'rgba(99, 102, 241, 0.08)' : 'background.paper',
                    }}
                  >
                    <CardContent sx={{ p: 1.25, '&:last-child': { pb: 1.25 } }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5, minWidth: 0 }}>
                          <Checkbox
                            size="small"
                            checked={isChecked}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => handleCheckPagga(pagga._id)}
                            sx={{ p: 0.25, mt: -0.25 }}
                          />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                              #{index + 1} • Pagga {pagga.paggaNo}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', wordBreak: 'break-word' }}>
                              {pagga.invoiceId?.partyId?.partyName || pagga.partyName || '-'} • {dateStr}
                            </Typography>
                          </Box>
                        </Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#ec4899', whiteSpace: 'nowrap' }}>
                          {roundedFine} g
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', pl: 3.5, mt: 0.75 }}>
                        <Typography variant="caption" color="text.secondary">Wt: <b>{pagga.weight} g</b></Typography>
                        <Typography variant="caption" color="text.secondary">Touch: <b>{pagga.touch}%</b></Typography>
                      </Box>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </Stack>
        ) : (
        <TableContainer component={Paper} elevation={1} sx={{ width: '100%' }}>
          <Table stickyHeader sx={{ minWidth: { xs: 800, sm: '100%' } }}>
            <TableHead>
              <TableRow sx={{ background: gradients.primary }}>
                <TableCell padding="checkbox" sx={{ color: '#fff', fontWeight: 600 }}>
                  <Checkbox
                    checked={selectAll}
                    onChange={handleSelectAll}
                    sx={{ color: '#fff', '&.Mui-checked': { color: '#fff' } }}
                  />
                </TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sr No</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Pagga No</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Party Name</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Invoice Date</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Weight (g)</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Touch (%)</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Fine (g)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredPagga.map((pagga, index) => {
                const weight = parseFloat(pagga.weight) || 0;
                const touch = parseFloat(pagga.touch) || 0;
                const fine = weight * touch / 100;
                const roundedFine = roundOffFineFormatted(fine);
                return (
                  <TableRow
                    key={pagga._id}
                    onClick={() => handleCheckPagga(pagga._id)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={checkedPagga[pagga._id] || false}
                        onChange={() => handleCheckPagga(pagga._id)}
                      />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{index + 1}</TableCell>
                    <TableCell>{pagga.paggaNo}</TableCell>
                    <TableCell>{pagga.invoiceId?.partyId?.partyName || pagga.partyName || '-'}</TableCell>
                    <TableCell>
                      {pagga.invoiceId?.invoiceDate
                        ? new Date(pagga.invoiceId.invoiceDate).toLocaleDateString('en-GB')
                        : pagga.createdAt
                        ? new Date(pagga.createdAt).toLocaleDateString('en-GB')
                        : '-'}
                    </TableCell>
                    <TableCell>{pagga.weight}</TableCell>
                    <TableCell>{pagga.touch}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{roundedFine}</TableCell>
                  </TableRow>
                );
              })}
              {filteredPagga.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No available pagga for sale
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        )}
        </Box>

        {/* Sticky bottom bar */}
        <Box
          sx={{
            position: { xs: 'sticky', md: 'static' },
            bottom: 0,
            zIndex: 3,
            bgcolor: 'background.paper',
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'flex-end',
            alignItems: { xs: 'stretch', sm: 'center' },
            gap: 1,
            pt: 1.25,
            pb: { xs: 1, sm: 0 },
            borderTop: '1px solid',
            borderColor: 'divider',
          }}
        >
          {isMobile && (
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 0.5 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                {Object.keys(checkedPagga).filter(id => checkedPagga[id]).length} Pagga Selected
              </Typography>
              <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#6366f1' }}>
                Fine: {getTotalFine()} g
              </Typography>
            </Box>
          )}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {Object.keys(checkedPagga).filter(id => checkedPagga[id]).length > 0 && (
              <Button
                variant="contained"
                size={isMobile ? 'small' : 'medium'}
                onClick={handleAddToDukanStock}
                sx={{
                  flex: { xs: 1, sm: 'none' },
                  background: gradients.warning,
                  boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)',
                  '&:hover': { background: gradients.warningHover },
                }}
              >
                Add To Dukan Stock
              </Button>
            )}
            <Button
              variant="contained"
              size={isMobile ? 'small' : 'medium'}
              startIcon={<SaveIcon />}
              onClick={handleSaveSalesInvoice}
              disabled={!selectedPartyId}
              sx={{
                flex: { xs: 1, sm: 'none' },
                background: gradients.successDark,
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                '&:hover': { background: gradients.successDarkHover },
                px: { xs: 2, sm: 4 },
                py: { xs: 1, sm: 1.5 },
              }}
            >
              Save Sales Invoice
            </Button>
          </Box>
        </Box>
          </>
        ) : showReturnForm ? (
          <>
            <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: 2, position: { xs: 'static', md: 'sticky' }, top: 0, zIndex: 2, bgcolor: 'background.paper', pt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <Autocomplete
                  fullWidth
                  sx={{ minWidth: { md: '200px' } }}
                  loading={false}
                  options={partySearchQuery ? partySearchResults : parties}
                  getOptionLabel={(option) => option.partyName || ''}
                  isOptionEqualToValue={(option, value) => option?._id === value?._id}
                  value={parties.find(p => p._id === returnPartyId) || null}
                  onChange={async (event, newValue) => {
                    setReturnPartyId(newValue?._id || '');
                    setReturnPartyName(newValue?.partyName || '');
                    setReturnCheckedPagga({});
                    setReturnSelectAll(false);
                    setReturnAvailablePagga([]);
                    if (newValue?._id) {
                      try {
                        const response = await salesInvoiceService.getAvailablePagga(true, newValue._id);
                        setReturnAvailablePagga(response?.puggas || []);
                      } catch (error) {
                        console.error('Error fetching available pagga:', error);
                        setReturnAvailablePagga([]);
                      }
                    }
                  }}
                  onInputChange={(event, newInputValue, reason) => {
                    if (reason === 'input') {
                      setPartySearchQuery(newInputValue);
                    }
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Party Name"
                      size="small"
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          '&:hover fieldset': { borderColor: '#818cf8' },
                          '&.Mui-focused fieldset': { borderColor: '#6366f1', borderWidth: 2 },
                        },
                      }}
                    />
                  )}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <TextField
                  fullWidth
                  label="Invoice Date"
                  type="date"
                  size="small"
                  value={returnInvoiceDate}
                  onChange={(e) => setReturnInvoiceDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': { borderColor: '#818cf8' },
                      '&.Mui-focused fieldset': { borderColor: '#6366f1', borderWidth: 2 },
                    },
                  }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <Box sx={{ p: 1.5, background: gradients.warning, borderRadius: 2, color: '#fff', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>Total Fine:</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>{getReturnTotalFine()} g</Typography>
                </Box>
              </Grid>
            </Grid>

            <Box sx={{ mb: 1.5 }}>
              <Grid container spacing={{ xs: 1, sm: 2 }} alignItems="center">
                <Grid size={{ xs: 7, sm: 4 }}>
                  <TextField
                    fullWidth
                    placeholder="Search pagga..."
                    variant="outlined"
                    size="small"
                    value={paggaSearchTerm}
                    onChange={(e) => setPaggaSearchTerm(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 5, sm: 'auto' }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        size="small"
                        checked={returnSelectAll}
                        onChange={handleReturnSelectAll}
                        sx={{
                          color: '#f59e0b',
                          '&.Mui-checked': { color: '#f59e0b' },
                        }}
                      />
                    }
                    label={<Typography variant="body2" fontWeight={600}>Select All</Typography>}
                  />
                </Grid>
              </Grid>
            </Box>

            <Box sx={{ flex: 1, overflow: { xs: 'visible', md: 'auto' } }}>
            {isMobile ? (
              <Stack spacing={1} sx={{ pb: 1 }}>
                {returnAvailablePagga
                  .filter(pagga => pagga.paggaNo?.toLowerCase().includes(paggaSearchTerm.toLowerCase()))
                  .map((pagga, index) => {
                    const weight = parseFloat(pagga.weight) || 0;
                    const touch = parseFloat(pagga.touch) || 0;
                    const fine = weight * touch / 100;
                    const roundedFine = roundOffFineFormatted(fine);
                    const isChecked = returnCheckedPagga[pagga._id] || false;
                    return (
                      <Card
                        key={pagga._id}
                        variant="outlined"
                        onClick={() => handleReturnPaggaToggle(pagga._id)}
                        sx={{
                          borderRadius: 2,
                          cursor: 'pointer',
                          borderColor: isChecked ? '#f59e0b' : 'divider',
                          bgcolor: isChecked ? 'rgba(245, 158, 11, 0.08)' : 'background.paper',
                        }}
                      >
                        <CardContent sx={{ p: 1.25, '&:last-child': { pb: 1.25 } }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <Checkbox
                                size="small"
                                checked={isChecked}
                                onClick={(e) => e.stopPropagation()}
                                onChange={() => handleReturnPaggaToggle(pagga._id)}
                                sx={{ p: 0.25, color: '#f59e0b', '&.Mui-checked': { color: '#f59e0b' } }}
                              />
                              <Typography variant="subtitle2" fontWeight={700}>
                                #{index + 1} • Pagga {pagga.paggaNo}
                              </Typography>
                            </Box>
                            <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#ec4899' }}>
                              {roundedFine} g
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', pl: 3.5, mt: 0.5 }}>
                            <Typography variant="caption" color="text.secondary">Wt: <b>{pagga.weight} g</b></Typography>
                            <Typography variant="caption" color="text.secondary">Touch: <b>{pagga.touch}%</b></Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    );
                  })}
                {returnAvailablePagga.filter(pagga => pagga.paggaNo?.toLowerCase().includes(paggaSearchTerm.toLowerCase())).length === 0 && (
                  <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary', py: 3 }}>
                    No available pagga found
                  </Typography>
                )}
              </Stack>
            ) : (
            <TableContainer component={Paper} elevation={1}>
              <Table stickyHeader sx={{ minWidth: { xs: 800, sm: '100%' } }}>
                <TableHead>
                  <TableRow sx={{ background: gradients.warning }}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={returnSelectAll}
                        onChange={handleReturnSelectAll}
                        sx={{
                          color: '#fff',
                          '&.Mui-checked': {
                            color: '#fff',
                          },
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sr No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Pagga No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Weight (g)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Touch (%)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Fine (g)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {returnAvailablePagga
                    .filter(pagga => pagga.paggaNo?.toLowerCase().includes(paggaSearchTerm.toLowerCase()))
                    .map((pagga, index) => {
                    const weight = parseFloat(pagga.weight) || 0;
                    const touch = parseFloat(pagga.touch) || 0;
                    const fine = weight * touch / 100;
                    const roundedFine = roundOffFineFormatted(fine);
                    return (
                      <TableRow
                        key={pagga._id}
                        onClick={() => handleReturnPaggaToggle(pagga._id)}
                        sx={{
                          cursor: 'pointer',
                          '&:hover': {
                            background: gradients.warningRowHover,
                          },
                        }}
                      >
                        <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={returnCheckedPagga[pagga._id] || false}
                            onChange={() => handleReturnPaggaToggle(pagga._id)}
                            sx={{
                              color: '#f59e0b',
                              '&.Mui-checked': {
                                color: '#f59e0b',
                              },
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{index + 1}</TableCell>
                        <TableCell>{pagga.paggaNo}</TableCell>
                        <TableCell>{pagga.weight}</TableCell>
                        <TableCell>{pagga.touch}</TableCell>
                        <TableCell>{roundedFine}</TableCell>
                      </TableRow>
                    );
                  })}
                  {returnAvailablePagga.filter(pagga => pagga.paggaNo?.toLowerCase().includes(paggaSearchTerm.toLowerCase())).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          No available pagga found
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            )}
            </Box>

            {/* Sticky bottom bar */}
            <Box
              sx={{
                position: { xs: 'sticky', md: 'static' },
                bottom: 0,
                zIndex: 3,
                bgcolor: 'background.paper',
                display: 'flex',
                justifyContent: 'space-between',
                gap: 1,
                pt: 1.25,
                pb: { xs: 1, sm: 0 },
                borderTop: '1px solid',
                borderColor: 'divider',
              }}
            >
              <Button
                size={isMobile ? 'small' : 'medium'}
                onClick={handleCloseReturnForm}
                sx={{
                  color: '#f59e0b',
                  '&:hover': { background: 'rgba(245, 158, 11, 0.1)' },
                }}
              >
                Cancel
              </Button>
              <Button
                size={isMobile ? 'small' : 'medium'}
                onClick={handleSaveReturnInvoice}
                variant="contained"
                sx={{
                  flex: { xs: 1, sm: 'none' },
                  background: gradients.warning,
                  boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)',
                  '&:hover': { background: gradients.warningHover },
                  px: { xs: 2, sm: 4 },
                  py: { xs: 1, sm: 1.5 },
                }}
              >
                Save Return Invoice
              </Button>
            </Box>
          </>
        ) : (
          <>
            {/* Filters */}
            <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: 2 }}>
              <Grid size={{ xs: 6, sm: 4 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="From Date"
                  type="date"
                  value={filterStartDate}
                  onChange={(e) => { setFilterStartDate(e.target.value); setPage(1); }}
                  InputLabelProps={{ shrink: true }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': { borderColor: '#818cf8' },
                      '&.Mui-focused fieldset': { borderColor: '#6366f1', borderWidth: 2 },
                    },
                  }}
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="To Date"
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => { setFilterEndDate(e.target.value); setPage(1); }}
                  InputLabelProps={{ shrink: true }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': { borderColor: '#818cf8' },
                      '&.Mui-focused fieldset': { borderColor: '#6366f1', borderWidth: 2 },
                    },
                  }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Autocomplete
                  loading={false}
                  fullWidth
                  size="small"
                  options={filterPartySearchQuery ? filterPartySearchResults : parties}
                  getOptionLabel={(option) => option.partyName || ''}
                  isOptionEqualToValue={(option, value) => option?._id === value?._id}
                  value={parties.find((p) => p._id === filterPartyId) || null}
                  onChange={(e, newValue) => {
                    setFilterPartyId(newValue?._id || '');
                    setFilterPartySearchQuery('');
                    setPage(1);
                  }}
                  onInputChange={(event, newInputValue, reason) => {
                    if (reason === 'input') setFilterPartySearchQuery(newInputValue);
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Party"
                      InputLabelProps={{ shrink: true }}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          '&:hover fieldset': { borderColor: '#818cf8' },
                          '&.Mui-focused fieldset': { borderColor: '#6366f1', borderWidth: 2 },
                        },
                      }}
                    />
                  )}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Button
                  variant="outlined"
                  size={isMobile ? 'small' : 'medium'}
                  fullWidth={isMobile}
                  onClick={() => {
                    setFilterStartDate('');
                    setFilterEndDate('');
                    setFilterPartyId('');
                    setPage(1);
                  }}
                  sx={{
                    borderColor: '#6366f1',
                    color: '#6366f1',
                    '&:hover': { borderColor: '#4338ca', background: 'rgba(99, 102, 241, 0.1)' },
                  }}
                >
                  Reset Filters
                </Button>
              </Grid>
            </Grid>

          {/* Mobile: card list */}
          <Box sx={{ display: { xs: 'flex', sm: 'none' }, flexDirection: 'column', gap: 1, pb: 1.5 }}>
            {salesInvoices.length === 0 && (
              <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary', py: 3 }}>
                No sales invoices found
              </Typography>
            )}
            {salesInvoices.map((invoice, index) => {
              const totalGrossWeight = invoice.paggaIds?.reduce((total, item) => total + (parseFloat(item.weight) || 0), 0).toFixed(2) || '0.00';
              const totalFine = invoice.paggaIds?.reduce((total, item) => {
                const weight = parseFloat(item.weight) || 0;
                const touch = parseFloat(item.touch) || 0;
                const fine = weight * touch / 100;
                return total + roundOffFine(fine);
              }, 0).toFixed(2) || '0.00';
              return (
                <Box key={invoice._id || invoice.id || index} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 1.25 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: '0.9rem' }}>
                        {invoice.salesInvoiceNo || 'SINV-' + String(invoice._id).padStart(4, '0')}
                      </Typography>
                      <Typography variant="body2" sx={{ fontSize: '0.82rem', wordBreak: 'break-word' }}>
                        {invoice.partyId?.partyName || invoice.partyName || '-'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString('en-GB') : '-'}
                      </Typography>
                    </Box>
                    <Chip
                      label={invoice.isReturn ? 'Sales Return' : 'Sales'}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '0.68rem',
                        bgcolor: invoice.isReturn ? 'rgba(254, 243, 199, 0.15)' : 'rgba(219, 234, 254, 0.15)',
                        color: invoice.isReturn ? '#d97706' : '#1e40af',
                        fontWeight: 600,
                      }}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1, gap: 1 }}>
                    <Typography variant="caption">Items: <b>{invoice.paggaIds?.length || 0}</b></Typography>
                    <Typography variant="caption">Gross: <b>{totalGrossWeight} g</b></Typography>
                    <Typography variant="caption" sx={{ color: '#ec4899' }}>Fine: <b>{totalFine} g</b></Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
                    <IconButton size="small" onClick={() => handleViewSalesInvoice(invoice)} sx={{ color: '#6366f1' }}><VisibilityIcon fontSize="small" /></IconButton>
                    <IconButton size="small" onClick={() => handleEditSalesInvoice(invoice)} sx={{ color: '#ec4899' }}><EditIcon fontSize="small" /></IconButton>
                    <IconButton size="small" onClick={() => handlePrintSalesInvoice(invoice)} sx={{ color: '#10b981' }}><DownloadIcon fontSize="small" /></IconButton>
                    <IconButton size="small" onClick={() => handleShareWhatsApp(invoice, true)} sx={{ color: '#25D366' }}><WhatsAppIcon fontSize="small" /></IconButton>
                    <IconButton size="small" onClick={() => handleBluetoothPrintSalesInvoice(invoice)} sx={{ color: '#3b82f6' }}><PrintIcon fontSize="small" /></IconButton>
                  </Box>
                </Box>
              );
            })}
          </Box>

          <Box sx={{ flex: 1, overflow: 'auto', display: { xs: 'none', sm: 'block' } }}>
          <TableContainer component={Paper} elevation={1}>
            <Table stickyHeader sx={{ minWidth: { xs: 800, sm: '100%' } }}>
              <TableHead>
                <TableRow sx={{ background: gradients.primary }}>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Invoice No</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Party Name</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Date</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Type</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Total Items</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Gross Weight (g)</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Total Fine (g)</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600, width: '80px' }}>View</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600, width: '100px' }}>Action</TableCell>
                  {/* <TableCell sx={{ color: '#fff', fontWeight: 600, width: '80px' }}>USB</TableCell> */}
                </TableRow>
              </TableHead>
              <TableBody>
                {salesInvoices.map((invoice) => {
                  const totalGrossWeight = invoice.paggaIds?.reduce((total, item) => total + (parseFloat(item.weight) || 0), 0).toFixed(2);
                  const totalFine = invoice.paggaIds?.reduce((total, item) => {
                    const weight = parseFloat(item.weight) || 0;
                    const touch = parseFloat(item.touch) || 0;
                    const fine = weight * touch / 100;
                    return total + roundOffFine(fine);
                  }, 0).toFixed(2);
                  return (
                    <TableRow
                      key={invoice._id || invoice.id}
                    >
                      <TableCell sx={{ fontWeight: 600 }}>{invoice.salesInvoiceNo || 'SINV-' + String(invoice._id).padStart(4, '0')}</TableCell>
                      <TableCell>{invoice.partyId?.partyName || invoice.partyName || '-'}</TableCell>
                      <TableCell>{invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString('en-GB') : '-'}</TableCell>
                      <TableCell>
                        <Chip
                          label={invoice.isReturn ? 'Sales Return' : 'Sales'}
                          size="small"
                          sx={{
                            bgcolor: invoice.isReturn ? 'rgba(254, 243, 199, 0.15)' : 'rgba(219, 234, 254, 0.15)',
                            color: invoice.isReturn ? '#d97706' : '#1e40af',
                            fontWeight: 600,
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={invoice.paggaIds?.length || 0}
                          size="small"
                          sx={{
                            bgcolor: 'rgba(219, 234, 254, 0.15)',
                            color: '#1e40af',
                            fontWeight: 600,
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{totalGrossWeight} g</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#ec4899' }}>{totalFine} g</TableCell>
                      <TableCell>
                        <Tooltip title="View">
                          <IconButton
                            size="small"
                            onClick={() => handleViewSalesInvoice(invoice)}
                            sx={{ color: '#6366f1', '&:hover': { background: 'rgba(99, 102, 241, 0.1)' } }}
                          >
                            <VisibilityIcon />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                      <TableCell>
                        <Tooltip title="Send on WhatsApp">
                          <IconButton
                            size="small"
                            onClick={() => handleShareWhatsApp(invoice, true)}
                            sx={{ color: '#25D366', '&:hover': { background: 'rgba(37, 211, 102, 0.1)' } }}
                          >
                            <WhatsAppIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Download PDF">
                          <IconButton
                            size="small"
                            onClick={() => handlePrintSalesInvoice(invoice)}
                            sx={{ color: '#10b981', '&:hover': { background: 'rgba(16, 185, 129, 0.1)' } }}
                          >
                            <DownloadIcon />
                            
                          </IconButton>
                        </Tooltip>
                      {/* </TableCell>
                      <TableCell> */}
                        <Tooltip title="Print">
                          <IconButton
                            size="small"
                            onClick={() => handleBluetoothPrintSalesInvoice(invoice)}
                            sx={{ color: '#3b82f6', '&:hover': { background: 'rgba(59, 130, 246, 0.1)' } }}
                          >
                            <PrintIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Bluetooth Print (Xprinter)">
                          <IconButton
                            size="small"
                            onClick={() => handleXprinterBluetoothSalesInvoice(invoice)}
                            sx={{ color: '#0284c7', '&:hover': { background: 'rgba(2, 132, 199, 0.1)' } }}
                          >
                            <BluetoothIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      {/* </TableCell>
                      <TableCell> */}
                        <Tooltip title="Edit">
                          <IconButton
                            size="small"
                            onClick={() => handleEditSalesInvoice(invoice)}
                            sx={{ color: '#ec4899', '&:hover': { background: 'rgba(236, 72, 153, 0.1)' } }}
                          >
                            <EditIcon />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {salesInvoices.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        No sales invoices found
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
          </Box>

          {/* Pagination */}
          <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
            <Pagination
              count={totalPages}
              page={page}
              onChange={(e, value) => setPage(value)}
              color="primary"
              size={isMobile ? 'small' : 'medium'}
              siblingCount={isMobile ? 0 : 1}
              sx={{
                '& .MuiPaginationItem-root': {
                  fontWeight: 600,
                },
              }}
            />
          </Box>
          </>
        )}

        {/* View Sales Invoice Modal */}
        <Dialog
          open={viewModalOpen}
          onClose={handleCloseViewModal}
          maxWidth="md"
          fullWidth
          fullScreen={isMobile}
          sx={{ '& .MuiDialog-paper': { m: { xs: 0, sm: 2 } } }}
        >
          <DialogTitle
            sx={{
              background: gradients.primary,
              color: '#fff',
              fontWeight: 600,
              fontSize: { xs: '1.05rem', sm: '1.25rem' },
            }}
          >
            Sales Invoice Details
          </DialogTitle>
          <DialogContent sx={{ pt: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
            {selectedInvoice && (
              <Box>
                <Grid container spacing={{ xs: 1.5, sm: 2 }} sx={{ mb: { xs: 2, sm: 3 } }}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>Invoice No</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 600, fontSize: { xs: '0.95rem', sm: '1.25rem' }, wordBreak: 'break-word' }}>{selectedInvoice.salesInvoiceNo || 'SINV-' + String(selectedInvoice.id).padStart(4, '0')}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>Party Name</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 600, fontSize: { xs: '0.95rem', sm: '1.25rem' }, wordBreak: 'break-word' }}>{selectedInvoice.partyId?.partyName || selectedInvoice.partyName || '-'}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>Date</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 600, fontSize: { xs: '0.95rem', sm: '1.25rem' } }}>
                      {selectedInvoice.invoiceDate ? new Date(selectedInvoice.invoiceDate).toLocaleDateString('en-GB') : '-'}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>Total Items</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 600, fontSize: { xs: '0.95rem', sm: '1.25rem' } }}>{selectedInvoice.paggaIds?.length || 0}</Typography>
                  </Grid>
                </Grid>

                <Typography variant="h6" sx={{ mb: 1.5, fontWeight: 600, color: 'text.primary', fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                  Pagga Details
                </Typography>
                <TableContainer sx={{ overflowX: 'auto' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ background: gradients.primary }}>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sr No</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Pagga No</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Weight (g)</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Touch (%)</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Fine (g)</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {selectedInvoice.paggaIds?.map((item, index) => {
                        const weight = parseFloat(item.weight) || 0;
                        const touch = parseFloat(item.touch) || 0;
                        const fine = weight * touch / 100;
                        const roundedFine = roundOffFineFormatted(fine);
                        return (
                          <TableRow key={item.id || index}>
                            <TableCell sx={{ fontWeight: 600 }}>{index + 1}</TableCell>
                            <TableCell>{item.paggaNo}</TableCell>
                            <TableCell>{item.weight}</TableCell>
                            <TableCell>{item.touch}</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>{roundedFine}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>

                <Box sx={{ mt: { xs: 2, sm: 3 }, p: { xs: 1.5, sm: 2 }, background: 'rgba(99, 102, 241, 0.04)', borderRadius: 1 }}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>Total Gross Weight</Typography>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#6366f1', fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                        {selectedInvoice.paggaIds?.reduce((total, item) => total + (parseFloat(item.weight) || 0), 0).toFixed(2)} g
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>Total Fine</Typography>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#ec4899', fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                        {selectedInvoice.paggaIds?.reduce((total, item) => {
                          const weight = parseFloat(item.weight) || 0;
                          const touch = parseFloat(item.touch) || 0;
                          const fine = weight * touch / 100;
                          return total + roundOffFine(fine);
                        }, 0).toFixed(2)} g
                      </Typography>
                    </Grid>
                  </Grid>
                </Box>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: { xs: 1.5, sm: 3 }, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {selectedInvoice && (
                <>
                  <Button
                    variant="outlined"
                    size={isMobile ? 'small' : 'medium'}
                    startIcon={<WhatsAppIcon />}
                    onClick={() => handleShareWhatsApp(selectedInvoice, true)}
                    sx={{
                      color: '#25D366',
                      borderColor: '#25D366',
                      fontWeight: 600,
                      '&:hover': {
                        borderColor: '#128C7E',
                        background: 'rgba(37, 211, 102, 0.08)',
                      },
                    }}
                  >
                    {isMobile ? 'WhatsApp' : 'WhatsApp & PDF'}
                  </Button>
                  <Button
                    variant="outlined"
                    size={isMobile ? 'small' : 'medium'}
                    startIcon={<DownloadIcon />}
                    onClick={() => handlePrintSalesInvoice(selectedInvoice)}
                    sx={{
                      color: '#10b981',
                      borderColor: '#10b981',
                      fontWeight: 600,
                      '&:hover': {
                        borderColor: '#059669',
                        background: 'rgba(16, 185, 129, 0.08)',
                      },
                    }}
                  >
                    PDF
                  </Button>
                  <Button
                    variant="contained"
                    size={isMobile ? 'small' : 'medium'}
                    startIcon={<BluetoothIcon />}
                    onClick={() => handleXprinterBluetoothSalesInvoice(selectedInvoice)}
                    sx={{
                      bgcolor: '#0284c7',
                      fontWeight: 600,
                      '&:hover': { bgcolor: '#0369a1' },
                    }}
                  >
                    BT Print
                  </Button>
                </>
              )}
            </Box>
            <Button onClick={handleCloseViewModal} size={isMobile ? 'small' : 'medium'} sx={{ color: '#6366f1' }}>
              Close
            </Button>
          </DialogActions>
        </Dialog>

        {/* Edit Sales Invoice Modal */}
        <Dialog
          open={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          maxWidth="lg"
          fullWidth
          fullScreen={isMobile}
          sx={{ '& .MuiDialog-paper': { m: { xs: 0, sm: 2 } } }}
        >
          <DialogTitle sx={{ background: gradients.primary, color: '#fff', fontWeight: 600, fontSize: { xs: '1.05rem', sm: '1.25rem' } }}>
            Edit Sales Invoice
          </DialogTitle>
          <DialogContent sx={{ px: { xs: 1.5, sm: 3 }, pt: { xs: 2, sm: 3 } }}>
            <Stack spacing={2} sx={{ mt: 1, mb: 2 }}>
              <Autocomplete
                loading={false}
                fullWidth
                sx={{ minWidth: { md: '200px' } }}
                size="small"
                options={editPartySearchQuery ? editPartySearchResults : parties}
                getOptionLabel={(option) => option.partyName || ''}
                isOptionEqualToValue={(option, value) => option?._id === value?._id}
                value={
                  editPartyId ? (
                    (editPartySearchQuery ? editPartySearchResults : parties).find((p) => p._id === editPartyId) ||
                    (editingInvoice?.partyId && (editingInvoice.partyId._id || editingInvoice.partyId) === editPartyId ? { _id: editPartyId, partyName: editingInvoice.partyId.partyName || '' } : null)
                  ) : null
                }
                onChange={(e, newValue) => {
                  setEditPartyId(newValue?._id || '');
                  setEditPartySearchQuery('');
                }}
                onInputChange={(event, newInputValue, reason) => {
                  if (reason === 'input') {
                    setEditPartySearchQuery(newInputValue);
                  }
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Party"
                    required
                    InputLabelProps={{ shrink: true }}
                  />
                )}
              />
              <TextField
                fullWidth
                size="small"
                label="Date"
                type="date"
                value={editInvoiceDate}
                onChange={(e) => setEditInvoiceDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Stack>

            <Typography variant="h6" sx={{ mb: 1.5, fontWeight: 600, color: 'text.primary', fontSize: { xs: '1rem', sm: '1.25rem' } }}>
              Current Pagga ({editCurrentPagga.length})
            </Typography>

            {isMobile ? (
              <Stack spacing={1} sx={{ mb: 3 }}>
                {editCurrentPagga.map((pagga, index) => {
                  const weight = parseFloat(pagga.weight) || 0;
                  const touch = parseFloat(pagga.touch) || 0;
                  const roundedFine = roundOffFineFormatted(weight * touch / 100);
                  return (
                    <Card key={pagga._id} variant="outlined" sx={{ borderRadius: 2 }}>
                      <CardContent sx={{ p: 1.25, '&:last-child': { pb: 1.25 } }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="subtitle2" fontWeight={700}>
                            #{index + 1} • Pagga {pagga.paggaNo}
                          </Typography>
                          <IconButton
                            size="small"
                            onClick={() => handleInitiateRemovePagga(pagga)}
                            sx={{ color: '#ef4444' }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                          <Typography variant="caption" color="text.secondary">Wt: <b>{pagga.weight} g</b></Typography>
                          <Typography variant="caption" color="text.secondary">Touch: <b>{pagga.touch}%</b></Typography>
                          <Typography variant="caption" sx={{ color: '#ec4899' }}>Fine: <b>{roundedFine} g</b></Typography>
                        </Box>
                      </CardContent>
                    </Card>
                  );
                })}
                {editCurrentPagga.length === 0 && (
                  <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary', py: 2 }}>
                    No pagga in this invoice
                  </Typography>
                )}
              </Stack>
            ) : (
            <TableContainer sx={{ mb: 4, overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ background: gradients.primary }}>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sr No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Pagga No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Weight (g)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Touch (%)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Fine (g)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, width: '80px' }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {editCurrentPagga.map((pagga, index) => {
                    const weight = parseFloat(pagga.weight) || 0;
                    const touch = parseFloat(pagga.touch) || 0;
                    const fine = weight * touch / 100;
                    const roundedFine = roundOffFineFormatted(fine);
                    return (
                      <TableRow
                        key={pagga._id}
                      >
                        <TableCell sx={{ fontWeight: 600 }}>{index + 1}</TableCell>
                        <TableCell>{pagga.paggaNo}</TableCell>
                        <TableCell>{pagga.weight}</TableCell>
                        <TableCell>{pagga.touch}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{roundedFine}</TableCell>
                        <TableCell>
                          <Tooltip title="Remove Pagga from Invoice">
                            <IconButton
                              size="small"
                              onClick={() => handleInitiateRemovePagga(pagga)}
                              sx={{ color: '#ef4444', '&:hover': { background: 'rgba(239, 68, 68, 0.1)' } }}
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {editCurrentPagga.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          No pagga in this invoice
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            )}

            <Typography variant="h6" sx={{ mb: 1.5, fontWeight: 600, color: 'text.primary', fontSize: { xs: '1rem', sm: '1.25rem' } }}>
              Available Pagga to Add
            </Typography>

            {isMobile ? (
              <Stack spacing={1}>
                {editAvailablePagga
                  .filter(pagga => !editCurrentPagga.some(current => current._id === pagga._id))
                  .map((pagga, index) => {
                    const weight = parseFloat(pagga.weight) || 0;
                    const touch = parseFloat(pagga.touch) || 0;
                    const roundedFine = roundOffFineFormatted(weight * touch / 100);
                    return (
                      <Card key={pagga._id} variant="outlined" sx={{ borderRadius: 2 }}>
                        <CardContent sx={{ p: 1.25, '&:last-child': { pb: 1.25 } }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="subtitle2" fontWeight={700}>
                              #{index + 1} • Pagga {pagga.paggaNo}
                            </Typography>
                            <IconButton
                              size="small"
                              onClick={() => handleAddEditPagga(pagga)}
                              sx={{ color: '#10b981' }}
                            >
                              <AddIcon fontSize="small" />
                            </IconButton>
                          </Box>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                            <Typography variant="caption" color="text.secondary">Wt: <b>{pagga.weight} g</b></Typography>
                            <Typography variant="caption" color="text.secondary">Touch: <b>{pagga.touch}%</b></Typography>
                            <Typography variant="caption" sx={{ color: '#ec4899' }}>Fine: <b>{roundedFine} g</b></Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    );
                  })}
                {editAvailablePagga.filter(pagga => !editCurrentPagga.some(current => current._id === pagga._id)).length === 0 && (
                  <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary', py: 2 }}>
                    No available pagga to add
                  </Typography>
                )}
              </Stack>
            ) : (
            <TableContainer sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ background: gradients.successDark }}>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sr No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Pagga No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Weight (g)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Touch (%)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Fine (g)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, width: '80px' }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {editAvailablePagga
                    .filter(pagga => !editCurrentPagga.some(current => current._id === pagga._id))
                    .map((pagga, index) => {
                    const weight = parseFloat(pagga.weight) || 0;
                    const touch = parseFloat(pagga.touch) || 0;
                    const fine = weight * touch / 100;
                    const roundedFine = roundOffFineFormatted(fine);
                    return (
                      <TableRow
                        key={pagga._id}
                      >
                        <TableCell sx={{ fontWeight: 600 }}>{index + 1}</TableCell>
                        <TableCell>{pagga.paggaNo}</TableCell>
                        <TableCell>{pagga.weight}</TableCell>
                        <TableCell>{pagga.touch}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{roundedFine}</TableCell>
                        <TableCell>
                          <IconButton
                            size="small"
                            onClick={() => handleAddEditPagga(pagga)}
                            sx={{ color: '#10b981', '&:hover': { background: 'rgba(16, 185, 129, 0.1)' } }}
                          >
                            <AddIcon />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {editAvailablePagga.filter(pagga => !editCurrentPagga.some(current => current._id === pagga._id)).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          No available pagga to add
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            )}
          </DialogContent>
          <DialogActions sx={{ p: { xs: 1.5, sm: 3 }, gap: 1 }}>
            <Button onClick={() => setEditModalOpen(false)} size={isMobile ? 'small' : 'medium'} sx={{ color: '#6366f1' }}>
              Cancel
            </Button>
            <Button
              onClick={handleUpdateSalesInvoice}
              variant="contained"
              size={isMobile ? 'small' : 'medium'}
              sx={{
                flex: { xs: 1, sm: 'none' },
                background: gradients.primary,
                '&:hover': {
                  background: gradients.primaryHover,
                },
              }}
            >
              Update
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Pagga Confirmation Dialog */}
        <Dialog
          open={deletePaggaConfirmOpen}
          onClose={handleCancelRemovePagga}
          maxWidth="xs"
          fullWidth
          sx={{ '& .MuiDialog-paper': { borderRadius: 2, overflow: 'hidden' } }}
        >
          <DialogTitle
            sx={{
              background: gradients.danger,
              color: '#fff',
              fontWeight: 600,
              py: 1.5,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <DeleteIcon /> Confirm Pagga Removal
          </DialogTitle>
          <DialogContent sx={{ pt: 3, pb: 2 }}>
            {paggaToDelete && (
              <Stack spacing={2} sx={{ mt: 1 }}>
                <Typography variant="body1" sx={{ color: 'text.primary', fontWeight: 500 }}>
                  Kya aap is pagga ko invoice se hatana chahte hain?
                </Typography>

                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: 'rgba(239, 68, 68, 0.05)',
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                  }}
                >
                  <Grid container spacing={1.5}>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="caption" color="text.secondary">Pagga No</Typography>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#ef4444' }}>
                        #{paggaToDelete.paggaNo}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="caption" color="text.secondary">Gross Weight</Typography>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {paggaToDelete.weight} g
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="caption" color="text.secondary">Touch</Typography>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {paggaToDelete.touch} %
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="caption" color="text.secondary">Fine</Typography>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#ec4899' }}>
                        {roundOffFineFormatted((parseFloat(paggaToDelete.weight) || 0) * (parseFloat(paggaToDelete.touch) || 0) / 100)} g
                      </Typography>
                    </Grid>
                  </Grid>
                </Box>

                <Alert severity="warning" sx={{ py: 0.5, fontSize: '0.8rem' }}>
                  Yeh pagga invoice se hatkar dobara available stock me aa jayega.
                </Alert>
              </Stack>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1, justifyContent: 'flex-end', gap: 1 }}>
            <Button
              onClick={handleCancelRemovePagga}
              variant="outlined"
              sx={{ color: 'text.secondary', borderColor: 'divider' }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmRemovePagga}
              variant="contained"
              color="error"
              startIcon={<DeleteIcon />}
              sx={{ fontWeight: 600 }}
            >
              Yes, Remove Pagga
            </Button>
          </DialogActions>
        </Dialog>

      {/* Return Invoice Modal */}
      <Dialog open={returnModalOpen} onClose={handleCloseReturnModal} maxWidth="lg" fullWidth fullScreen={isMobile} sx={{ '& .MuiDialog-paper': { m: { xs: 0, sm: 2 } } }}>
        <DialogTitle
          sx={{
            background: gradients.warning,
            color: '#fff',
            fontWeight: 600,
            fontSize: { xs: '1.05rem', sm: '1.25rem' },
          }}
        >
          Return Invoice
        </DialogTitle>
        <DialogContent sx={{ pt: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Box
              sx={{
                p: { xs: 1.5, sm: 2 },
                background: gradients.warningRowHover,
                border: '1px solid #fbbf24',
                borderRadius: 2
              }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, color: '#92400e' }}>
                Original Invoice Information
              </Typography>
              <Grid container spacing={{ xs: 1, sm: 2 }}>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Invoice No: <strong>{returnInvoice?.salesInvoiceNo || 'SINV-' + String(returnInvoice?._id).padStart(4, '0')}</strong>
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Date: <strong>{returnInvoice?.invoiceDate ? new Date(returnInvoice.invoiceDate).toLocaleDateString('en-GB') : 'N/A'}</strong>
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Party: <strong>{returnInvoice?.partyId?.partyName || returnInvoice?.partyName || '-'}</strong>
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Total Items: <strong>{returnInvoice?.paggaIds?.length || 0}</strong>
                  </Typography>
                </Grid>
              </Grid>
            </Box>

            <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary', fontSize: { xs: '1rem', sm: '1.25rem' } }}>
              Return Items
            </Typography>
            {isMobile ? (
              <Stack spacing={1}>
                {returnItems.map((item, index) => {
                  const originalFine = item.weight * item.touch / 100;
                  const returnFine = item.returnQuantity * item.returnTouch / 100;
                  return (
                    <Card key={index} variant="outlined" sx={{ borderRadius: 2 }}>
                      <CardContent sx={{ p: 1.25, '&:last-child': { pb: 1.25 } }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                          <Typography variant="subtitle2" fontWeight={700}>
                            #{index + 1} • Pagga {item.paggaNo}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Orig: <b>{item.weight}g</b> ({item.touch}%) = <b>{roundOffFineFormatted(originalFine)}g</b>
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
                          <TextField
                            type="number"
                            size="small"
                            label="Return Wt (g)"
                            value={item.returnQuantity}
                            onChange={(e) => handleReturnQuantityChange(index, parseFloat(e.target.value) || 0)}
                            inputProps={{ min: 0, max: item.weight, step: 0.01 }}
                            sx={{ flex: 1 }}
                          />
                          <Box sx={{ textAlign: 'right' }}>
                            <Typography variant="caption" color="text.secondary" display="block">Return Fine</Typography>
                            <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#ec4899' }}>
                              {roundOffFineFormatted(returnFine)} g
                            </Typography>
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  );
                })}
                {returnItems.length === 0 && (
                  <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary', py: 3 }}>
                    No items to return
                  </Typography>
                )}
              </Stack>
            ) : (
            <TableContainer component={Paper} elevation={1} sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ background: gradients.warning }}>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sr No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Pagga No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Original Weight (g)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Touch (%)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Original Fine (g)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Return Weight (g)</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Return Fine (g)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {returnItems.map((item, index) => {
                    const originalFine = item.weight * item.touch / 100;
                    const returnFine = item.returnQuantity * item.returnTouch / 100;
                    return (
                      <TableRow
                        key={index}
                        sx={{
                          '&:hover': {
                            background: gradients.warningRowHover,
                          },
                        }}
                      >
                        <TableCell sx={{ fontWeight: 600 }}>{index + 1}</TableCell>
                        <TableCell>{item.paggaNo}</TableCell>
                        <TableCell>{item.weight}</TableCell>
                        <TableCell>{item.touch}</TableCell>
                        <TableCell>{roundOffFineFormatted(originalFine)}</TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            size="small"
                            value={item.returnQuantity}
                            onChange={(e) => handleReturnQuantityChange(index, parseFloat(e.target.value) || 0)}
                            inputProps={{ min: 0, max: item.weight, step: 0.01 }}
                            sx={{ width: 100 }}
                          />
                        </TableCell>
                        <TableCell>{roundOffFineFormatted(returnFine)}</TableCell>
                      </TableRow>
                    );
                  })}
                  {returnItems.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          No items to return
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: { xs: 1.5, sm: 3 }, gap: 1 }}>
          <Button onClick={handleCloseReturnModal} size={isMobile ? 'small' : 'medium'} sx={{ color: '#6366f1' }}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveReturnInvoice}
            variant="contained"
            size={isMobile ? 'small' : 'medium'}
            sx={{
              flex: { xs: 1, sm: 'none' },
              background: gradients.warning,
              boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)',
              '&:hover': {
                background: gradients.warningHover,
              },
            }}
          >
            Create Return Invoice
          </Button>
        </DialogActions>
      </Dialog>
      </Paper>

      {/* Excess Fine Modal */}
      <Dialog open={excessFineModalOpen} onClose={handleCloseExcessFineModal} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { m: { xs: 1, sm: 2 } } }}>
        <DialogTitle sx={{ fontWeight: 700, color: '#6366f1', fontSize: { xs: '1.05rem', sm: '1.25rem' } }}>Bhav Cut ya Bina Bhav Fine Leni</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Box sx={{ p: 1.5, bgcolor: 'rgba(239, 68, 68, 0.08)', borderRadius: 1.5, border: '1px solid rgba(239, 68, 68, 0.2)' }}>
              <Typography variant="body2" sx={{ color: '#b91c1c', fontWeight: 600 }}>
                Invoice fine exceeds remaining sales fine by <strong>{excessFine.toFixed(2)}g</strong>
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}>
                Aap chahein toh abhi bhav kaat sakte hain, ya bina bhav kate fine ko party se leni baaki rakh sakte hain (bhav baad me bhi kaat sakte hain).
              </Typography>
            </Box>
            <TextField
              fullWidth
              label="Excess Fine (g)"
              type="number"
              value={excessWeight}
              disabled
              size="small"
            />
            <TextField
              fullWidth
              label="Rate (₹) - Only if cutting bhav now"
              type="text"
              placeholder="Enter rate to cut bhav"
              value={formatRate(excessRate)}
              onChange={(e) => handleExcessRateChange(e.target.value)}
              size="small"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: { xs: 1.5, sm: 2 }, gap: 1, flexDirection: { xs: 'column-reverse', sm: 'row' }, alignItems: { xs: 'stretch', sm: 'center' }, flexWrap: 'wrap' }}>
          <Button onClick={handleCloseExcessFineModal} color="inherit" fullWidth={isMobile} size={isMobile ? 'small' : 'medium'}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveFullCloseFromModal}
            variant="outlined"
            color="success"
            fullWidth={isMobile}
            size={isMobile ? 'small' : 'medium'}
            sx={{ fontWeight: 700, borderColor: '#10b981', color: '#059669', '&:hover': { bgcolor: '#ecfdf5' }, ml: { xs: '0 !important', sm: 1 } }}
          >
            🔒 सौदा पूरा क्लोज करें
          </Button>
          <Button
            onClick={handleSaveWithoutBhavcut}
            variant="outlined"
            color="primary"
            fullWidth={isMobile}
            size={isMobile ? 'small' : 'medium'}
            sx={{ fontWeight: 600, ml: { xs: '0 !important', sm: 1 } }}
          >
            Bina Bhav Fine Leni Rakhein
          </Button>
          <Button
            onClick={handleExcessFineSubmit}
            variant="contained"
            fullWidth={isMobile}
            size={isMobile ? 'small' : 'medium'}
            sx={{
              background: gradients.primary,
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)',
              '&:hover': {
                background: gradients.primaryHover,
              },
              fontWeight: 600,
              ml: { xs: '0 !important', sm: 1 },
            }}
          >
            Bhav Kaatein & Save
          </Button>
        </DialogActions>
      </Dialog>
      <SaveConfirmDialog
        open={Boolean(confirmSaveState)}
        title={confirmSaveState?.type === 'update' ? 'Confirm Update Sales Invoice' : 'Confirm Save Sales Invoice'}
        confirmText={confirmSaveState?.type === 'update' ? 'Confirm & Update' : 'Confirm & Save'}
        loading={savingSalesInvoice}
        onClose={() => setConfirmSaveState(null)}
        onConfirm={executeConfirmedSalesInvoiceSave}
        rows={confirmSaveState ? [
          confirmSaveState.summary.invoiceNo ? { label: 'Invoice No', value: confirmSaveState.summary.invoiceNo } : null,
          { label: 'Party', value: confirmSaveState.summary.partyName },
          { label: 'Date', value: confirmSaveState.summary.invoiceDate ? new Date(confirmSaveState.summary.invoiceDate).toLocaleDateString('en-GB') : '-' },
          { label: 'Selected Paggas', value: String(confirmSaveState.summary.paggaCount) },
          { label: 'Total Weight', value: `${Number(confirmSaveState.summary.totalWeight || 0).toFixed(2)} g` },
          { label: 'Total Fine', value: `${Number(confirmSaveState.summary.totalFine || 0).toFixed(2)} g`, highlight: true },
          confirmSaveState.summary.isFullCloseSauda ? { label: 'Full Close Sauda', value: 'Yes' } : null,
        ] : []}
      />
    </Container>
  );
};

export default SalesInvoice;

// Add thermal printer styles
const thermalStyle = document.createElement('style');
thermalStyle.textContent = `
  @media print {
    @page {
      size: 80mm auto;
      margin: 2mm;
    }

    body {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      margin: 0;
      padding: 0;
    }

    .MuiContainer-root {
      max-width: 80mm !important;
      padding: 0 !important;
      margin: 0 !important;
    }

    /* Hide elements that shouldn't be printed */
    button, .MuiButton-root, .MuiIconButton-root, .MuiTabs-root, .MuiPagination-root,
    .MuiAutocomplete-root, .MuiTextField-root, .MuiFormControl-root,
    .no-print, .MuiDialog-root {
      display: none !important;
    }

    /* Table print styles */
    table {
      width: 100% !important;
      font-size: 14pt !important;
      border-collapse: collapse !important;
    }

    thead {
      display: table-header-group;
    }

    th {
      font-size: 15pt !important;
      padding: 2px !important;
      border-bottom: 1px solid #000 !important;
      background: #f0f0f0 !important;
    }

    td {
      padding: 2px !important;
      border-bottom: 1px solid #ccc !important;
      font-size: 14pt !important;
    }

    tr {
      page-break-inside: avoid;
    }

    /* Typography */
    h1, h2, h3, h4, h5, h6 {
      margin: 2px 0 !important;
      font-size: 16pt !important;
    }

    p, span, div {
      font-size: 14pt !important;
    }
  }
`;
document.head.appendChild(thermalStyle);
