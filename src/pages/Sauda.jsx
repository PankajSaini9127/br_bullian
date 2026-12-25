import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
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
  Checkbox,
  Radio,
  RadioGroup,
  FormControlLabel,
  Pagination,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ShoppingCart as ShoppingCartIcon,
  Sell as SellIcon,
  Person as PersonIcon,
  CalendarToday as CalendarIcon,
  Scale as QuantityIcon,
  AttachMoney as RateIcon,
  Payments as AmountIcon,
  Close as CloseIcon,
  Check as CheckIcon,
  Print as PrintIcon,
  WhatsApp as WhatsAppIcon,
  Bluetooth as BluetoothIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { printSaudaEscPos } from '../utils/bluetoothPrinter';
import 'react-toastify/dist/ReactToastify.css';
import partyService from '../services/partyService';
import saudaService from '../services/saudaService';
import metalPaltaService from '../services/metalPaltaService';
import whatsappService from '../services/whatsappService';
import { sendSaudaWhatsAppWithFallback } from '../utils/whatsappHelper';
import { gradients } from '../theme';
import SaveConfirmDialog from '../components/SaveConfirmDialog';

const Sauda = () => {
  const [saudaList, setSaudaList] = useState([]);
  const [parties, setParties] = useState([]);
  const [partySearchQuery, setPartySearchQuery] = useState('');
  const [partySearchResults, setPartySearchResults] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSauda, setEditingSauda] = useState(null);
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
  const [saudaToDelete, setSaudaToDelete] = useState(null);
  const [tabValue, setTabValue] = useState('purchase');
  const [searchPartyId, setSearchPartyId] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;
  const [formData, setFormData] = useState({
    partyName: '',
    partyId: '',
    saudaDate: new Date().toISOString().split('T')[0],
    quantity: '',
    rate: '',
    saudaType: 'purchase',
    saudaCategory: 'chorsa-999',
    isCrossCut: false,
    deliveredQuantity: '',
    selectedSourceSaudaIds: [],
  });

  const [oppositePendingSaudas, setOppositePendingSaudas] = useState([]);
  const [loadingOppositeSaudas, setLoadingOppositeSaudas] = useState(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [savingSauda, setSavingSauda] = useState(false);

  // Edit mode: pending qty of the sauda being edited (qty - delivered - pehle ka cross)
  const editPrevCross = Number(editingSauda?.crossQuantity) || 0;
  const editPendingQty = editingSauda
    ? Math.max(0, Math.round(((parseFloat(formData.quantity) || 0) - (parseFloat(formData.deliveredQuantity) || 0) - editPrevCross) * 100) / 100)
    : 0;
  const canCrossCutEdit = !!editingSauda &&
    ['pending', 'partial', 'cross'].includes(editingSauda.status || 'pending') &&
    editPendingQty > 0;

  // Fetch pending opposite saudas when partyId, saudaType or saudaCategory changes
  useEffect(() => {
    const fetchOpposite = async () => {
      if (!modalOpen || !formData.partyId) {
        setOppositePendingSaudas([]);
        return;
      }
      setLoadingOppositeSaudas(true);
      try {
        const res = await saudaService.getOppositePendingSaudas(
          formData.partyId,
          formData.saudaType,
          formData.saudaCategory
        );
        setOppositePendingSaudas(res || []);
      } catch (err) {
        console.error('Failed to fetch opposite pending saudas:', err);
        setOppositePendingSaudas([]);
      } finally {
        setLoadingOppositeSaudas(false);
      }
    };

    fetchOpposite();
  }, [modalOpen, formData.partyId, formData.saudaType, formData.saudaCategory]);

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
    fetchSaudaList();
  }, [tabValue, searchPartyId, filterStatus, filterStartDate, filterEndDate, page]);

  const fetchSaudaList = async () => {
    try {
      const filters = {};
      filters.type = tabValue;
      if (searchPartyId) filters.partyId = searchPartyId;
      if (filterStatus && filterStatus !== 'all') filters.status = filterStatus;
      if (filterStartDate) filters.startDate = filterStartDate;
      if (filterEndDate) filters.endDate = filterEndDate;
      filters.page = page;
      filters.limit = limit;

      const response = await saudaService.getSaudaList(tabValue, filters);
      if (response || response?.saudas) {
        setSaudaList(response?.saudas || []);
        setTotalPages(response?.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching sauda list:', error);
      toast.error('Failed to fetch sauda list');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    // Calculate total amount when quantity or rate changes
    if (name === 'quantity' || name === 'rate') {
      setFormData((prev) => {
        const qty = name === 'quantity' ? value : prev.quantity;
        const rt = name === 'rate' ? value : prev.rate;
        const newData = { ...prev, [name]: value };

        const qtyNum = qty ? parseFloat(qty) : 0;
        const rtNum = rt ? parseFloat(rt) : 0;
        if (!isNaN(qtyNum) && !isNaN(rtNum)) {
          newData.amount = (qtyNum * (rtNum / 1000)).toFixed(1);
        }
        return newData;
      });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleOpenModal = () => {
    setModalOpen(true);
    setEditingSauda(null);
    setFormData({
      partyName: '',
      partyId: '',
      saudaDate: new Date().toISOString().split('T')[0],
      quantity: '',
      rate: '',
      amount: '',
      saudaType: tabValue,
      saudaCategory: 'chorsa-999',
      deliveredQuantity: '',
      isCrossCut: false,
      selectedSourceSaudaIds: [],
    });
  };

  const handleEditSauda = (sauda) => {
    const resolvedPartyId = sauda.partyId?._id || (typeof sauda.partyId === 'string' ? sauda.partyId : '');
    const resolvedPartyName =
      sauda.partyId?.partyName ||
      sauda.partyName ||
      parties.find((p) => p._id === resolvedPartyId)?.partyName ||
      '';

    let formattedDate = '';
    if (sauda.saudaDate) {
      const parsedDate = new Date(sauda.saudaDate);
      formattedDate = !isNaN(parsedDate.getTime())
        ? parsedDate.toISOString().split('T')[0]
        : String(sauda.saudaDate).split('T')[0];
    }

    const qtyNum = parseFloat(sauda.quantity);
    const rateNum = parseFloat(sauda.rate);
    const computedAmount =
      sauda.totalAmount !== undefined && sauda.totalAmount !== null && sauda.totalAmount !== ''
        ? sauda.totalAmount
        : !isNaN(qtyNum) && !isNaN(rateNum)
          ? (qtyNum * (rateNum / 1000)).toFixed(1)
          : '';

    setPartySearchQuery('');
    setEditingSauda(sauda);
    setFormData({
      partyName: resolvedPartyName,
      partyId: resolvedPartyId,
      saudaDate: formattedDate,
      quantity: sauda.quantity ?? '',
      rate: sauda.rate ?? '',
      amount: computedAmount,
      saudaType: sauda.saudaType || sauda.type || tabValue,
      saudaCategory: sauda.saudaCategory || 'kachi',
      deliveredQuantity: sauda.delivered ?? sauda.deliveredQuantity ?? '',
      isCrossCut: false,
      crossQuantity: '',
      selectedSourceSaudaIds: [],
    });
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingSauda(null);
    setFormData({
      partyName: '',
      partyId: '',
      saudaDate: new Date().toISOString().split('T')[0],
      quantity: '',
      rate: '',
      amount: '',
      saudaType: 'purchase',
      saudaCategory: 'chorsa-999',
      deliveredQuantity: '',
      isCrossCut: false,
      selectedSourceSaudaIds: [],
    });
  };

  const handleSaveSauda = () => {
    if (!formData.partyId || !formData.saudaDate || !formData.quantity || formData.rate === '' || formData.rate === undefined || formData.rate === null) {
      toast.error('Please fill all required fields');
      return;
    }

    if (editingSauda && formData.isCrossCut) {
      const crossQtyNum = formData.crossQuantity === '' ? null : parseFloat(formData.crossQuantity);
      if (crossQtyNum !== null && (isNaN(crossQtyNum) || crossQtyNum <= 0 || crossQtyNum > editPendingQty)) {
        toast.error(`Cross qty 0 se zyada aur ${editPendingQty}g tak honi chahiye`);
        return;
      }
    }

    setConfirmSaveOpen(true);
  };

  const executeSaveSauda = async () => {
    const qty = parseFloat(formData.quantity) || 0;
    const rt = parseFloat(formData.rate) || 0;
    const totalAmount = (qty * (rt / 1000)).toFixed(1);

    const saudaData = {
      partyName: formData.partyName,
      partyId: formData.partyId,
      saudaDate: formData.saudaDate,
      quantity: formData.quantity,
      rate: formData.rate,
      totalAmount,
      saudaType: formData.saudaType,
      saudaCategory: formData.saudaCategory,
      delivered: formData.deliveredQuantity,
      isCrossCut: formData.isCrossCut,
      selectedSourceSaudaIds: formData.isCrossCut ? formData.selectedSourceSaudaIds : [],
    };

    setSavingSauda(true);
    try {
      if (editingSauda) {
        await saudaService.updateSauda(editingSauda._id, saudaData);
        if (formData.isCrossCut) {
          const cr = await saudaService.crossCutSauda(editingSauda._id, {
            selectedSourceSaudaIds: formData.selectedSourceSaudaIds,
            quantity: formData.crossQuantity === '' ? undefined : formData.crossQuantity,
          });
          const cc = cr?.data?.crosscut;
          toast.success(cc
            ? `Pending qty cross ho gayi (${cc.quantity}g): ${cc.creditDebitType === 'credit' ? 'Credit' : 'Debit'} ₹${Number(cc.amount).toLocaleString('en-IN')}`
            : 'Cross cut ho gaya');
        } else {
          toast.success('Sauda updated successfully');
        }
      } else {
        const response = await saudaService.addSauda(saudaData);
        setSaudaList([...saudaList, response]);
        toast.success('Sauda added successfully');
      }
      setConfirmSaveOpen(false);
      handleCloseModal();
      fetchSaudaList();
    } catch (error) {
      console.error('Error saving sauda:', error);
      toast.error(error?.response?.data?.message || 'Failed to save sauda');
      setConfirmSaveOpen(false);
      fetchSaudaList();
    } finally {
      setSavingSauda(false);
    }
  };

  const handleCrossCutCheckboxChange = (e) => {
    const isChecked = e.target.checked;
    setFormData(prev => ({ ...prev, isCrossCut: isChecked, crossQuantity: '', selectedSourceSaudaIds: [] }));
  };

  const handleDeleteSauda = (sauda) => {
    const delivered = parseFloat(sauda.delivered) || 0;
    const crossQty = parseFloat(sauda.crossQuantity) || 0;

    if (sauda.status === 'delivered' || delivered > 0) {
      toast.error('डिलीवर या आंशिक डिलीवर हो चुका सौदा डिलीट नहीं किया जा सकता!');
      return;
    }

    if (crossQty > 0) {
      toast.error('क्रॉस कटिंग में शामिल सौदा डिलीट नहीं किया जा सकता!');
      return;
    }

    setSaudaToDelete(sauda);
    setDeleteConfirmationOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!saudaToDelete) return;

    try {
      await saudaService.deleteSauda(saudaToDelete._id || saudaToDelete.id);
      setSaudaList(saudaList.filter((s) => s._id !== saudaToDelete._id && s.id !== saudaToDelete.id));
      toast.success('Sauda deleted successfully');
      setDeleteConfirmationOpen(false);
      setSaudaToDelete(null);
    } catch (error) {
      console.error('Error deleting sauda:', error);
      toast.error(error.response?.data?.message || 'Failed to delete sauda');
    }
  };

  const handleCancelDelete = () => {
    setDeleteConfirmationOpen(false);
    setSaudaToDelete(null);
  };

  const handleShareWhatsApp = async (sauda) => {
    const contactNo = sauda.partyId?.contactNo;
    if (!contactNo) {
      toast.error('इस पार्टी का मोबाइल नंबर उपलब्ध नहीं है!');
      return;
    }

    const partyName = sauda.partyId?.partyName || sauda.partyName || '-';
    await sendSaudaWhatsAppWithFallback({
      saudaId: sauda._id || sauda.id,
      metal: 'silver',
      phone: contactNo,
      partyName,
      saudaNo: sauda.saudaNo || '-',
      saudaType: sauda.saudaType,
      category: sauda.saudaCategory,
      quantity: sauda.quantity,
      rate: sauda.rate,
      date: sauda.saudaDate,
      isGold: false,
      isBhavCut: sauda.isBhavCut
    });
  };

  const handleBluetoothPrintSauda = async (sauda) => {
    const toastId = toast.loading('Connecting Xprinter Bluetooth...');
    try {
      await printSaudaEscPos(sauda);
      toast.dismiss(toastId);
      toast.success('Sauda printed via Xprinter Bluetooth!');
    } catch (error) {
      toast.dismiss(toastId);
      if (error?.name !== 'NotFoundError') {
        toast.error('Bluetooth print failed: ' + (error.message || 'Printer not connected'));
      }
    }
  };

  const handlePrintSauda = (sauda) => {
    let htmlContent = `
      <html>
      <head>
        <title>Sauda Print</title>
        <style>
          body { font-family: Arial, sans-serif; font-size: 14px; padding: 30px; }
          h1 { text-align: center; margin-bottom: 20px; }
          .header { margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 15px; }
          .details { margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
          th { background-color: #f2f2f2; font-weight: bold; }
          .label { font-weight: bold; color: #333; }
          .value { color: #666; }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <h1>SAUDA DETAILS</h1>
        <div class="header">
          <p><strong>Sauda Type:</strong> ${sauda.saudaType === 'purchase' ? 'Purchase' : 'Sales'}</p>
          <p><strong>Party Name:</strong> ${sauda.partyId?.partyName || sauda.partyName || '-'}</p>
          <p><strong>Sauda Date:</strong> ${formatDate(sauda.saudaDate)}</p>
        </div>

        <div class="details">
          <table>
            <tr>
              <td class="label">Sauda No</td>
              <td class="value">${sauda.saudaNo || sauda._id || '-'}</td>
            </tr>
            <tr>
              <td class="label">Quantity</td>
              <td class="value">${sauda.quantity} g</td>
            </tr>
            <tr>
              <td class="label">Rate</td>
              <td class="value">₹${parseFloat(sauda.rate).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td class="label">Total Amount</td>
              <td class="value">₹${((parseFloat(sauda.quantity) || 0) * (parseFloat(sauda.rate) || 0) / 1000).toFixed(1)}</td>
            </tr>
            <tr>
              <td class="label">Status</td>
              <td class="value">${sauda.status || 'Pending'}</td>
            </tr>
            <tr>
              <td class="label">Delivered Quantity</td>
              <td class="value">${sauda.delivered || sauda.deliveredQuantity || 0} g</td>
            </tr>
            <tr>
              <td class="label">Pending Quantity</td>
              <td class="value">${(parseFloat(sauda.quantity) - (parseFloat(sauda.delivered) || parseFloat(sauda.deliveredQuantity) || 0)).toFixed(1)} g</td>
            </tr>
          </table>
        </div>

        <p style="margin-top: 40px; color: #666; text-align: center;">Printed: ${new Date().toLocaleString('en-GB')}</p>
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

  const getFilteredSaudaList = () => {
    return saudaList.filter((s) => {
      const matchesType = s.saudaType === tabValue;
      const matchesParty = !searchPartyId || (s.partyId?._id === searchPartyId || s.partyId === searchPartyId);
      const matchesStatus = !filterStatus || filterStatus === 'all' || s.status === filterStatus;
      const matchesStartDate = !filterStartDate || s.saudaDate >= filterStartDate;
      const matchesEndDate = !filterEndDate || s.saudaDate <= filterEndDate;
      return matchesType && matchesParty && matchesStatus && matchesStartDate && matchesEndDate;
    });
  };

  const handleResetFilters = () => {
    setSearchPartyId('');
    setFilterStatus('all');
    setFilterStartDate('');
    setFilterEndDate('');
    setPage(1);
  };

  const handlePrintAllSauda = async () => {
    try {
      const filters = {
        type: tabValue,
        limit: 'all'
      };
      if (searchPartyId) filters.partyId = searchPartyId;
      if (filterStatus && filterStatus !== 'all') filters.status = filterStatus;
      if (filterStartDate) filters.startDate = filterStartDate;
      if (filterEndDate) filters.endDate = filterEndDate;

      const response = await saudaService.getSaudaList(tabValue, filters);
      let listToPrint = response?.saudas || (Array.isArray(response) ? response : []);

      // If client-side filters applied
      if (searchPartyId) {
        listToPrint = listToPrint.filter(s => (s.partyId?._id === searchPartyId || s.partyId === searchPartyId));
      }
      if (filterStatus && filterStatus !== 'all') {
        listToPrint = listToPrint.filter(s => s.status === filterStatus);
      }
      if (filterStartDate) {
        listToPrint = listToPrint.filter(s => s.saudaDate >= filterStartDate);
      }
      if (filterEndDate) {
        listToPrint = listToPrint.filter(s => s.saudaDate <= filterEndDate);
      }

      if (!listToPrint || listToPrint.length === 0) {
        toast.error('No sauda to print');
        return;
      }

      const selectedParty = parties.find((p) => p._id === searchPartyId);

      let totalQty = 0;
      let totalDelivered = 0;
      let totalPending = 0;
      let totalAmountSum = 0;

      listToPrint.forEach((sauda) => {
        const qty = parseFloat(sauda.quantity) || 0;
        const rt = parseFloat(sauda.rate) || 0;
        const amount = qty * (rt / 1000);
        const delivered = parseFloat(sauda.delivered) || parseFloat(sauda.deliveredQuantity) || 0;
        const pending = Math.max(0, qty - delivered);

        totalQty += qty;
        totalDelivered += delivered;
        totalPending += pending;
        totalAmountSum += amount;
      });

      let htmlContent = `
        <html>
        <head>
          <title>BR JEWELLERS - ${tabValue === 'purchase' ? 'PURCHASE' : 'SALES'} SAUDA LIST</title>
          <style>
            body { font-family: Arial, sans-serif; font-size: 11px; padding: 15px; color: #111; }
            h1 { text-align: center; margin: 0 0 4px 0; font-size: 20px; font-weight: bold; letter-spacing: 1px; }
            h2 { text-align: center; margin: 0 0 12px 0; font-size: 14px; color: #444; }
            .header { margin-bottom: 15px; border-bottom: 2px solid #222; padding-bottom: 8px; font-size: 11px; }
            .header p { margin: 3px 0; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
            th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; }
            th { background-color: #f3f4f6; font-weight: bold; font-size: 11px; }
            tfoot th { background-color: #e5e7eb; font-weight: bold; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            @media print {
              body { padding: 0; }
              table { page-break-inside: auto; }
              tr { page-break-inside: avoid; page-break-after: auto; }
              thead { display: table-header-group; }
              tfoot { display: table-footer-group; }
            }
          </style>
        </head>
        <body>
          <h1>BR JEWELLERS</h1>
          <h2>${tabValue === 'purchase' ? 'PURCHASE' : 'SALES'} SAUDA LIST</h2>
          <div class="header">
            <div style="display: flex; justify-content: space-between;">
              <div>
                ${selectedParty ? `<p><strong>Party:</strong> ${selectedParty.partyName}</p>` : '<p><strong>Party:</strong> All Parties</p>'}
                ${filterStartDate || filterEndDate ? `<p><strong>Period:</strong> ${filterStartDate || '...'} to ${filterEndDate || '...'}</p>` : ''}
              </div>
              <div style="text-align: right;">
                <p><strong>Total Saudhas:</strong> ${listToPrint.length}</p>
                <p><strong>Print Date:</strong> ${new Date().toLocaleString('en-GB')}</p>
              </div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th class="text-center" style="width: 35px;">#</th>
                <th>Sauda No</th>
                <th>Party Name</th>
                <th>Date</th>
                <th class="text-right">Qty (g)</th>
                <th class="text-right">Rate (₹)</th>
                <th class="text-right">Amount (₹)</th>
                <th class="text-center">Status</th>
                <th class="text-right">Delivered (g)</th>
                <th class="text-right">Pending (g)</th>
              </tr>
            </thead>
            <tbody>
      `;

      listToPrint.forEach((sauda, index) => {
        const qty = parseFloat(sauda.quantity) || 0;
        const rt = parseFloat(sauda.rate) || 0;
        const amount = Math.round(qty * (rt / 1000));
        const delivered = parseFloat(sauda.delivered) || parseFloat(sauda.deliveredQuantity) || 0;
        const pending = Math.max(0, qty - delivered);

        htmlContent += `
          <tr>
            <td class="text-center">${index + 1}</td>
            <td><strong>${sauda.saudaNo || '-'}</strong></td>
            <td>${sauda.partyId?.partyName || sauda.partyName || '-'}</td>
            <td>${formatDate(sauda.saudaDate)}</td>
            <td class="text-right">${qty.toFixed(2)}</td>
            <td class="text-right">₹${rt.toLocaleString('en-IN')}</td>
            <td class="text-right">₹${amount.toLocaleString('en-IN')}</td>
            <td class="text-center">${sauda.status ? (sauda.status.charAt(0).toUpperCase() + sauda.status.slice(1)) : 'Pending'}</td>
            <td class="text-right">${delivered.toFixed(2)}</td>
            <td class="text-right" style="color: ${pending > 0 ? '#b91c1c' : '#047857'}; font-weight: 600;">${pending.toFixed(2)}</td>
          </tr>
        `;
      });

      htmlContent += `
            </tbody>
            <tfoot>
              <tr>
                <th colspan="4" class="text-right">TOTAL:</th>
                <th class="text-right">${totalQty.toFixed(2)}g</th>
                <th class="text-right">-</th>
                <th class="text-right">₹${Math.round(totalAmountSum).toLocaleString('en-IN')}</th>
                <th class="text-center">-</th>
                <th class="text-right">${totalDelivered.toFixed(2)}g</th>
                <th class="text-right">${totalPending.toFixed(2)}g</th>
              </tr>
            </tfoot>
          </table>

          <p style="margin-top: 20px; color: #666; text-align: center; font-size: 10px;">End of Report • BR JEWELLERS</p>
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
    } catch (err) {
      console.error('Error printing all saudas:', err);
      toast.error('Failed to print saudas: ' + (err.message || 'Error'));
    }
  };

  return (
    <Container maxWidth="xl" sx={{ px: { xs: 1, sm: 2, md: 3 } }}>
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="h4"
          sx={{
            mb: 2,
            fontWeight: 700,
            fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' },
            background: gradients.primary,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          Sauda Management
        </Typography>
      </Box>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12 }}>
          <Paper
            elevation={3}
            sx={{
              p: 3,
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
                '& .MuiTab-root': {
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '1rem',
                },
              }}
            >
              <Tab
                value="purchase"
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <ShoppingCartIcon sx={{ color: '#6366f1' }} />
                    Purchase
                  </Box>
                }
              />
              <Tab
                value="sales"
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <SellIcon sx={{ color: '#ec4899' }} />
                    Sales
                  </Box>
                }
              />
            </Tabs>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Paper
            elevation={3}
            sx={{
              p: 3,
              borderRadius: 2,
              boxShadow: '0 8px 32px rgba(99, 102, 241, 0.15)',
              border: '1px solid', borderColor: 'divider',
            }}
          >
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 2, mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary' }}>
                {tabValue === 'purchase' ? 'Purchase' : 'Sales'} Sauda List
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                <Button
                  variant="contained"
                  startIcon={<PrintIcon />}
                  onClick={handlePrintAllSauda}
                  sx={{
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
                  startIcon={<AddIcon />}
                  onClick={handleOpenModal}
                  sx={{
                    background: gradients.primary,
                    boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)',
                    '&:hover': {
                      background: gradients.primaryHover,
                    },
                  }}
                >
                  Add {tabValue === 'purchase' ? 'Purchase' : 'Sales'} Sauda
                </Button>
              </Box>
            </Box>

            {/* Filters */}
            <Grid container spacing={{ xs: 1, sm: 2 }} sx={{ mb: 2 }}>
              <Grid size={{ xs: 6, sm: 3 }}>
                <Autocomplete
                  fullWidth
                  options={partySearchQuery ? partySearchResults : parties}
                  getOptionLabel={(option) => option.partyName || ''}
                  isOptionEqualToValue={(option, value) => option?._id === value?._id}
                  value={parties.find((p) => p._id === searchPartyId) || null}
                  onChange={(e, newValue) => {
                    setSearchPartyId(newValue?._id || '');
                    setPartySearchQuery('');
                    setPage(1);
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
              <Grid size={{ xs: 6, sm: 2.5 }}>
                <FormControl fullWidth size="small">
                  <InputLabel id="status-filter-label">Filter by Status</InputLabel>
                  <Select
                    labelId="status-filter-label"
                    value={filterStatus}
                    label="Filter by Status"
                    onChange={(e) => {
                      setFilterStatus(e.target.value);
                      setPage(1);
                    }}
                  >
                    <MenuItem value="all">All Statuses</MenuItem>
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="partial">Partial</MenuItem>
                    <MenuItem value="delivered">Delivered</MenuItem>
                    <MenuItem value="cross">Cross</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 6, sm: 2.5 }}>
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
              <Grid size={{ xs: 6, sm: 2.5 }}>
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
              <Grid size={{ xs: 6, sm: 1.5 }}>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={handleResetFilters}
                  sx={{
                    height: '40px',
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
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ background: gradients.primary }}>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sr No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sauda No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Party Name</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Type</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Category</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sauda Date</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Quantity</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Rate</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Total Amount</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Status</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Delivered Qty</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, width: '120px' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {saudaList.map((sauda, index) => (
                    <TableRow
                      key={sauda.id || sauda._id}
                    >
                      <TableCell sx={{ fontWeight: 600 }}>{(page - 1) * limit + index + 1}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{sauda.saudaNo || 'SAUDA-' + String(sauda.id).padStart(4, '0')}</TableCell>
                      <TableCell>{sauda?.partyId?.partyName || "-"}</TableCell>
                      <TableCell>
                        <Chip
                          label={sauda.saudaType === 'purchase' ? 'Purchase' : 'Sales'}
                          size="small"
                          icon={sauda.saudaType === 'purchase' ? <ShoppingCartIcon sx={{ fontSize: '14px !important' }} /> : <SellIcon sx={{ fontSize: '14px !important' }} />}
                          sx={{
                            fontWeight: 600,
                            fontSize: '0.72rem',
                            bgcolor: sauda.saudaType === 'purchase' ? 'rgba(224, 231, 255, 0.15)' : 'rgba(252, 231, 243, 0.15)',
                            color: sauda.saudaType === 'purchase' ? '#4338ca' : '#be185d',
                            '& .MuiChip-icon': {
                              color: sauda.saudaType === 'purchase' ? '#4338ca' : '#be185d',
                            },
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={sauda.saudaCategory === 'chorsa-999' ? 'Chorsa 999' : sauda.saudaCategory === 'bank-9999' ? 'Bank 9999' : 'Kachi'}
                          size="small"
                          sx={{ fontWeight: 600, fontSize: '0.72rem' }}
                        />
                      </TableCell>
                      <TableCell>{formatDate(sauda.saudaDate)}</TableCell>
                      <TableCell>{sauda.quantity} g</TableCell>
                      <TableCell>{sauda.rate}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {(() => {
                          const qty = parseFloat(String(sauda.quantity).replace(/,/g, '')) || 0;
                          const rt = parseFloat(String(sauda.rate).replace(/,/g, '')) || 0;
                          const amount = (qty * (rt / 1000)).toFixed(1);
                          return `₹${parseFloat(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
                        })()}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={sauda.status ? sauda.status.toUpperCase() : 'PENDING'}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            fontSize: '0.72rem',
                            textTransform: 'uppercase',
                            bgcolor:
                              sauda.status === 'delivered'
                                ? 'rgba(16, 185, 129, 0.15)'
                                : sauda.status === 'partial'
                                ? 'rgba(245, 158, 11, 0.15)'
                                : sauda.status === 'cross'
                                ? 'rgba(139, 92, 246, 0.15)'
                                : 'rgba(239, 68, 68, 0.15)',
                            color:
                              sauda.status === 'delivered'
                                ? '#059669'
                                : sauda.status === 'partial'
                                ? '#d97706'
                                : sauda.status === 'cross'
                                ? '#7c3aed'
                                : '#dc2626',
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography sx={{ fontWeight: 600, fontSize: '0.85rem' }}>
                          {sauda.delivered || 0} g
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Tooltip title="WhatsApp पर सौदा भेजें">
                          <IconButton
                            size="small"
                            onClick={() => handleShareWhatsApp(sauda)}
                            sx={{ color: '#25D366', '&:hover': { background: 'rgba(37, 211, 102, 0.1)' } }}
                          >
                            <WhatsAppIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Print">
                          <IconButton
                            size="small"
                            onClick={() => handlePrintSauda(sauda)}
                            sx={{ color: '#10b981', '&:hover': { background: 'rgba(16, 185, 129, 0.1)' } }}
                          >
                            <PrintIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Bluetooth Print (Xprinter)">
                          <IconButton
                            size="small"
                            onClick={() => handleBluetoothPrintSauda(sauda)}
                            sx={{ color: '#0284c7', '&:hover': { background: 'rgba(2, 132, 199, 0.1)' } }}
                          >
                            <BluetoothIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <IconButton
                          size="small"
                          onClick={() => handleEditSauda(sauda)}
                          sx={{ color: '#6366f1', '&:hover': { background: 'rgba(99, 102, 241, 0.1)' } }}
                        >
                          <EditIcon />
                        </IconButton>
                        {(() => {
                          const isDeliveredOrPartial = sauda.status === 'delivered' || (parseFloat(sauda.delivered) || 0) > 0 || (parseFloat(sauda.crossQuantity) || 0) > 0;
                          return (
                            <Tooltip title={isDeliveredOrPartial ? "डिलीवर / आंशिक डिलीवर सौदा डिलीट नहीं किया जा सकता" : "Delete Sauda"}>
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={isDeliveredOrPartial}
                                  onClick={() => handleDeleteSauda(sauda)}
                                  sx={{ 
                                    color: isDeliveredOrPartial ? '#cbd5e1' : '#ef4444', 
                                    '&:hover': { background: isDeliveredOrPartial ? 'transparent' : 'rgba(239, 68, 68, 0.1)' } 
                                  }}
                                >
                                  <DeleteIcon />
                                </IconButton>
                              </span>
                            </Tooltip>
                          );
                        })()}
                      </TableCell>
                    </TableRow>
                  ))}
                  {saudaList.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={12} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          No {tabValue === 'purchase' ? 'purchase' : 'sales'} sauda records found
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {totalPages > 1 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                <Pagination
                  count={totalPages}
                  page={page}
                  onChange={(event, value) => {
                    setPage(value);
                  }}
                  color="primary"
                  size="large"
                />
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      <Dialog 
        open={modalOpen} 
        onClose={handleCloseModal} 
        maxWidth="md" 
        fullWidth
        sx={{ '& .MuiDialog-paper': { m: { xs: 1, sm: 2 } } }}
        PaperProps={{
          sx: {
            borderRadius: { xs: 2, sm: 3 },
            boxShadow: '0 20px 60px rgba(99, 102, 241, 0.3)',
            overflow: 'hidden',
            width: { xs: 'calc(100% - 16px)' },
          },
        }}
      >
        <DialogTitle
          sx={{
            background: gradients.primary,
            color: '#fff',
            fontWeight: 700,
            py: 3,
            px: 4,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                background: 'rgba(255, 255, 255, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {editingSauda ? <EditIcon sx={{ fontSize: 28 }} /> : <AddIcon sx={{ fontSize: 28 }} />}
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {editingSauda ? 'Edit Sauda' : 'Add New Sauda'}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
                {tabValue === 'purchase' ? 'Purchase' : 'Sales'} Transaction
              </Typography>
            </Box>
          </Box>
          <IconButton
            onClick={handleCloseModal}
            sx={{
              color: '#fff',
              '&:hover': {
                background: 'rgba(255, 255, 255, 0.2)',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 4, pb: 2, px: 4 }}>
          <Stack spacing={2} sx={{pt:2}}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Autocomplete
                fullWidth
                sx={{ minWidth: { md: '200px' } }}
                options={partySearchQuery ? partySearchResults : parties}
                getOptionLabel={(option) => option.partyName || ''}
                isOptionEqualToValue={(option, value) => option?._id === value?._id}
                value={formData.partyId ? { _id: formData.partyId, partyName: formData.partyName } : null}
                onChange={(e, newValue) => {
                  if (newValue) {
                    setFormData({
                      ...formData,
                      partyName: newValue.partyName,
                      partyId: newValue._id,
                    });
                  } else {
                    setFormData({
                      ...formData,
                      partyName: '',
                 
                      partyId: '',
                    });
                     setPartySearchQuery('');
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
                    fullWidth
                    label="Select Party *"
                    InputLabelProps={{
                      shrink: true,
                    }}
                    sx={{
                      width: '100%',
                      '& .MuiOutlinedInput-root': {
                        height: 56,
                        borderRadius: 2,
                      },
                    }}
                  />
                )}
              />
              <FormControl fullWidth sx={{ minWidth: { md: '200px' } }}>
                <InputLabel>Sauda Category *</InputLabel>
                <Select
                  value={formData.saudaCategory}
                  name="saudaCategory"
                  onChange={handleInputChange}
                  label="Sauda Category *"
                  sx={{
                    height: 56,
                    borderRadius: 2,
                  }}
                >
                  <MenuItem value="kachi">Kachi</MenuItem>
                  <MenuItem value="chorsa-999">Chorsa 999</MenuItem>
                  <MenuItem value="bank-9999">Bank 9999</MenuItem>
                </Select>
              </FormControl>
              <TextField
                fullWidth
                label="Sauda Date *"
                type="date"
                value={formData.saudaDate}
                name="saudaDate"
                onChange={handleInputChange}
                InputLabelProps={{
                  shrink: true,
                }}
                sx={{
                  width: '100%',
                  '& .MuiOutlinedInput-root': {
                    height: 56,
                    borderRadius: 2,
                  },
                }}
              />
              <TextField
                fullWidth
                label="Quantity *"
                type="text"
                value={formData.quantity}
                name="quantity"
                onChange={handleInputChange}
                onInput={(e) => {
                  e.target.value = e.target.value.replace(/[^0-9.]/g, '');
                }}
                InputProps={{
                  endAdornment: <InputAdornment position="end"><Typography sx={{ color: '#6366f1', fontWeight: 600 }}>g</Typography></InputAdornment>,
                }}
                helperText={formData.quantity ? `${(parseFloat(formData.quantity) / 1000).toFixed(3)} kg` : 'Please Enter Qty in Grams Only'}
                sx={{
                  width: '100%',
                  '& .MuiOutlinedInput-root': {
                    height: 56,
                    borderRadius: 2,
                  },
                  '& .MuiFormHelperText-root': {
                    color: '#6366f1',
                    fontWeight: 500,
                  },
                }}
              />
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                fullWidth
                label="Rate *"
                type="text"
                value={formData.rate}
                name="rate"
                onChange={handleInputChange}
                onInput={(e) => {
                  e.target.value = e.target.value.replace(/[^0-9.]/g, '');
                }}
                helperText={formData.rate ? `${parseFloat(formData.rate).toLocaleString('en-IN')} - ${numberToWords(parseFloat(formData.rate))}` : 'Enter rate'}
                sx={{
                  width: '100%',
                  '& .MuiOutlinedInput-root': {
                    height: 56,
                    borderRadius: 2,
                  },
                  '& .MuiFormHelperText-root': {
                    color: '#6366f1',
                    fontWeight: 500,
                  },
                }}
              />
              <TextField
                fullWidth
                label="Total Amount"
                type="text"
                value={formData.amount ? parseFloat(formData.amount).toLocaleString('en-IN') : ''}
                InputProps={{
                  readOnly: true,
                  startAdornment: <Typography sx={{ color: '#ec4899', mr: 1, fontSize: 20 }}>₹</Typography>,
                }}
                sx={{
                  width: '100%',
                  '& .MuiOutlinedInput-root': {
                    height: 56,
                    borderRadius: 2,
                  },
                }}
              />
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                fullWidth
                label="Delivered Quantity"
                type="text"
                value={formData.deliveredQuantity}
                name="deliveredQuantity"
                onChange={handleInputChange}
                onInput={(e) => {
                  e.target.value = e.target.value.replace(/[^0-9.]/g, '');
                }}
                InputProps={{
                  endAdornment: <InputAdornment position="end"><Typography sx={{ color: '#6366f1', fontWeight: 600 }}>g</Typography></InputAdornment>,
                }}
                helperText={formData.deliveredQuantity ? `${(parseFloat(formData.deliveredQuantity) / 1000).toFixed(3)} kg` : 'Optional'}
                sx={{
                  width: '100%',
                  '& .MuiOutlinedInput-root': {
                    height: 56,
                    borderRadius: 2,
                  },
                  '& .MuiFormHelperText-root': {
                    color: '#6366f1',
                    fontWeight: 500,
                  },
                }}
              />
            </Stack>
            {/* Cross Cut Section (new sauda, ya edit me pending qty cross karne ke liye) */}
            {(!editingSauda || canCrossCutEdit) && (
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                border: '1px solid',
                borderColor: formData.isCrossCut ? 'primary.main' : 'divider',
                bgcolor: formData.isCrossCut ? 'rgba(99, 102, 241, 0.04)' : 'background.paper',
                transition: 'all 0.2s',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.isCrossCut}
                      onChange={handleCrossCutCheckboxChange}
                      sx={{
                        color: '#6366f1',
                        '&.Mui-checked': {
                          color: '#6366f1',
                        },
                      }}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                        {editingSauda
                          ? `Pending Qty Cross Karein (${editPendingQty} g) - ${formData.saudaType === 'purchase' ? 'Sales' : 'Purchase'} Saude Se`
                          : `Cross Cut (${formData.saudaType === 'purchase' ? 'Sales' : 'Purchase'} Saude Se Cross Karein)`}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        Opposite pending saude se settle / cross karein
                      </Typography>
                    </Box>
                  }
                />
                {formData.isCrossCut && oppositePendingSaudas.length > 0 && (
                  <Chip
                    label={`${oppositePendingSaudas.length} Pending ${formData.saudaType === 'purchase' ? 'Sales' : 'Purchase'} Saude Available`}
                    size="small"
                    color="primary"
                    variant="outlined"
                    sx={{ fontWeight: 600, fontSize: '0.72rem' }}
                  />
                )}
              </Box>

              {/* Edit mode: kitni pending qty cross karni hai */}
              {formData.isCrossCut && editingSauda && (
                <Box sx={{ mt: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Cross Qty (g)"
                    name="crossQuantity"
                    value={formData.crossQuantity}
                    placeholder={`${editPendingQty}`}
                    onChange={(e) => {
                      const v = e.target.value.replace(/[^0-9.]/g, '');
                      setFormData(prev => ({ ...prev, crossQuantity: v }));
                    }}
                    InputProps={{
                      endAdornment: <InputAdornment position="end">g</InputAdornment>,
                    }}
                    helperText={`Pending: ${editPendingQty} g (Total ${formData.quantity || 0} - Delivered ${formData.deliveredQuantity || 0}${editPrevCross ? ` - Pehle ka cross ${editPrevCross}` : ''}). Khali chhodne par poori pending qty cross hogi.`}
                  />
                </Box>
              )}

              {/* Show Available Pending Opposite Saudas when Cross Cut is checked */}
              {formData.isCrossCut && (
                <Box sx={{ mt: 2 }}>
                  {!formData.partyId ? (
                    <Typography variant="body2" sx={{ color: 'warning.main', fontStyle: 'italic' }}>
                      Pehle party select karein taaki us party ke pending opposite saude dikh sakein.
                    </Typography>
                  ) : loadingOppositeSaudas ? (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      Pending saude load ho rahe hain...
                    </Typography>
                  ) : oppositePendingSaudas.length === 0 ? (
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                      Is party ke paas koi pending {formData.saudaType === 'purchase' ? 'Sales' : 'Purchase'} sauda nahi hai (Category: {formData.saudaCategory}).
                    </Typography>
                  ) : (
                    <Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#4338ca' }}>
                          Select karein kis saude se cross karna chahte hain (Optional - select na karne par automatic oldest saude se cross hoga):
                        </Typography>
                        {formData.selectedSourceSaudaIds.length > 0 && (
                          <Button
                            size="small"
                            onClick={() => setFormData(prev => ({ ...prev, selectedSourceSaudaIds: [] }))}
                            sx={{ textTransform: 'none', py: 0, fontSize: '0.75rem' }}
                          >
                            Clear Selection
                          </Button>
                        )}
                      </Box>
                      <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 220, borderRadius: 1.5 }}>
                        <Table size="small" stickyHeader>
                          <TableHead>
                            <TableRow sx={{ bgcolor: 'rgba(99, 102, 241, 0.08)' }}>
                              <TableCell padding="checkbox">
                                <Checkbox
                                  size="small"
                                  indeterminate={
                                    formData.selectedSourceSaudaIds.length > 0 &&
                                    formData.selectedSourceSaudaIds.length < oppositePendingSaudas.length
                                  }
                                  checked={
                                    oppositePendingSaudas.length > 0 &&
                                    formData.selectedSourceSaudaIds.length === oppositePendingSaudas.length
                                  }
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setFormData(prev => ({
                                        ...prev,
                                        selectedSourceSaudaIds: oppositePendingSaudas.map(s => s._id),
                                      }));
                                    } else {
                                      setFormData(prev => ({
                                        ...prev,
                                        selectedSourceSaudaIds: [],
                                      }));
                                    }
                                  }}
                                />
                              </TableCell>
                              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Sauda No</TableCell>
                              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Date</TableCell>
                              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Total Qty</TableCell>
                              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Pending Qty</TableCell>
                              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Rate (₹)</TableCell>
                              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Category</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {oppositePendingSaudas.map((srcSauda) => {
                              const isSelected = formData.selectedSourceSaudaIds.includes(srcSauda._id);
                              return (
                                <TableRow
                                  key={srcSauda._id}
                                  hover
                                  selected={isSelected}
                                  onClick={() => {
                                    setFormData(prev => {
                                      const exists = prev.selectedSourceSaudaIds.includes(srcSauda._id);
                                      const updated = exists
                                        ? prev.selectedSourceSaudaIds.filter(id => id !== srcSauda._id)
                                        : [...prev.selectedSourceSaudaIds, srcSauda._id];
                                      return { ...prev, selectedSourceSaudaIds: updated };
                                    });
                                  }}
                                  sx={{ cursor: 'pointer' }}
                                >
                                  <TableCell padding="checkbox">
                                    <Checkbox size="small" checked={isSelected} />
                                  </TableCell>
                                  <TableCell sx={{ fontWeight: 600, fontSize: '0.8rem' }}>{srcSauda.saudaNo}</TableCell>
                                  <TableCell sx={{ fontSize: '0.8rem' }}>{formatDate(srcSauda.saudaDate)}</TableCell>
                                  <TableCell sx={{ fontSize: '0.8rem' }}>{srcSauda.quantity} g</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: '#f59e0b', fontSize: '0.8rem' }}>
                                    {srcSauda.remaining} g
                                  </TableCell>
                                  <TableCell sx={{ fontWeight: 600, fontSize: '0.8rem' }}>₹{srcSauda.rate}</TableCell>
                                  <TableCell sx={{ fontSize: '0.75rem', textTransform: 'capitalize' }}>
                                    {srcSauda.saudaCategory}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </TableContainer>

                      {/* Helper hint */}
                      {formData.selectedSourceSaudaIds.length > 0 && (
                        <Box sx={{ mt: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 600 }}>
                            ✓ {formData.selectedSourceSaudaIds.length} sauda(s) selected for cross cut.
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            Selected Available Qty:{' '}
                            <strong>
                              {oppositePendingSaudas
                                .filter(s => formData.selectedSourceSaudaIds.includes(s._id))
                                .reduce((sum, s) => sum + s.remaining, 0)
                                .toFixed(1)}{' '}
                              g
                            </strong>
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  )}
                </Box>
              )}
            </Box>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 4, pt: 2 }}>
          <Button
            onClick={handleCloseModal}
            startIcon={<CloseIcon />}
            sx={{
              color: 'text.secondary',
              fontWeight: 600,
              px: 3,
              py: 1.5,
              borderRadius: 2,
              '&:hover': {
                background: 'rgba(99, 102, 241, 0.08)',
              },
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            startIcon={editingSauda ? <CheckIcon /> : <AddIcon />}
            onClick={handleSaveSauda}
            sx={{
              background: gradients.primary,
              fontWeight: 600,
              px: 4,
              py: 1.5,
              borderRadius: 2,
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)',
              '&:hover': {
                background: gradients.primaryHover,
              },
            }}
          />
        </DialogActions>
      </Dialog>

      <Dialog
        open={deleteConfirmationOpen}
        onClose={handleCancelDelete}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.15)',
          },
        }}
      >
        <DialogTitle sx={{ background: gradients.danger, color: '#fff' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <DeleteIcon />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Confirm Delete
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ py: 3 }}>
          <Typography variant="body1" sx={{ color: 'text.secondary' }}>
            Are you sure you want to delete this sauda? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button
            onClick={handleCancelDelete}
            variant="outlined"
            sx={{
              borderColor: 'divider',
              color: 'text.secondary',
              '&:hover': {
                borderColor: 'primary.main',
                background: 'rgba(99, 102, 241, 0.08)',
              },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDelete}
            variant="contained"
            sx={{
              background: gradients.danger,
              color: '#fff',
              '&:hover': {
                background: gradients.dangerHover,
                boxShadow: '0 6px 16px rgba(239, 68, 68, 0.4)',
              },
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
      <SaveConfirmDialog
        open={confirmSaveOpen}
        title={editingSauda ? 'Confirm Update Silver Sauda' : 'Confirm Save Silver Sauda'}
        confirmText={editingSauda ? 'Confirm & Update' : 'Confirm & Save'}
        loading={savingSauda}
        onClose={() => setConfirmSaveOpen(false)}
        onConfirm={executeSaveSauda}
        rows={(() => {
          const qtyNum = parseFloat(formData.quantity) || 0;
          const rtNum = parseFloat(formData.rate) || 0;
          const amtNum = Math.round(qtyNum * (rtNum / 1000) * 10) / 10;
          const selectedPartyObj =
            parties.find((p) => p._id === formData.partyId) ||
            partySearchResults.find((p) => p._id === formData.partyId);
          const categoryLabel =
            formData.saudaCategory === 'chorsa-999'
              ? 'Chorsa 999'
              : formData.saudaCategory === 'bank-9999'
              ? 'Bank 9999'
              : 'Kachi';
          return [
            { label: 'Party', value: formData.partyName || selectedPartyObj?.partyName || '-' },
            { label: 'Sauda Type', value: formData.saudaType === 'purchase' ? 'Purchase' : 'Sales' },
            { label: 'Category', value: categoryLabel },
            { label: 'Date', value: formatDate(formData.saudaDate) },
            { label: 'Quantity', value: `${formData.quantity} g (${(qtyNum / 1000).toFixed(3)} kg)` },
            { label: 'Rate', value: `₹${Number(rtNum).toLocaleString('en-IN')} / kg` },
            { label: 'Total Amount', value: `₹${amtNum.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`, highlight: true },
            formData.deliveredQuantity !== '' && formData.deliveredQuantity !== undefined
              ? { label: 'Delivered Qty', value: `${formData.deliveredQuantity} g` }
              : null,
            formData.isCrossCut
              ? {
                  label: 'Cross Cut',
                  value: editingSauda
                    ? `Yes (${formData.crossQuantity || editPendingQty} g)`
                    : 'Yes',
                  highlight: true,
                }
              : null,
          ];
        })()}
      />
    </Container>
  );
};

export default Sauda;
