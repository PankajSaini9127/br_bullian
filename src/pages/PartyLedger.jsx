import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  Container,
  Paper,
  Typography,
  Box,
  Grid,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Autocomplete,
  Chip,
  Collapse,
  IconButton,
  Card,
  CardContent,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  Stack,
  CircularProgress,
  Tooltip,
  RadioGroup,
  Radio,
  FormControlLabel,
  FormLabel,
} from '@mui/material';
import {
  KeyboardArrowDown as ExpandMoreIcon,
  KeyboardArrowUp as ExpandLessIcon,
  Print as PrintIcon,
  Scale as ScaleIcon,
  CurrencyRupee as RupeeIcon,
  Add as AddIcon,
  WhatsApp as WhatsAppIcon,
  PictureAsPdf as PdfIcon,
  Bluetooth as BluetoothIcon,
} from '@mui/icons-material';
import partyService from '../services/partyService';
import saudaService from '../services/saudaService';
import goldService from '../services/goldService';
import { printPartyLedger } from '../utils/thermalPrinter';
import { printPartyLedgerEscPos } from '../utils/bluetoothPrinter';
import { openWhatsAppPaymentReminder, sendPaymentReminder, sendLedgerPdfWhatsAppWithFallback, sendPendingDeliveryWhatsApp } from '../utils/whatsappHelper';
import { gradients } from '../theme';
import { useLocation } from 'react-router-dom';

const formatLocalDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getDefaultLast7Days = () => {
  const today = new Date();
  const start = new Date();
  start.setDate(today.getDate() - 6);
  return {
    startDate: formatLocalDate(start),
    endDate: formatLocalDate(today),
  };
};

const PartyLedger = () => {
  const defaultRange = useMemo(() => getDefaultLast7Days(), []);
  const [selectedParty, setSelectedParty] = useState(null);
  const [parties, setParties] = useState([]);
  const [partySearchQuery, setPartySearchQuery] = useState('');
  const [partySearchResults, setPartySearchResults] = useState([]);
  const [startDate, setStartDate] = useState(defaultRange.startDate);
  const [endDate, setEndDate] = useState(defaultRange.endDate);
  const [ledgerData, setLedgerData] = useState(null);
  const [expandedRows, setExpandedRows] = useState({});
  const [activeTab, setActiveTab] = useState(0);
  const [bhavCutModalOpen, setBhavCutModalOpen] = useState(false);
  const [bhavCutForm, setBhavCutForm] = useState({
    partyId: '',
    category: 'kachi',
    saudaType: 'purchase',
    fine: '',
    rate: '',
    date: new Date().toISOString().split('T')[0],
    invoiceId: '',
    invoiceNo: '',
    maxFine: 0,
  });
  const [bhavCutSubmitting, setBhavCutSubmitting] = useState(false);
  const [pendingCategoryFilter, setPendingCategoryFilter] = useState('all');
  const [saudaMetalFilter, setSaudaMetalFilter] = useState('all');
  const [closeSaudaModalOpen, setCloseSaudaModalOpen] = useState(false);
  const [selectedSaudaToClose, setSelectedSaudaToClose] = useState(null);
  const [closeSaudaMode, setCloseSaudaMode] = useState('current_delivered');
  const [customAdjustedWeight, setCustomAdjustedWeight] = useState('');
  const [closeSaudaRemark, setCloseSaudaRemark] = useState('');
  const [closingSaudaLoading, setClosingSaudaLoading] = useState(false);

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
          const result = response?.data || response;
          setPartySearchResults(result?.parties || result || []);
        } catch (error) {
          console.error('Error searching parties:', error);
        }
      } else {
        setPartySearchResults(parties);
      }
    }, 1000);

    return () => clearTimeout(debounceTimer);
  }, [partySearchQuery, parties]);

  const location = useLocation();

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const pId = queryParams.get('partyId');
    if (pId && parties.length > 0) {
      const match = parties.find(p => p._id === pId);
      if (match && (!selectedParty || selectedParty._id !== pId)) {
        setSelectedParty(match);
      }
    }
  }, [location.search, parties]);

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    if (queryParams.get('partyId') && selectedParty) {
      handleFetchLedger();
    }
  }, [selectedParty]);

  const handleFetchLedger = async () => {
    if (!selectedParty) return;
    const toastId = toast.loading('Fetching ledger...');
    try {
      const response = await partyService.getPartyLedger(selectedParty._id, startDate, endDate);
      const data = response?.data || response;

      setLedgerData(data);
      toast.dismiss(toastId);
      toast.success('Ledger loaded successfully');
    } catch (error) {
      console.error('Error fetching ledger:', error);
      toast.dismiss(toastId);
      toast.error('Failed to load ledger');
    }
  };

  const toggleRow = (index) => {
    setExpandedRows(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-GB');
  };

  const entries = useMemo(() => {
    const list = [...(ledgerData?.entries || [])];
    return list.sort((a, b) => {
      const dtA = a.date ? new Date(a.date) : new Date(0);
      const dtB = b.date ? new Date(b.date) : new Date(0);
      const dayA = !isNaN(dtA.getTime()) ? dtA.toISOString().slice(0, 10) : '';
      const dayB = !isNaN(dtB.getTime()) ? dtB.toISOString().slice(0, 10) : '';

      if (dayA !== dayB) {
        return dayA < dayB ? -1 : 1;
      }

      const createdA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const createdB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (createdA !== createdB) {
        return createdA - createdB;
      }

      return dtA.getTime() - dtB.getTime();
    });
  }, [ledgerData?.entries]);
  const summary = ledgerData?.summary || {};
  const party = ledgerData?.party || {};
  const pendingSaudas = ledgerData?.pendingSaudas || [];
  const pendingSaudasSummary = ledgerData?.pendingSaudasSummary;
  const goldPendingSaudas = ledgerData?.goldPendingSaudas || [];
  const goldPendingSaudasSummary = ledgerData?.goldPendingSaudasSummary;
  const goldDeliveries = ledgerData?.goldDeliveries || (entries || []).filter(e => e.metal === 'gold');
  const fineSummary = ledgerData?.fineSummary || {};
  const uncutEntries = fineSummary?.uncutEntries || [];

  const pendingSummary = useMemo(() => {
    const catMap = {
      'kachi': { key: 'kachi', label: 'Kachi Fine (कच्ची)', color: '#f59e0b', bg: '#fef3c7', pQty: 0, pVal: 0, sQty: 0, sVal: 0, saudas: [] },
      'chorsa-999': { key: 'chorsa-999', label: 'Chorsa 999 (चौरसा)', color: '#6366f1', bg: '#e0e7ff', pQty: 0, pVal: 0, sQty: 0, sVal: 0, saudas: [] },
      'bank-9999': { key: 'bank-9999', label: 'Bank 9999 (बैंक)', color: '#10b981', bg: '#d1fae5', pQty: 0, pVal: 0, sQty: 0, sVal: 0, saudas: [] }
    };

    let totalPQty = 0, totalPVal = 0, totalSQty = 0, totalSVal = 0;

    (pendingSaudas || []).forEach(s => {
      const qty = parseFloat(s.quantity) || 0;
      const delivered = parseFloat(s.delivered) || 0;
      const crossQty = parseFloat(s.crossQuantity) || 0;
      const pending = Math.max(0, qty - delivered - crossQty);
      const rate = parseFloat(s.rate) || 0;
      const cKey = s.saudaCategory || 'kachi';

      if (!catMap[cKey]) {
        catMap[cKey] = { key: cKey, label: cKey, color: '#64748b', bg: '#f1f5f9', pQty: 0, pVal: 0, sQty: 0, sVal: 0, saudas: [] };
      }

      catMap[cKey].saudas.push(s);

      if (s.saudaType === 'purchase') {
        totalPQty += pending;
        totalPVal += (pending * rate);
        catMap[cKey].pQty += pending;
        catMap[cKey].pVal += (pending * rate);
      } else if (s.saudaType === 'sales') {
        totalSQty += pending;
        totalSVal += (pending * rate);
        catMap[cKey].sQty += pending;
        catMap[cKey].sVal += (pending * rate);
      }
    });

    const categories = Object.values(catMap).map(c => {
      const pAvg = c.pQty > 0 ? Math.round(c.pVal / c.pQty) : 0;
      const sAvg = c.sQty > 0 ? Math.round(c.sVal / c.sQty) : 0;
      const nQty = c.pQty - c.sQty;
      const absNet = Math.abs(nQty);
      const netAvg = nQty > 0 ? pAvg : (nQty < 0 ? sAvg : 0);
      return {
        ...c,
        pAvg,
        pAmt: Math.round(c.pVal / 1000),
        sAvg,
        sAmt: Math.round(c.sVal / 1000),
        nQty,
        absNet,
        netAvg,
        isNetLeni: nQty > 0,
        isNetDeni: nQty < 0
      };
    });

    const totalPAvg = totalPQty > 0 ? Math.round(totalPVal / totalPQty) : 0;
    const totalSAvg = totalSQty > 0 ? Math.round(totalSVal / totalSQty) : 0;
    const totalNQty = totalPQty - totalSQty;
    const totalAbsNet = Math.abs(totalNQty);
    const totalNetAvg = totalNQty > 0 ? totalPAvg : (totalNQty < 0 ? totalSAvg : 0);

    return {
      pQty: totalPQty,
      pAvg: totalPAvg,
      pAmt: Math.round(totalPVal / 1000),
      sQty: totalSQty,
      sAvg: totalSAvg,
      sAmt: Math.round(totalSVal / 1000),
      nQty: totalNQty,
      absNet: totalAbsNet,
      netAvg: totalNetAvg,
      isNetLeni: totalNQty > 0,
      isNetDeni: totalNQty < 0,
      categories,
      saudas: (pendingSaudas || []).map(s => {
        const sqty = parseFloat(s.quantity) || 0;
        const sdel = parseFloat(s.delivered) || 0;
        const scross = parseFloat(s.crossQuantity) || 0;
        const spend = Math.max(0, sqty - sdel - scross);
        return {
          _id: s._id,
          saudaNo: s.saudaNo,
          saudaDate: s.saudaDate,
          quantity: sqty,
          delivered: sdel,
          crossQuantity: scross,
          pendingQty: spend,
          rate: parseFloat(s.rate) || 0,
          saudaType: s.saudaType,
          saudaCategory: s.saudaCategory || 'kachi'
        };
      })
    };
  }, [pendingSaudas]);

  const goldPendingSummary = useMemo(() => {
    const catMap = {
      'fine': { key: 'fine', label: 'Gold Fine 99.50 (सोना फाइन)', color: '#eab308', bg: '#fef9c3', pQty: 0, pVal: 0, sQty: 0, sVal: 0, saudas: [] },
      'kacha': { key: 'kacha', label: 'Gold Kacha (सोना कच्चा)', color: '#d97706', bg: '#fef3c7', pQty: 0, pVal: 0, sQty: 0, sVal: 0, saudas: [] }
    };

    let totalPQty = 0, totalPVal = 0, totalSQty = 0, totalSVal = 0;

    (goldPendingSaudas || []).forEach(s => {
      const qty = parseFloat(s.quantity) || 0;
      const delivered = parseFloat(s.delivered) || 0;
      const pending = Math.max(0, qty - delivered);
      const rate = parseFloat(s.rate) || 0;
      const cKey = s.goldCategory || 'fine';

      if (!catMap[cKey]) {
        catMap[cKey] = {
          key: cKey,
          label: cKey === 'fine' ? 'Gold Fine 99.50 (सोना फाइन)' : (cKey === 'kacha' ? 'Gold Kacha (सोना कच्चा)' : cKey),
          color: cKey === 'fine' ? '#eab308' : '#d97706',
          bg: cKey === 'fine' ? '#fef9c3' : '#fef3c7',
          pQty: 0,
          pVal: 0,
          sQty: 0,
          sVal: 0,
          saudas: []
        };
      }

      catMap[cKey].saudas.push({
        ...s,
        isGold: true,
        ratePer: s.ratePer || 10,
        pendingQty: pending
      });

      if (s.saudaType === 'purchase') {
        totalPQty += pending;
        totalPVal += (pending * rate);
        catMap[cKey].pQty += pending;
        catMap[cKey].pVal += (pending * rate);
      } else if (s.saudaType === 'sales') {
        totalSQty += pending;
        totalSVal += (pending * rate);
        catMap[cKey].sQty += pending;
        catMap[cKey].sVal += (pending * rate);
      }
    });

    const categories = Object.values(catMap).map(c => {
      const pAvg = c.pQty > 0 ? Math.round(c.pVal / c.pQty) : 0;
      const sAvg = c.sQty > 0 ? Math.round(c.sVal / c.sQty) : 0;
      const nQty = c.pQty - c.sQty;
      const absNet = Math.abs(nQty);
      const netAvg = nQty > 0 ? pAvg : (nQty < 0 ? sAvg : 0);
      const pAmt = Math.round(c.pVal / 10);
      const sAmt = Math.round(c.sVal / 10);
      return {
        ...c,
        pQty: c.pQty,
        purchasePendingQty: c.pQty,
        pAvg,
        purchaseAvgRate: pAvg,
        pAmt,
        purchaseTotalAmount: pAmt,
        sQty: c.sQty,
        salesPendingQty: c.sQty,
        sAvg,
        salesAvgRate: sAvg,
        sAmt,
        salesTotalAmount: sAmt,
        nQty,
        netPendingQty: nQty,
        absNet,
        absNetQty: absNet,
        netAvg,
        netAvgRate: netAvg,
        isNetLeni: nQty > 0,
        isNetDeni: nQty < 0,
        netText: nQty > 0 ? `${absNet.toFixed(2)} g लेनी (Purchase)` : (nQty < 0 ? `${absNet.toFixed(2)} g देनी (Sales)` : '0.00 g (बराबर)')
      };
    });

    const totalPAvg = totalPQty > 0 ? Math.round(totalPVal / totalPQty) : 0;
    const totalSAvg = totalSQty > 0 ? Math.round(totalSVal / totalSQty) : 0;
    const totalNQty = totalPQty - totalSQty;
    const totalAbsNet = Math.abs(totalNQty);
    const totalNetAvg = totalNQty > 0 ? totalPAvg : (totalNQty < 0 ? totalSAvg : 0);
    const totalPAmt = Math.round(totalPVal / 10);
    const totalSAmt = Math.round(totalSVal / 10);

    return {
      purchasePendingQty: parseFloat(totalPQty.toFixed(2)),
      purchaseAvgRate: totalPAvg,
      purchaseTotalAmount: totalPAmt,
      salesPendingQty: parseFloat(totalSQty.toFixed(2)),
      salesAvgRate: totalSAvg,
      salesTotalAmount: totalSAmt,
      netPendingQty: parseFloat(totalNQty.toFixed(2)),
      absNetQty: parseFloat(totalAbsNet.toFixed(2)),
      isNetLeni: totalNQty > 0,
      isNetDeni: totalNQty < 0,
      netAvgRate: totalNetAvg,
      pQty: totalPQty,
      pAvg: totalPAvg,
      pAmt: totalPAmt,
      sQty: totalSQty,
      sAvg: totalSAvg,
      sAmt: totalSAmt,
      nQty: totalNQty,
      absNet: totalAbsNet,
      netAvg: totalNetAvg,
      netText: totalNQty > 0 
        ? `${totalAbsNet.toFixed(2)} g सोना लेना है (Purchase Pending)` 
        : (totalNQty < 0 ? `${totalAbsNet.toFixed(2)} g सोना देना है (Sales Pending)` : '0.00 g (बराबर)'),
      categories,
      saudas: (goldPendingSaudas || []).map(s => {
        const sqty = parseFloat(s.quantity) || 0;
        const sdel = parseFloat(s.delivered) || 0;
        const spend = Math.max(0, sqty - sdel);
        return {
          _id: s._id,
          saudaNo: s.saudaNo,
          saudaDate: s.saudaDate,
          quantity: sqty,
          delivered: sdel,
          pendingQty: spend,
          rate: parseFloat(s.rate) || 0,
          ratePer: s.ratePer || 10,
          saudaType: s.saudaType,
          goldCategory: s.goldCategory || 'fine',
          isGold: true,
          status: s.status,
          amount: Math.round((spend * (parseFloat(s.rate) || 0)) / (s.ratePer || 10))
        };
      })
    };
  }, [goldPendingSaudas]);

  const handleOpenBhavCutModal = (entry = null, defaultCategory = 'kachi') => {
    if (entry) {
      const sType = entry.direction === 'jama' ? 'purchase' : 'sales';
      setBhavCutForm({
        partyId: selectedParty?._id || '',
        category: entry.category || defaultCategory,
        saudaType: sType,
        fine: entry.uncutFine ? String(Number(entry.uncutFine.toFixed(3))) : '',
        rate: '',
        date: new Date().toISOString().split('T')[0],
        invoiceId: entry.id || entry._id || '',
        invoiceNo: entry.invoiceNo || '',
        maxFine: entry.uncutFine || 0,
      });
    } else {
      setBhavCutForm({
        partyId: selectedParty?._id || '',
        category: defaultCategory,
        saudaType: 'purchase',
        fine: '',
        rate: '',
        date: new Date().toISOString().split('T')[0],
        invoiceId: '',
        invoiceNo: '',
        maxFine: 0,
      });
    }
    setBhavCutModalOpen(true);
  };

  const handleSubmitBhavCut = async () => {
    const fineNum = parseFloat(bhavCutForm.fine);
    const rateNum = parseFloat(bhavCutForm.rate);
    if (!fineNum || fineNum <= 0) {
      toast.error('Kripya valid fine weight darj karein');
      return;
    }
    if (!rateNum || rateNum <= 0) {
      toast.error('Kripya valid rate (bhav) darj karein');
      return;
    }
    if (bhavCutForm.maxFine > 0 && fineNum > (bhavCutForm.maxFine + 0.001)) {
      toast.error(`Fine weight pending fine (${bhavCutForm.maxFine.toFixed(3)}g) se jyada nahi ho sakta`);
      return;
    }

    setBhavCutSubmitting(true);
    try {
      const res = await partyService.cutFineBhav({
        partyId: bhavCutForm.partyId,
        category: bhavCutForm.category,
        saudaType: bhavCutForm.saudaType,
        fine: fineNum,
        rate: rateNum,
        date: bhavCutForm.date,
        invoiceId: bhavCutForm.invoiceId || undefined,
      });
      toast.success(res.message || 'Bhav safaltapoorvak cut ho gaya!');
      setBhavCutModalOpen(false);
      await handleFetchLedger();
    } catch (error) {
      console.error('Error cutting bhav:', error);
      toast.error(error.response?.data?.message || 'Bhav cut karne me error aaya');
    } finally {
      setBhavCutSubmitting(false);
    }
  };

  const handlePrint = async () => {
    const toastId = toast.loading('Printing ledger...');
    try {
      await printPartyLedger(
        party,
        entries,
        summary,
        pendingSaudas,
        startDate,
        endDate,
        pendingSaudasSummary || pendingSummary,
        goldPendingSaudas,
        goldPendingSaudasSummary || goldPendingSummary,
        fineSummary
      );
      toast.dismiss(toastId);
      toast.success('Ledger printed successfully');
    } catch (error) {
      console.error('Print failed:', error);
      toast.dismiss(toastId);
      toast.error('Failed to print ledger');
    }
  };

  const handleBluetoothPrintLedger = async () => {
    const toastId = toast.loading('Connecting Xprinter Bluetooth...');
    try {
      await printPartyLedgerEscPos(party, entries, summary, pendingSaudas, startDate, endDate);
      toast.dismiss(toastId);
      toast.success('Ledger printed via Xprinter Bluetooth!');
    } catch (error) {
      toast.dismiss(toastId);
      if (error?.name !== 'NotFoundError') {
        toast.error('Bluetooth print failed: ' + (error.message || 'Printer not connected'));
      }
    }
  };

  const rawOpening = Math.abs(Math.trunc(party?.openingBalance || 0));
  const isDena = party?.openingBalanceType === 'dena';
  const openingDebit = (rawOpening > 0 && isDena) ? rawOpening : 0;
  const openingCredit = (rawOpening > 0 && !isDena) ? rawOpening : 0;
  let totalDebit = openingDebit;
  let totalCredit = openingCredit;

  const getDebitAmount = (entry) => {
    if (entry.type === 'payment') {
      return entry.paymentType === 'incoming' ? Math.trunc(entry.amount || 0) : 0;
    }
    if (entry.type === 'Purchase' || entry.type === 'Gold Purchase') {
      if (entry.amount != null && entry.amount !== '') {
        return Math.trunc(entry.amount);
      }
      const divisor = entry.metal === 'gold' ? (entry.ratePer || 10) : 1000;
      return entry.saudaCuts?.reduce((s, c) => s + Math.trunc(c.cutFine * c.rate / (c.ratePer || divisor)), 0) || 0;
    }
    if (entry.type === 'crosscut') {
      return entry.creditDebitType === 'debit' ? Math.abs(Math.trunc(entry.totalProfitLoss || 0)) : 0;
    }
    if (entry.type === 'sales-return' || entry.type === 'Gold Sales Return') {
      if (entry.amount != null && entry.amount !== '') {
        return Math.trunc(entry.amount);
      }
      const divisor = entry.metal === 'gold' ? (entry.ratePer || 10) : 1000;
      return entry.saudaCuts?.reduce((s, c) => s + Math.trunc(c.cutFine * c.rate / (c.ratePer || divisor)), 0) || 0;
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
    if (entry.type === 'sales' || entry.type === 'Gold Sales') {
      if (entry.amount != null && entry.amount !== '') {
        return Math.trunc(entry.amount);
      }
      const divisor = entry.metal === 'gold' ? (entry.ratePer || 10) : 1000;
      return entry.saudaCuts?.reduce((s, c) => s + Math.trunc(c.cutFine * c.rate / (c.ratePer || divisor)), 0) || 0;
    }
    if (entry.type === 'crosscut') {
      return entry.creditDebitType === 'credit' ? Math.abs(Math.trunc(entry.totalProfitLoss || 0)) : 0;
    }
    if (entry.type === 'sales-return' || entry.type === 'Gold Sales Return') {
      return 0;
    }
    if (entry.type === 'Purchase Return' || entry.type === 'Gold Purchase Return') {
      if (entry.amount != null && entry.amount !== '') {
        return Math.trunc(entry.amount);
      }
      const divisor = entry.metal === 'gold' ? (entry.ratePer || 10) : 1000;
      return entry.saudaCuts?.reduce((s, c) => s + Math.trunc(c.cutFine * c.rate / (c.ratePer || divisor)), 0) || 0;
    }
    if (entry.type === 'credit-note') {
      return Math.trunc(entry.amount || 0);
    }
    return 0;
  };

  const getNetBalanceInfo = () => {
    let tDebit = openingDebit;
    let tCredit = openingCredit;
    (entries || []).forEach(entry => {
      tDebit += getDebitAmount(entry);
      tCredit += getCreditAmount(entry);
    });
    const net = Math.trunc(tDebit - tCredit);
    const typeText = net < 0 ? 'Bal lena' : (net > 0 ? 'Adv jma' : 'हिसाब चुकता');
    return {
      totalDebit: tDebit,
      totalCredit: tCredit,
      net,
      typeText,
      amount: Math.abs(net),
    };
  };

  const handleSendWhatsAppReminder = async () => {
    const partyName = party?.partyName || selectedParty?.partyName;
    if (!partyName) {
      toast.warning('पार्टी की जानकारी उपलब्ध नहीं है');
      return;
    }
    const balInfo = getNetBalanceInfo();
    const phone = party?.contactNo || selectedParty?.contactNo || '';
    const partyId = party?._id || selectedParty?._id;

    await sendPaymentReminder({
      partyId,
      phone,
      partyName,
      amount: balInfo.amount,
      transactionType: balInfo.typeText,
      preferManual: true,
    });
  };

  const handleSendLedgerPdfWhatsApp = async () => {
    const partyName = party?.partyName || selectedParty?.partyName;
    if (!partyName) {
      toast.warning('पार्टी की जानकारी उपलब्ध नहीं है');
      return;
    }
    const balInfo = getNetBalanceInfo();
    const phone = party?.contactNo || selectedParty?.contactNo || '';
    const partyId = party?._id || selectedParty?._id;

    await sendLedgerPdfWhatsAppWithFallback({
      partyId,
      phone,
      partyName,
      amount: balInfo.amount,
      transactionType: balInfo.typeText,
      startDate,
      endDate,
      preferManual: true,
    });
  };

  const handleSendPendingDeliveryWhatsApp = async () => {
    const partyName = party?.partyName || selectedParty?.partyName;
    if (!partyName) {
      toast.warning('पार्टी की जानकारी उपलब्ध नहीं है');
      return;
    }
    let targetSilverSaudas = [];
    let targetGoldSaudas = [];
    if (saudaMetalFilter === 'silver') {
      targetSilverSaudas = (pendingSaudas || []).map(s => ({
        ...s,
        isGold: false,
        ratePer: 1000,
        saudaCategory: s.saudaCategory || 'kachi'
      }));
    } else if (saudaMetalFilter === 'gold') {
      targetGoldSaudas = (goldPendingSaudas || []).map(s => ({
        ...s,
        isGold: true,
        ratePer: s.ratePer || 10,
        goldCategory: s.goldCategory || 'fine',
        saudaCategory: s.goldCategory || 'fine'
      }));
    } else {
      targetSilverSaudas = (pendingSaudas || []).map(s => ({
        ...s,
        isGold: false,
        ratePer: 1000,
        saudaCategory: s.saudaCategory || 'kachi'
      }));
      targetGoldSaudas = (goldPendingSaudas || []).map(s => ({
        ...s,
        isGold: true,
        ratePer: s.ratePer || 10,
        goldCategory: s.goldCategory || 'fine',
        saudaCategory: s.goldCategory || 'fine'
      }));
    }

    const allPendingSaudas = [...targetSilverSaudas, ...targetGoldSaudas];
    if (allPendingSaudas.length === 0) {
      toast.info(`${partyName} का कोई बाकी सौदा नहीं है`);
      return;
    }

    const phone = party?.contactNo || selectedParty?.contactNo || '';
    const partyId = party?._id || selectedParty?._id;

    await sendPendingDeliveryWhatsApp({
      partyId,
      phone,
      partyName,
      pendingDelivery: {
        silverSummary: pendingSummary,
        goldSummary: goldPendingSummary,
        saudas: allPendingSaudas
      },
      preferManual: true,
    });
  };

  const handleOpenCloseSaudaModal = (sauda) => {
    setSelectedSaudaToClose(sauda);
    setCloseSaudaMode('current_delivered');
    setCustomAdjustedWeight(String(sauda.delivered || sauda.quantity || ''));
    setCloseSaudaRemark('');
    setCloseSaudaModalOpen(true);
  };

  const handleConfirmCloseSauda = async () => {
    if (!selectedSaudaToClose) return;
    setClosingSaudaLoading(true);
    try {
      const payload = {
        mode: closeSaudaMode,
        adjustedWeight: closeSaudaMode === 'adjust_weight' ? parseFloat(customAdjustedWeight) : undefined,
        remark: closeSaudaRemark || undefined,
      };

      const isGold = selectedSaudaToClose.isGold || !!selectedSaudaToClose.goldCategory;
      let res;
      if (isGold) {
        res = await goldService.closeOrAdjustGoldSauda(selectedSaudaToClose._id, payload);
      } else {
        res = await saudaService.closeSaudaOrAdjust(selectedSaudaToClose._id, payload);
      }
      toast.success(res?.message || 'Sauda closed successfully');
      setCloseSaudaModalOpen(false);
      setSelectedSaudaToClose(null);

      if (selectedParty) {
        const response = await partyService.getPartyLedger(selectedParty._id, startDate, endDate);
        setLedgerData(response?.data || response);
      }
    } catch (err) {
      console.error('Error closing sauda:', err);
      toast.error(err.response?.data?.message || 'Failed to close sauda');
    } finally {
      setClosingSaudaLoading(false);
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 1.5, md: 4 }, px: { xs: 1, sm: 2, md: 3 } }}>
      <Paper elevation={3} sx={{ p: { xs: 1.5, sm: 3, md: 4 } }}>
        <Typography variant="h4" sx={{ mb: { xs: 2, md: 3 }, fontWeight: 700, fontSize: { xs: '1.35rem', sm: '2rem', md: '2.125rem' }, color: '#6366f1' }}>
          Party Ledger
        </Typography>

        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', lg: 'row' },
            alignItems: { xs: 'stretch', lg: 'center' },
            gap: { xs: 1.25, lg: 1.5 },
            mb: { xs: 2.5, md: 4 },
          }}
        >
          {/* Filter Row: Party dropdown, From Date, To Date, Fetch & Clear in ONE row on mobile & desktop */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'row',
              flexWrap: 'nowrap',
              alignItems: 'center',
              gap: { xs: 0.75, sm: 1.25, md: 1.5 },
              flex: { lg: 1 },
              overflowX: { xs: 'auto', lg: 'visible' },
              py: { xs: 0.5, lg: 0 },
              '&::-webkit-scrollbar': { height: 4 },
              '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(99, 102, 241, 0.3)', borderRadius: 2 },
            }}
          >
            <Autocomplete
              size="small"
              sx={{
                flex: { xs: '1 0 120px', sm: '1.5 1 180px', md: '2 1 220px' },
                minWidth: { xs: 120, sm: 170 },
                '& .MuiInputBase-root': {
                  height: { xs: 38, md: 44 },
                  fontSize: { xs: '0.78rem', sm: '0.875rem' },
                },
                '& .MuiInputLabel-root': {
                  fontSize: { xs: '0.78rem', sm: '0.875rem' },
                },
              }}
              options={partySearchQuery ? partySearchResults : parties}
              getOptionLabel={(option) => option.partyName || ''}
              isOptionEqualToValue={(option, value) => option?._id === value?._id}
              value={selectedParty}
              onChange={(event, newValue) => {
                setSelectedParty(newValue);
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
                  label="Select Party"
                  variant="outlined"
                />
              )}
            />
            <TextField
              size="small"
              label="From Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{
                flex: { xs: '0 0 112px', sm: '1 1 140px', md: '1 1 150px' },
                minWidth: { xs: 112, sm: 135 },
                '& .MuiInputBase-root': {
                  height: { xs: 38, md: 44 },
                  fontSize: { xs: '0.72rem', sm: '0.85rem' },
                },
                '& .MuiInputBase-input': {
                  px: { xs: 0.75, sm: 1.25 },
                },
                '& .MuiInputLabel-root': {
                  fontSize: { xs: '0.74rem', sm: '0.875rem' },
                },
              }}
            />
            <TextField
              size="small"
              label="To Date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{
                flex: { xs: '0 0 112px', sm: '1 1 140px', md: '1 1 150px' },
                minWidth: { xs: 112, sm: 135 },
                '& .MuiInputBase-root': {
                  height: { xs: 38, md: 44 },
                  fontSize: { xs: '0.72rem', sm: '0.85rem' },
                },
                '& .MuiInputBase-input': {
                  px: { xs: 0.75, sm: 1.25 },
                },
                '& .MuiInputLabel-root': {
                  fontSize: { xs: '0.74rem', sm: '0.875rem' },
                },
              }}
            />
            <Button
              variant="contained"
              onClick={handleFetchLedger}
              disabled={!selectedParty}
              sx={{
                flex: '0 0 auto',
                height: { xs: 38, md: 44 },
                px: { xs: 1.25, sm: 2.5 },
                minWidth: { xs: 56, sm: 80 },
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                whiteSpace: 'nowrap',
                background: gradients.primary,
                fontWeight: 600,
              }}
            >
              Fetch
            </Button>
            {(startDate || endDate) && (
              <Button
                variant="outlined"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  if (selectedParty) {
                    (async () => {
                      const toastId = toast.loading('Fetching all ledger records...');
                      try {
                        const response = await partyService.getPartyLedger(selectedParty._id, '', '');
                        setLedgerData(response?.data || response);
                        toast.dismiss(toastId);
                        toast.success('All records loaded');
                      } catch (err) {
                        toast.dismiss(toastId);
                      }
                    })();
                  }
                }}
                sx={{
                  flex: '0 0 auto',
                  height: { xs: 38, md: 44 },
                  px: { xs: 1, sm: 2 },
                  minWidth: { xs: 50, sm: 70 },
                  whiteSpace: 'nowrap',
                  borderColor: '#6366f1',
                  color: '#6366f1',
                  fontWeight: 600,
                  fontSize: { xs: '0.75rem', sm: '0.82rem' },
                }}
              >
                Clear
              </Button>
            )}
          </Box>

          {/* Action Buttons Row */}
          {ledgerData && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'row',
                flexWrap: 'nowrap',
                alignItems: 'center',
                gap: { xs: 1, sm: 1.25 },
                flexShrink: 0,
              }}
            >
              <Tooltip title="Print Ledger">
                <Button
                  variant="contained"
                  onClick={handlePrint}
                  sx={{
                    flex: { xs: 1, lg: '0 0 auto' },
                    height: { xs: 38, md: 44 },
                    minWidth: { xs: 0, lg: 52 },
                    px: { xs: 1.5, lg: 2 },
                    background: gradients.success,
                  }}
                >
                  <PrintIcon fontSize="small" />
                </Button>
              </Tooltip>
              <Tooltip title="Bluetooth Print (Xprinter)">
                <Button
                  variant="contained"
                  onClick={handleBluetoothPrintLedger}
                  sx={{
                    flex: { xs: 1, lg: '0 0 auto' },
                    height: { xs: 38, md: 44 },
                    minWidth: { xs: 0, lg: 52 },
                    px: { xs: 1.5, lg: 2 },
                    bgcolor: '#0284c7',
                    '&:hover': { bgcolor: '#0369a1' },
                    color: '#fff',
                  }}
                >
                  <BluetoothIcon fontSize="small" />
                </Button>
              </Tooltip>
              <Tooltip title="WhatsApp Payment Reminder (Text) भेजें">
                <Button
                  variant="contained"
                  onClick={handleSendWhatsAppReminder}
                  sx={{
                    flex: { xs: 1, lg: '0 0 auto' },
                    height: { xs: 38, md: 44 },
                    minWidth: { xs: 0, lg: 52 },
                    px: { xs: 1.5, lg: 2 },
                    bgcolor: '#25D366',
                    '&:hover': { bgcolor: '#128C7E' },
                    color: '#fff',
                    fontWeight: 700,
                  }}
                >
                  <WhatsAppIcon fontSize="small" />
                </Button>
              </Tooltip>
              <Tooltip title="WhatsApp पर लेजर PDF भेजें (Normal WhatsApp)">
                <Button
                  variant="contained"
                  onClick={handleSendLedgerPdfWhatsApp}
                  sx={{
                    flex: { xs: 1, lg: '0 0 auto' },
                    height: { xs: 38, md: 44 },
                    minWidth: { xs: 0, lg: 68 },
                    px: { xs: 1.5, lg: 2 },
                    background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                    '&:hover': { background: 'linear-gradient(135deg, #047857 0%, #059669 100%)' },
                    color: '#fff',
                    fontWeight: 700,
                    gap: 0.5,
                  }}
                >
                  <WhatsAppIcon fontSize="small" />
                  <PdfIcon fontSize="small" />
                </Button>
              </Tooltip>
            </Box>
          )}
        </Box>

        {ledgerData && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 1.5, fontWeight: 600, fontSize: { xs: '1rem', sm: '1.25rem' }, color: '#475569', display: 'flex', alignItems: 'center', gap: 1 }}>
              <ScaleIcon sx={{ color: '#f59e0b', fontSize: { xs: '1.2rem', sm: '1.5rem' } }} />
              Bina Bhav Fine (Metal) Status
            </Typography>
            <Grid container spacing={{ xs: 1.25, sm: 2 }}>
              {[
                { key: 'kachi', label: 'Kachi Fine (कच्ची पग्गा)', data: fineSummary?.kachi, color: '#f59e0b' },
                { key: 'chorsa999', label: 'Chorsa 999 (चौरसा)', data: fineSummary?.chorsa999, color: '#6366f1' },
                { key: 'bank9999', label: 'Bank 9999 (बैंक)', data: fineSummary?.bank9999, color: '#10b981' },
                { key: 'gold-fine', label: 'Gold Fine 99.50 (सोना फाइन)', data: fineSummary?.goldFine, color: '#d97706', isGold: true },
              ].map((cat) => {
                const net = cat.data?.netFine || 0;
                const jama = cat.data?.jamaFine || 0;
                const leni = cat.data?.leniFine || 0;
                const isJama = net > 0.001;
                const isLeni = net < -0.001;
                const netColor = isJama ? '#10b981' : isLeni ? '#ef4444' : '#64748b';
                return (
                  <Grid size={{ xs: 6, sm: 6, md: 3 }} key={cat.key}>
                    <Card
                      variant="outlined"
                      sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        borderRadius: 2,
                        borderColor: cat.isGold ? '#fde047' : (isJama ? '#a7f3d0' : isLeni ? '#fecaca' : '#e2e8f0'),
                        bgcolor: cat.isGold
                          ? (isJama ? 'rgba(234, 179, 8, 0.06)' : isLeni ? 'rgba(239, 68, 68, 0.04)' : '#fffdf5')
                          : (isJama ? 'rgba(16, 185, 129, 0.04)' : isLeni ? 'rgba(239, 68, 68, 0.04)' : '#fafafa'),
                      }}
                    >
                      <CardContent
                        sx={{
                          p: { xs: 1.25, sm: 2 },
                          '&:last-child': { pb: { xs: 1.25, sm: 2 } },
                          display: 'flex',
                          flexDirection: 'column',
                          flexGrow: 1,
                        }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#334155', fontSize: { xs: '0.75rem', sm: '0.875rem' }, lineHeight: 1.25 }}>
                            {cat.label}
                          </Typography>
                          <Chip
                            label={isJama ? 'Jama (Deni Hai)' : isLeni ? 'Leni (Leni Hai)' : 'Nill'}
                            size="small"
                            sx={{
                              fontSize: { xs: '0.64rem', sm: '0.72rem' },
                              fontWeight: 700,
                              height: { xs: 20, sm: 22 },
                              bgcolor: isJama ? 'rgba(16, 185, 129, 0.15)' : isLeni ? 'rgba(239, 68, 68, 0.15)' : '#e2e8f0',
                              color: netColor,
                            }}
                          />
                        </Box>
                        <Typography variant="h5" sx={{ fontWeight: 700, color: netColor, mb: 0.5, fontSize: { xs: '1.15rem', sm: '1.5rem' } }}>
                          {Math.abs(net).toFixed(3)} <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>g</span>
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: { xs: 1, sm: 1.5 }, fontSize: { xs: '0.68rem', sm: '0.75rem' }, lineHeight: 1.35 }}>
                          Jama: {jama.toFixed(3)}g | Leni: {leni.toFixed(3)}g
                        </Typography>
                        <Button
                          size="small"
                          variant="outlined"
                          fullWidth
                          onClick={() => handleOpenBhavCutModal(null, cat.key)}
                          sx={{
                            mt: 'auto',
                            textTransform: 'none',
                            fontWeight: 600,
                            fontSize: { xs: '0.7rem', sm: '0.78rem' },
                            py: { xs: 0.35, sm: 0.4 },
                            px: { xs: 0.5, sm: 1.5 },
                            borderColor: cat.isGold ? '#d97706' : undefined,
                            color: cat.isGold ? '#b45309' : undefined,
                            '&:hover': {
                              borderColor: cat.isGold ? '#b45309' : undefined,
                              bgcolor: cat.isGold ? 'rgba(217, 119, 6, 0.08)' : undefined,
                            }
                          }}
                        >
                          Bhav Kaato (Rate Cut)
                        </Button>
                      </CardContent>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          </Box>
        )}

        {ledgerData && (
          <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
            <Tabs
              value={activeTab}
              onChange={(e, val) => setActiveTab(val)}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
            >
              <Tab
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <RupeeIcon fontSize="small" />
                    <span>Cash Ledger (रुपये का हिसाब)</span>
                  </Box>
                }
              />
              <Tab
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <ScaleIcon fontSize="small" />
                    <span>Fine / Metal Hisab (बिना भाव का फाइन)</span>
                    {uncutEntries.length > 0 && (
                      <Chip
                        label={`${uncutEntries.length} Pending`}
                        size="small"
                        color="warning"
                        sx={{ height: 20, fontSize: '0.7rem' }}
                      />
                    )}
                  </Box>
                }
              />
              <Tab
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <ScaleIcon fontSize="small" sx={{ color: '#d97706' }} />
                    <span>Gold Deliveries & Ledger (सोना डिलीवरी व खाता)</span>
                    {goldDeliveries.length > 0 && (
                      <Chip
                        label={`${goldDeliveries.length} Records`}
                        size="small"
                        sx={{ height: 20, fontSize: '0.7rem', bgcolor: '#fef3c7', color: '#b45309', fontWeight: 700 }}
                      />
                    )}
                  </Box>
                }
              />
            </Tabs>
          </Box>
        )}

        {ledgerData && activeTab === 0 && (entries.length > 0 || rawOpening > 0) && (
          <TableContainer component={Paper} elevation={1}>
            <Table>
              <TableHead>
                <TableRow sx={{ background: gradients.primary }}>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Date</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Description</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Fine (g)</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Debit (Aaya)</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Credit (Gya)</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Balance</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600, width: 50 }}></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow sx={{ background: 'rgba(0,0,0,0.04)' }}>
                  <TableCell>-</TableCell>
                  <TableCell>
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                      <strong>Opening Balance</strong>
                      {rawOpening > 0 && (
                        <Chip
                          label={isDena ? 'Dena' : 'Lena'}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            bgcolor: isDena ? 'rgba(236, 72, 153, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                            color: isDena ? '#be185d' : '#047857',
                          }}
                        />
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>-</TableCell>
                  <TableCell>{openingDebit > 0 ? openingDebit : '-'}</TableCell>
                  <TableCell>{openingCredit > 0 ? openingCredit : '-'}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{Math.trunc(totalDebit - totalCredit)}</TableCell>
                  <TableCell></TableCell>
                </TableRow>
                  {entries.map((entry, idx) => (
                    <React.Fragment key={idx}>
                      <TableRow key={idx}>
                      <TableCell>{formatDate(entry.date)}</TableCell>
                      <TableCell>
                        <Chip
                          label={entry.type}
                          size="small"
                          color={
                            entry.type === 'Purchase' || entry.type === 'Gold Purchase' ? 'primary' :
                            entry.type === 'Purchase Return' || entry.type === 'Gold Purchase Return' ? 'warning' :
                            entry.type === 'payment' ? 'success' :
                            entry.type === 'crosscut' ? 'info' :
                            entry.type === 'sales-return' || entry.type === 'Gold Sales Return' ? 'error' :
                            entry.type === 'credit-note' ? 'success' :
                            entry.type === 'debit-note' ? 'error' : 'secondary'
                          }
                          sx={{
                            mr: 1,
                            ...(entry.metal === 'gold' ? { bgcolor: '#fef3c7', color: '#b45309', border: '1px solid #fde047', fontWeight: 700 } : {})
                          }}
                        />
                        {entry.type === 'payment'
                          ? `${entry.paymentNo}${entry.remark ? ' - ' + entry.remark : ''}`
                          : entry.type === 'crosscut'
                            ? `${entry.targetSaudaNo} (${entry.targetSaudaType})`
                            : entry.type === 'credit-note' || entry.type === 'debit-note'
                              ? `${entry.noteNo}${entry.reason ? ' - ' + entry.reason : ''}`
                              : entry.invoiceNo}
                      </TableCell>
                      <TableCell>
                        {entry.type === 'payment'
                          ? '-'
                          : entry.type === 'crosscut'
                            ? `${entry.details?.reduce((sum, d) => sum + (d.crosscutQuantity || 0), 0)} g`
                            : entry.type === 'credit-note' || entry.type === 'debit-note'
                              ? (entry.fine ? `${entry.fine} g` : '-')
                              : (entry.totalFine != null ? `${Number(entry.totalFine).toFixed(entry.metal === 'gold' ? 3 : 1)} g` : '-')}
                      </TableCell>
                      <TableCell>
                        {(() => {
                          const d = getDebitAmount(entry);
                          return d > 0 ? d : '-';
                        })()}
                      </TableCell>
                      <TableCell>
                        {(() => {
                          const c = getCreditAmount(entry);
                          return c > 0 ? c : '-';
                        })()}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {(() => {
                          const debit = getDebitAmount(entry);
                          const credit = getCreditAmount(entry);
                          totalDebit += debit;
                          totalCredit += credit;
                          return Math.trunc(totalDebit - totalCredit);
                        })()}
                      </TableCell>
                      <TableCell>
                        {(entry.saudaCuts?.length > 0 || entry.type === 'crosscut' || entry.kachaItems?.length > 0) && (
                          <IconButton size="small" onClick={(e) => { e.stopPropagation(); toggleRow(idx); }}>
                            {expandedRows[idx] ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                          </IconButton>
                        )}
                      </TableCell>
                    </TableRow>
                    {(entry.saudaCuts?.length > 0 || entry.type === 'crosscut' || entry.kachaItems?.length > 0) && (
                      <TableRow>
                        <TableCell colSpan={7} sx={{ p: 0, border: 0 }}>
                          <Collapse in={expandedRows[idx]}>
                            <Box sx={{ p: 2, background: 'background.default' }}>
                              {entry.type === 'crosscut' ? (
                                <>
                                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Cross Cut Details</Typography>
                                  <Grid container spacing={2}>
                                    {entry.details?.map((detail, i) => {
                                      const isSourceBuy = detail.sourceSaudaType === 'purchase';
                                      const buyPrice = isSourceBuy ? detail.sourceRate : detail.targetRate;
                                      const sellPrice = isSourceBuy ? detail.targetRate : detail.sourceRate;
                                      return (
                                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={i}>
                                          <Box sx={{ p: 2, background: 'background.paper', borderRadius: 1, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                                            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>Source: {detail.sourceSaudaNo} ({detail.sourceSaudaType})</Typography>
                                            <Grid container spacing={1}>
                                              <Grid size={{ xs: 6 }}>
                                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>Qty:</Typography>
                                                <Typography variant="body2" sx={{ fontWeight: 600 }}>{detail.crosscutQuantity} g</Typography>
                                              </Grid>
                                              <Grid size={{ xs: 6 }}>
                                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>Buy Price:</Typography>
                                                <Typography variant="body2" sx={{ fontWeight: 600 }}>₹{buyPrice?.toLocaleString('en-IN')}</Typography>
                                              </Grid>
                                              <Grid size={{ xs: 6 }}>
                                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>Sell Price:</Typography>
                                                <Typography variant="body2" sx={{ fontWeight: 600 }}>₹{sellPrice?.toLocaleString('en-IN')}</Typography>
                                              </Grid>
                                              <Grid size={{ xs: 6 }}>
                                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>P/L:</Typography>
                                                <Typography variant="body2" sx={{ fontWeight: 600, color: detail.profitLoss >= 0 ? '#10b981' : '#ef4444' }}>
                                                  ₹{detail.profitLoss?.toLocaleString('en-IN')}
                                                </Typography>
                                              </Grid>
                                            </Grid>
                                          </Box>
                                        </Grid>
                                      );
                                    })}
                                  </Grid>
                                </>
                              ) : (
                                <>
                                  {entry.saudaCuts?.length > 0 && (
                                    <Box sx={{ mb: entry.kachaItems?.length > 0 ? 2 : 0 }}>
                                      <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                                        {entry.metal === 'gold' ? 'Gold Sauda Cuts' : 'Sauda Cuts'}
                                      </Typography>
                                      <Table size="small">
                                    <TableHead>
                                      <TableRow>
                                        <TableCell>Sauda No</TableCell>
                                        <TableCell>Date</TableCell>
                                        <TableCell>Booking Qty</TableCell>
                                        <TableCell>Delivered</TableCell>
                                        <TableCell>Rate</TableCell>
                                        <TableCell>Cut Fine</TableCell>
                                        <TableCell>Remaining Fine</TableCell>
                                        <TableCell>Balance (₹)</TableCell>
                                        <TableCell>Bhav Cut</TableCell>
                                      </TableRow>
                                    </TableHead>
                                    <TableBody>
                                      {entry.saudaCuts.map((cut, i) => {
                                        const remainingFine = cut.quantity - (cut.delivered || 0);
                                        const divisor = cut.ratePer || (entry.metal === 'gold' ? 10 : 1000);
                                        const bal = Math.trunc(cut.cutFine * (cut.rate / divisor));
                                        return (
                                          <TableRow key={i}>
                                            <TableCell>{cut.saudaNo}</TableCell>
                                            <TableCell>{formatDate(cut.saudaDate)}</TableCell>
                                            <TableCell>{cut.quantity}</TableCell>
                                            <TableCell>{(parseFloat(cut.delivered) || 0).toFixed(entry.metal === 'gold' ? 3 : 1)}</TableCell>
                                            <TableCell>₹{cut.rate}{entry.metal === 'gold' ? '/10g' : ''}</TableCell>
                                            <TableCell>{(parseFloat(cut.cutFine) || 0).toFixed(entry.metal === 'gold' ? 3 : 1)}</TableCell>
                                            <TableCell>{remainingFine.toFixed(entry.metal === 'gold' ? 3 : 1)}</TableCell>
                                            <TableCell sx={{ fontWeight: 600 }}>₹{bal.toLocaleString('en-IN')}</TableCell>
                                            <TableCell>
                                              {cut.isBhavCut === true ? (
                                                <Chip label="Bhav Cut" size="small" color="error" />
                                              ) : (
                                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>false</Typography>
                                              )}
                                            </TableCell>
                                          </TableRow>
                                        );
                                      })}
                                    </TableBody>
                                  </Table>
                                    </Box>
                                  )}
                                  {entry.kachaItems?.length > 0 && (
                                    <Box>
                                      <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600, color: '#92400e' }}>
                                        Kacha Items Breakdown
                                      </Typography>
                                      <Table size="small">
                                        <TableHead>
                                          <TableRow sx={{ bgcolor: '#fef3c7' }}>
                                            <TableCell sx={{ fontWeight: 600 }}>Item Description</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 600 }}>Gross Weight (g)</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 600 }}>Touch (%)</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 600 }}>Fine Weight (g)</TableCell>
                                          </TableRow>
                                        </TableHead>
                                        <TableBody>
                                          {entry.kachaItems.map((kItem, ki) => (
                                            <TableRow key={ki}>
                                              <TableCell>{kItem.description || kItem.item || `Item #${ki + 1}`}</TableCell>
                                              <TableCell align="right">{(parseFloat(kItem.weight) || 0).toFixed(3)}</TableCell>
                                              <TableCell align="right">{(parseFloat(kItem.touch) || 0).toFixed(2)}%</TableCell>
                                              <TableCell align="right" sx={{ fontWeight: 700 }}>{(parseFloat(kItem.fine) || 0).toFixed(3)}</TableCell>
                                            </TableRow>
                                          ))}
                                        </TableBody>
                                      </Table>
                                    </Box>
                                  )}
                                </>
                              )}
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
          )}

          {ledgerData && activeTab === 0 && (pendingSaudas.length > 0 || goldPendingSaudas.length > 0) && (
            <Box sx={{ mt: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#6366f1', display: 'flex', alignItems: 'center', gap: 1 }}>
                  Pending Saudas (बाकी सौदे - Silver & Gold)
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                  <Chip 
                    label={`${pendingSaudas.length + goldPendingSaudas.length} Total Pending (${pendingSaudas.length} Silver, ${goldPendingSaudas.length} Gold)`} 
                    color="warning" 
                    variant="outlined" 
                    size="small" 
                    sx={{ fontWeight: 600 }}
                  />
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<WhatsAppIcon />}
                    onClick={handleSendPendingDeliveryWhatsApp}
                    sx={{
                      fontWeight: 700,
                      textTransform: 'none',
                      borderRadius: 1.5,
                      bgcolor: '#25D366',
                      color: '#fff',
                      boxShadow: '0 2px 6px rgba(37, 211, 102, 0.3)',
                      '&:hover': { bgcolor: '#128C7E' },
                    }}
                  >
                    बाकी डिलीवरी WhatsApp पर भेजें
                  </Button>
                </Box>
              </Box>

              {/* Metal Filter Selector */}
              <Stack direction="row" spacing={1} sx={{ mb: 2.5, flexWrap: 'wrap', gap: 1 }}>
                <Chip
                  label={`All Metals (सभी - ${pendingSaudas.length + goldPendingSaudas.length})`}
                  color={saudaMetalFilter === 'all' ? 'primary' : 'default'}
                  variant={saudaMetalFilter === 'all' ? 'filled' : 'outlined'}
                  onClick={() => setSaudaMetalFilter('all')}
                  sx={{ fontWeight: 700, cursor: 'pointer' }}
                />
                <Chip
                  label={`Silver Saudas (चांदी - ${pendingSaudas.length})`}
                  variant={saudaMetalFilter === 'silver' ? 'filled' : 'outlined'}
                  onClick={() => setSaudaMetalFilter('silver')}
                  disabled={pendingSaudas.length === 0}
                  sx={{
                    fontWeight: 700,
                    cursor: pendingSaudas.length > 0 ? 'pointer' : 'default',
                    borderColor: '#6366f1',
                    bgcolor: saudaMetalFilter === 'silver' ? '#6366f1' : undefined,
                    color: saudaMetalFilter === 'silver' ? '#fff' : '#6366f1',
                  }}
                />
                <Chip
                  label={`Gold Saudas (सोना - ${goldPendingSaudas.length})`}
                  variant={saudaMetalFilter === 'gold' ? 'filled' : 'outlined'}
                  onClick={() => setSaudaMetalFilter('gold')}
                  disabled={goldPendingSaudas.length === 0}
                  sx={{
                    fontWeight: 700,
                    cursor: goldPendingSaudas.length > 0 ? 'pointer' : 'default',
                    borderColor: '#d97706',
                    bgcolor: saudaMetalFilter === 'gold' ? '#d97706' : undefined,
                    color: saudaMetalFilter === 'gold' ? '#fff' : '#d97706',
                  }}
                />
              </Stack>

              {/* ----------------- SILVER PENDING SAUDAS ----------------- */}
              {(saudaMetalFilter === 'all' || saudaMetalFilter === 'silver') && pendingSaudas.length > 0 && (
                <Box sx={{ mb: saudaMetalFilter === 'all' && goldPendingSaudas.length > 0 ? 4 : 0 }}>
                  {saudaMetalFilter === 'all' && (
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#4338ca', mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                      🥈 Silver Pending Saudas (चांदी के बाकी सौदे)
                    </Typography>
                  )}

                  {/* Overall Grand Total Pending Delivery Summary Card - Silver */}
                  <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: 2.5 }}>
                    <Grid size={{ xs: 6, sm: 4 }}>
                      <Card elevation={1} sx={{ height: '100%', borderLeft: '4px solid #2563eb', bgcolor: '#f0f7ff' }}>
                        <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                          <Typography variant="caption" sx={{ color: '#1e40af', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                            कुल खरीद बाकी (Purchase Pending)
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 700, color: '#1d4ed8', fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                            {(pendingSummary?.pQty ?? 0).toFixed(1)} <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>g</Typography>
                          </Typography>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.72rem', sm: '0.8rem' }, color: '#475569' }}>
                            <span>Avg भाव: <strong>₹{(pendingSummary?.pAvg ?? 0).toLocaleString('en-IN')}</strong></span>
                            <span>मूल्य: <strong>₹{(pendingSummary?.pAmt ?? 0).toLocaleString('en-IN')}</strong></span>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>

                    <Grid size={{ xs: 6, sm: 4 }}>
                      <Card elevation={1} sx={{ height: '100%', borderLeft: '4px solid #ea580c', bgcolor: '#fff7ed' }}>
                        <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                          <Typography variant="caption" sx={{ color: '#9a3412', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                            कुल बिक्री बाकी (Sales Pending)
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 700, color: '#c2410c', fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                            {(pendingSummary?.sQty ?? 0).toFixed(1)} <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>g</Typography>
                          </Typography>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.72rem', sm: '0.8rem' }, color: '#475569' }}>
                            <span>Avg भाव: <strong>₹{(pendingSummary?.sAvg ?? 0).toLocaleString('en-IN')}</strong></span>
                            <span>मूल्य: <strong>₹{(pendingSummary?.sAmt ?? 0).toLocaleString('en-IN')}</strong></span>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 4 }}>
                      <Card elevation={1} sx={{ 
                        height: '100%',
                        borderLeft: `4px solid ${pendingSummary?.isNetLeni ? '#2563eb' : (pendingSummary?.isNetDeni ? '#dc2626' : '#10b981')}`, 
                        bgcolor: pendingSummary?.isNetLeni ? '#eff6ff' : (pendingSummary?.isNetDeni ? '#fef2f2' : '#f0fdf4')
                      }}>
                        <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                          <Typography variant="caption" sx={{ 
                            color: pendingSummary?.isNetLeni ? '#1e40af' : (pendingSummary?.isNetDeni ? '#991b1b' : '#166534'), 
                            fontWeight: 700, 
                            textTransform: 'uppercase',
                            fontSize: { xs: '0.68rem', sm: '0.75rem' },
                            display: 'block',
                            lineHeight: 1.3,
                          }}>
                            नेट बाकी डिलीवरी (Net Pending)
                          </Typography>
                          <Typography variant="h6" sx={{ 
                            fontWeight: 700, 
                            fontSize: { xs: '1.05rem', sm: '1.25rem' },
                            mt: 0.25,
                            color: pendingSummary?.isNetLeni ? '#1d4ed8' : (pendingSummary?.isNetDeni ? '#b91c1c' : '#15803d')
                          }}>
                            {(pendingSummary?.absNet ?? 0).toFixed(1)} <Typography component="span" variant="body2" sx={{ fontWeight: 700 }}>
                              {pendingSummary?.isNetLeni ? 'g लेनी' : (pendingSummary?.isNetDeni ? 'g देनी' : 'g (बराबर)')}
                            </Typography>
                          </Typography>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.74rem', sm: '0.8rem' }, color: '#475569' }}>
                            <span>Avg भाव: <strong>{pendingSummary?.netAvg ? `₹${(pendingSummary.netAvg ?? 0).toLocaleString('en-IN')}` : '-'}</strong></span>
                            <span>{pendingSummary?.isNetLeni ? 'चांदी लेनी है' : (pendingSummary?.isNetDeni ? 'चांदी देनी है' : 'हिसाब चुकता')}</span>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  </Grid>

                  {/* Category Filter Chips for Silver */}
                  <Stack direction="row" spacing={1} sx={{ mb: 2.5, flexWrap: 'wrap', gap: 1 }}>
                    <Chip
                      label={`All Silver Categories (${pendingSaudas.length})`}
                      color={pendingCategoryFilter === 'all' ? 'primary' : 'default'}
                      variant={pendingCategoryFilter === 'all' ? 'filled' : 'outlined'}
                      onClick={() => setPendingCategoryFilter('all')}
                      sx={{ fontWeight: 700, cursor: 'pointer' }}
                    />
                    {(pendingSummary?.categories || []).map((cat) => (
                      <Chip
                        key={cat.key}
                        label={`${cat.label} (${cat.saudas?.length || 0})`}
                        variant={pendingCategoryFilter === cat.key ? 'filled' : 'outlined'}
                        onClick={() => setPendingCategoryFilter(cat.key)}
                        disabled={!cat.saudas || cat.saudas.length === 0}
                        sx={{
                          fontWeight: 700,
                          cursor: cat.saudas && cat.saudas.length > 0 ? 'pointer' : 'default',
                          borderColor: cat.color,
                          color: pendingCategoryFilter === cat.key ? '#fff' : (cat.saudas && cat.saudas.length > 0 ? cat.color : undefined),
                          bgcolor: pendingCategoryFilter === cat.key ? cat.color : undefined,
                        }}
                      />
                    ))}
                  </Stack>

                  {/* Render Silver Category Sections */}
                  {(pendingSummary?.categories || [])
                    .filter(cat => cat.saudas && cat.saudas.length > 0 && (pendingCategoryFilter === 'all' || pendingCategoryFilter === cat.key))
                    .map((cat) => (
                      <Paper 
                        key={cat.key} 
                        elevation={2} 
                        sx={{ 
                          mb: 3, 
                          p: { xs: 1.5, sm: 2.5 }, 
                          borderRadius: 2, 
                          border: `1px solid ${cat.color}40`,
                          background: 'rgba(255,255,255,0.9)'
                        }}
                      >
                        {/* Category Title Header */}
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: cat.color }} />
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: cat.color }}>
                              {cat.label}
                            </Typography>
                          </Box>
                          <Chip 
                            label={`${cat.saudas.length} सौदा / सौदे`} 
                            size="small" 
                            sx={{ bgcolor: cat.bg, color: cat.color, fontWeight: 700 }}
                          />
                        </Box>

                        {/* Stat Cards for this category */}
                        <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: 2.5 }}>
                          <Grid size={{ xs: 6, sm: 4 }}>
                            <Card elevation={1} sx={{ height: '100%', borderLeft: `4px solid #2563eb`, bgcolor: '#f0f7ff' }}>
                              <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                                <Typography variant="caption" sx={{ color: '#1e40af', fontWeight: 600, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                                  चांदी लेनी (Purchase Pending)
                                </Typography>
                                <Typography variant="h6" sx={{ fontWeight: 700, color: '#1d4ed8', fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                                  {(cat?.pQty ?? 0).toFixed(1)} <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>g</Typography>
                                </Typography>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.72rem', sm: '0.8rem' }, color: '#475569' }}>
                                  <span>Avg भाव: <strong>₹{(cat?.pAvg ?? 0).toLocaleString('en-IN')}</strong></span>
                                  <span>कुल: <strong>₹{(cat?.pAmt ?? 0).toLocaleString('en-IN')}</strong></span>
                                </Box>
                              </CardContent>
                            </Card>
                          </Grid>

                          <Grid size={{ xs: 6, sm: 4 }}>
                            <Card elevation={1} sx={{ height: '100%', borderLeft: `4px solid #ea580c`, bgcolor: '#fff7ed' }}>
                              <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                                <Typography variant="caption" sx={{ color: '#9a3412', fontWeight: 600, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                                  चांदी देनी (Sales Pending)
                                </Typography>
                                <Typography variant="h6" sx={{ fontWeight: 700, color: '#c2410c', fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                                  {(cat?.sQty ?? 0).toFixed(1)} <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>g</Typography>
                                </Typography>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.72rem', sm: '0.8rem' }, color: '#475569' }}>
                                  <span>Avg भाव: <strong>₹{(cat?.sAvg ?? 0).toLocaleString('en-IN')}</strong></span>
                                  <span>कुल: <strong>₹{(cat?.sAmt ?? 0).toLocaleString('en-IN')}</strong></span>
                                </Box>
                              </CardContent>
                            </Card>
                          </Grid>

                          <Grid size={{ xs: 12, sm: 4 }}>
                            <Card elevation={1} sx={{ 
                              height: '100%',
                              borderLeft: `4px solid ${cat?.isNetLeni ? '#2563eb' : (cat?.isNetDeni ? '#dc2626' : '#10b981')}`, 
                              bgcolor: cat?.isNetLeni ? '#eff6ff' : (cat?.isNetDeni ? '#fef2f2' : '#f0fdf4')
                            }}>
                              <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                                <Typography variant="caption" sx={{ 
                                  color: cat?.isNetLeni ? '#1e40af' : (cat?.isNetDeni ? '#991b1b' : '#166534'), 
                                  fontWeight: 600, 
                                  textTransform: 'uppercase',
                                  fontSize: { xs: '0.68rem', sm: '0.75rem' },
                                  display: 'block',
                                  lineHeight: 1.3,
                                }}>
                                  कुल बाकी चांदी (Net Pending)
                                </Typography>
                                <Typography variant="h6" sx={{ 
                                  fontWeight: 700, 
                                  fontSize: { xs: '1.05rem', sm: '1.25rem' },
                                  mt: 0.25,
                                  color: cat?.isNetLeni ? '#1d4ed8' : (cat?.isNetDeni ? '#b91c1c' : '#15803d')
                                }}>
                                  {(cat?.absNet ?? 0).toFixed(1)} <Typography component="span" variant="body2" sx={{ fontWeight: 600 }}>
                                    {cat?.isNetLeni ? 'g लेनी' : (cat?.isNetDeni ? 'g देनी' : 'g (बराबर)')}
                                  </Typography>
                                </Typography>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.74rem', sm: '0.8rem' }, color: '#475569' }}>
                                  <span>Net Avg भाव: <strong>{cat?.netAvg ? `₹${(cat.netAvg ?? 0).toLocaleString('en-IN')}` : '-'}</strong></span>
                                  <span>{cat?.isNetLeni ? 'Purchase Side' : (cat?.isNetDeni ? 'Sales Side' : 'बराबर')}</span>
                                </Box>
                              </CardContent>
                            </Card>
                          </Grid>
                        </Grid>

                        {/* Table for this category */}
                        <TableContainer component={Paper} elevation={1}>
                          <Table size="small">
                            <TableHead>
                              <TableRow sx={{ background: gradients.warningLight }}>
                                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sauda No</TableCell>
                                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Date</TableCell>
                                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Category</TableCell>
                                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Type</TableCell>
                                <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Total Qty (g)</TableCell>
                                <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Delivered (g)</TableCell>
                                <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Pending Qty (g)</TableCell>
                                <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Rate / भाव (₹)</TableCell>
                                <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Amount (₹)</TableCell>
                                <TableCell align="center" sx={{ color: '#fff', fontWeight: 600 }}>Action</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {cat.saudas.map((sauda, i) => {
                                const crossQty = parseFloat(sauda.crossQuantity) || 0;
                                const pQty = Math.max(0, (parseFloat(sauda.quantity) || 0) - (parseFloat(sauda.delivered) || 0) - crossQty);
                                const rate = parseFloat(sauda.rate) || 0;
                                const amt = Math.trunc((pQty * rate) / 1000);
                                const isPurchase = sauda.saudaType === 'purchase';

                                return (
                                  <TableRow key={i} hover sx={{ '&:nth-of-type(even)': { bgcolor: 'rgba(0,0,0,0.02)' } }}>
                                    <TableCell sx={{ fontWeight: 600 }}>{sauda.saudaNo}</TableCell>
                                    <TableCell>{formatDate(sauda.saudaDate)}</TableCell>
                                    <TableCell>
                                      <Chip 
                                        label={cat.label} 
                                        size="small" 
                                        variant="outlined"
                                        sx={{ fontWeight: 600, borderColor: cat.color, color: cat.color }}
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <Chip 
                                        label={isPurchase ? 'Purchase (लेनी)' : 'Sales (देनी)'} 
                                        size="small" 
                                        color={isPurchase ? 'primary' : 'warning'}
                                        sx={{ fontWeight: 600 }}
                                      />
                                    </TableCell>
                                    <TableCell align="right">{(parseFloat(sauda.quantity) || 0).toFixed(1)}</TableCell>
                                    <TableCell align="right">
                                      {(parseFloat(sauda.delivered) || 0).toFixed(1)}
                                      {crossQty > 0 && (
                                        <Typography variant="caption" display="block" sx={{ color: '#6366f1', fontWeight: 600 }}>
                                          Cross: {crossQty.toFixed(1)}
                                        </Typography>
                                      )}
                                    </TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 700, color: isPurchase ? '#1d4ed8' : '#c2410c' }}>
                                      {pQty.toFixed(1)}
                                    </TableCell>
                                    <TableCell align="right">₹{rate.toLocaleString('en-IN')}</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 600 }}>
                                      ₹{amt.toLocaleString('en-IN')}
                                    </TableCell>
                                    <TableCell align="center">
                                      <Button
                                        size="small"
                                        variant="outlined"
                                        color="error"
                                        onClick={() => handleOpenCloseSaudaModal(sauda)}
                                        sx={{ textTransform: 'none', py: 0.2, px: 1, fontSize: '0.75rem', fontWeight: 600, minWidth: 'auto' }}
                                      >
                                        क्लोज करें
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      </Paper>
                    ))}
                </Box>
              )}

              {/* ----------------- GOLD PENDING SAUDAS ----------------- */}
              {(saudaMetalFilter === 'all' || saudaMetalFilter === 'gold') && goldPendingSaudas.length > 0 && (
                <Box sx={{ mt: saudaMetalFilter === 'all' && pendingSaudas.length > 0 ? 3 : 0 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#b45309', mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                    🥇 Gold Pending Saudas (सोने के बाकी सौदे - Fine 99.50 & Kacha)
                  </Typography>

                  {/* Overall Grand Total Pending Delivery Summary Card - Gold */}
                  <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: 2.5 }}>
                    <Grid size={{ xs: 6, sm: 4 }}>
                      <Card elevation={1} sx={{ height: '100%', borderLeft: '4px solid #d97706', bgcolor: '#fffbeb' }}>
                        <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                          <Typography variant="caption" sx={{ color: '#92400e', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                            कुल सोना खरीद बाकी (Gold Buy Pending)
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 700, color: '#b45309', fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                            {(goldPendingSummary?.pQty ?? 0).toFixed(2)} <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>g</Typography>
                          </Typography>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.72rem', sm: '0.8rem' }, color: '#475569' }}>
                            <span>Avg भाव: <strong>₹{(goldPendingSummary?.pAvg ?? 0).toLocaleString('en-IN')}/10g</strong></span>
                            <span>मूल्य: <strong>₹{(goldPendingSummary?.pAmt ?? 0).toLocaleString('en-IN')}</strong></span>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>

                    <Grid size={{ xs: 6, sm: 4 }}>
                      <Card elevation={1} sx={{ height: '100%', borderLeft: '4px solid #ea580c', bgcolor: '#fff7ed' }}>
                        <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                          <Typography variant="caption" sx={{ color: '#9a3412', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                            कुल सोना बिक्री बाकी (Gold Sale Pending)
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 700, color: '#c2410c', fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                            {(goldPendingSummary?.sQty ?? 0).toFixed(2)} <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>g</Typography>
                          </Typography>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.72rem', sm: '0.8rem' }, color: '#475569' }}>
                            <span>Avg भाव: <strong>₹{(goldPendingSummary?.sAvg ?? 0).toLocaleString('en-IN')}/10g</strong></span>
                            <span>मूल्य: <strong>₹{(goldPendingSummary?.sAmt ?? 0).toLocaleString('en-IN')}</strong></span>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 4 }}>
                      <Card elevation={1} sx={{ 
                        height: '100%',
                        borderLeft: `4px solid ${goldPendingSummary?.isNetLeni ? '#2563eb' : (goldPendingSummary?.isNetDeni ? '#dc2626' : '#10b981')}`, 
                        bgcolor: goldPendingSummary?.isNetLeni ? '#eff6ff' : (goldPendingSummary?.isNetDeni ? '#fef2f2' : '#f0fdf4')
                      }}>
                        <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                          <Typography variant="caption" sx={{ 
                            color: goldPendingSummary?.isNetLeni ? '#1e40af' : (goldPendingSummary?.isNetDeni ? '#991b1b' : '#166534'), 
                            fontWeight: 700, 
                            textTransform: 'uppercase',
                            fontSize: { xs: '0.68rem', sm: '0.75rem' },
                            display: 'block',
                            lineHeight: 1.3,
                          }}>
                            नेट बाकी सोना (Net Pending Gold)
                          </Typography>
                          <Typography variant="h6" sx={{ 
                            fontWeight: 700, 
                            fontSize: { xs: '1.05rem', sm: '1.25rem' },
                            mt: 0.25,
                            color: goldPendingSummary?.isNetLeni ? '#1d4ed8' : (goldPendingSummary?.isNetDeni ? '#b91c1c' : '#15803d')
                          }}>
                            {(goldPendingSummary?.absNet ?? 0).toFixed(2)} <Typography component="span" variant="body2" sx={{ fontWeight: 700 }}>
                              {goldPendingSummary?.isNetLeni ? 'g लेना है' : (goldPendingSummary?.isNetDeni ? 'g देना है' : 'g (बराबर)')}
                            </Typography>
                          </Typography>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.74rem', sm: '0.8rem' }, color: '#475569' }}>
                            <span>Avg भाव: <strong>{goldPendingSummary?.netAvg ? `₹${(goldPendingSummary.netAvg ?? 0).toLocaleString('en-IN')}/10g` : '-'}</strong></span>
                            <span>{goldPendingSummary?.isNetLeni ? 'सोना लेना है' : (goldPendingSummary?.isNetDeni ? 'सोना देना है' : 'हिसाब चुकता')}</span>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  </Grid>

                  {/* Render Gold Category Sections */}
                  {(goldPendingSummary?.categories || [])
                    .filter(cat => cat.saudas && cat.saudas.length > 0)
                    .map((cat) => (
                      <Paper 
                        key={cat.key} 
                        elevation={2} 
                        sx={{ 
                          mb: 3, 
                          p: { xs: 1.5, sm: 2.5 }, 
                          borderRadius: 2, 
                          border: `1px solid ${cat.color || '#eab308'}40`,
                          background: 'rgba(255,255,255,0.95)'
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: cat.color || '#eab308' }} />
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: cat.color || '#b45309' }}>
                              {cat.label}
                            </Typography>
                          </Box>
                          <Chip 
                            label={`${cat.saudas.length} सौदा / सौदे`} 
                            size="small" 
                            sx={{ bgcolor: cat.bg || '#fef9c3', color: cat.color || '#b45309', fontWeight: 700 }}
                          />
                        </Box>

                        {/* Stat Cards for this category */}
                        <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: 2.5 }}>
                          <Grid size={{ xs: 6, sm: 4 }}>
                            <Card elevation={1} sx={{ height: '100%', borderLeft: `4px solid #2563eb`, bgcolor: '#f0f7ff' }}>
                              <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                                <Typography variant="caption" sx={{ color: '#1e40af', fontWeight: 600, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                                  सोना लेना (Purchase Pending)
                                </Typography>
                                <Typography variant="h6" sx={{ fontWeight: 700, color: '#1d4ed8', fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                                  {(cat?.pQty ?? 0).toFixed(2)} <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>g</Typography>
                                </Typography>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.72rem', sm: '0.8rem' }, color: '#475569' }}>
                                  <span>Avg भाव: <strong>₹{(cat?.pAvg ?? 0).toLocaleString('en-IN')}/10g</strong></span>
                                  <span>कुल: <strong>₹{(cat?.pAmt ?? 0).toLocaleString('en-IN')}</strong></span>
                                </Box>
                              </CardContent>
                            </Card>
                          </Grid>

                          <Grid size={{ xs: 6, sm: 4 }}>
                            <Card elevation={1} sx={{ height: '100%', borderLeft: `4px solid #ea580c`, bgcolor: '#fff7ed' }}>
                              <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                                <Typography variant="caption" sx={{ color: '#9a3412', fontWeight: 600, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                                  सोना देना (Sales Pending)
                                </Typography>
                                <Typography variant="h6" sx={{ fontWeight: 700, color: '#c2410c', fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                                  {(cat?.sQty ?? 0).toFixed(2)} <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>g</Typography>
                                </Typography>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.72rem', sm: '0.8rem' }, color: '#475569' }}>
                                  <span>Avg भाव: <strong>₹{(cat?.sAvg ?? 0).toLocaleString('en-IN')}/10g</strong></span>
                                  <span>कुल: <strong>₹{(cat?.sAmt ?? 0).toLocaleString('en-IN')}</strong></span>
                                </Box>
                              </CardContent>
                            </Card>
                          </Grid>

                          <Grid size={{ xs: 12, sm: 4 }}>
                            <Card elevation={1} sx={{ 
                              height: '100%',
                              borderLeft: `4px solid ${cat?.isNetLeni ? '#2563eb' : (cat?.isNetDeni ? '#dc2626' : '#10b981')}`, 
                              bgcolor: cat?.isNetLeni ? '#eff6ff' : (cat?.isNetDeni ? '#fef2f2' : '#f0fdf4')
                            }}>
                              <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                                <Typography variant="caption" sx={{ 
                                  color: cat?.isNetLeni ? '#1e40af' : (cat?.isNetDeni ? '#991b1b' : '#166534'), 
                                  fontWeight: 600, 
                                  textTransform: 'uppercase',
                                  fontSize: { xs: '0.68rem', sm: '0.75rem' },
                                  display: 'block',
                                  lineHeight: 1.3,
                                }}>
                                  कुल बाकी सोना (Net Pending)
                                </Typography>
                                <Typography variant="h6" sx={{ 
                                  fontWeight: 700, 
                                  fontSize: { xs: '1.05rem', sm: '1.25rem' },
                                  mt: 0.25,
                                  color: cat?.isNetLeni ? '#1d4ed8' : (cat?.isNetDeni ? '#b91c1c' : '#15803d')
                                }}>
                                  {(cat?.absNet ?? 0).toFixed(2)} <Typography component="span" variant="body2" sx={{ fontWeight: 600 }}>
                                    {cat?.isNetLeni ? 'g लेना है' : (cat?.isNetDeni ? 'g देना है' : 'g (बराबर)')}
                                  </Typography>
                                </Typography>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.5, mt: 0.5, fontSize: { xs: '0.74rem', sm: '0.8rem' }, color: '#475569' }}>
                                  <span>Net Avg: <strong>{cat?.netAvg ? `₹${(cat.netAvg ?? 0).toLocaleString('en-IN')}/10g` : '-'}</strong></span>
                                  <span>{cat?.isNetLeni ? 'खरीद पक्ष (Buy)' : (cat?.isNetDeni ? 'बिक्री पक्ष (Sell)' : 'बराबर')}</span>
                                </Box>
                              </CardContent>
                            </Card>
                          </Grid>
                        </Grid>

                        {/* Table for Gold Category */}
                        <TableContainer component={Paper} elevation={1}>
                          <Table size="small">
                            <TableHead>
                              <TableRow sx={{ background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)' }}>
                                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sauda No</TableCell>
                                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Date</TableCell>
                                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Category</TableCell>
                                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Type</TableCell>
                                <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Total Qty (g)</TableCell>
                                <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Delivered (g)</TableCell>
                                <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Pending Qty (g)</TableCell>
                                <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Rate / भाव (₹/10g)</TableCell>
                                <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Amount (₹)</TableCell>
                                <TableCell align="center" sx={{ color: '#fff', fontWeight: 600 }}>Action</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {cat.saudas.map((sauda, i) => {
                                const pQty = Math.max(0, (parseFloat(sauda.quantity) || 0) - (parseFloat(sauda.delivered) || 0));
                                const rate = parseFloat(sauda.rate) || 0;
                                const amt = Math.trunc((pQty * rate) / (sauda.ratePer || 10));
                                const isPurchase = sauda.saudaType === 'purchase';

                                return (
                                  <TableRow key={i} hover sx={{ '&:nth-of-type(even)': { bgcolor: 'rgba(0,0,0,0.02)' } }}>
                                    <TableCell sx={{ fontWeight: 600 }}>{sauda.saudaNo}</TableCell>
                                    <TableCell>{formatDate(sauda.saudaDate)}</TableCell>
                                    <TableCell>
                                      <Chip 
                                        label={cat.label} 
                                        size="small" 
                                        variant="outlined"
                                        sx={{ fontWeight: 600, borderColor: cat.color || '#eab308', color: cat.color || '#b45309' }}
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <Chip 
                                        label={isPurchase ? 'Purchase (लेना)' : 'Sales (देना)'} 
                                        size="small" 
                                        sx={{
                                          fontWeight: 700,
                                          bgcolor: isPurchase ? '#fef3c7' : '#fee2e2',
                                          color: isPurchase ? '#b45309' : '#b91c1c'
                                        }}
                                      />
                                    </TableCell>
                                    <TableCell align="right">{(parseFloat(sauda.quantity) || 0).toFixed(3)}</TableCell>
                                    <TableCell align="right">{(parseFloat(sauda.delivered) || 0).toFixed(3)}</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 700, color: isPurchase ? '#1d4ed8' : '#c2410c' }}>
                                      {pQty.toFixed(3)}
                                    </TableCell>
                                    <TableCell align="right">₹{rate.toLocaleString('en-IN')}</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 600 }}>
                                      ₹{amt.toLocaleString('en-IN')}
                                    </TableCell>
                                    <TableCell align="center">
                                      <Button
                                        size="small"
                                        variant="outlined"
                                        color="error"
                                        onClick={() => handleOpenCloseSaudaModal({ ...sauda, isGold: true })}
                                        sx={{ textTransform: 'none', py: 0.2, px: 1, fontSize: '0.75rem', fontWeight: 600, minWidth: 'auto' }}
                                      >
                                        क्लोज करें
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      </Paper>
                    ))}
                </Box>
              )}
            </Box>
          )}

          {ledgerData && activeTab === 0 && (
            <Box sx={{ mt: 4, p: { xs: 2, sm: 3 }, background: 'rgba(99, 102, 241, 0.04)', borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: '#6366f1' }}>
                Closing Balance
              </Typography>
              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, sm: 6, md: 7 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>Balance</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: (totalDebit - totalCredit) < 0 ? '#ef4444' : '#10b981' }}>{(() => {
                          const bal = Math.trunc(totalDebit - totalCredit);
                          return bal !== 0 ? (bal > 0 ? 'Adv jma ' + bal : 'Bal lena ' + Math.abs(bal)) : bal;
                        })()}</Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 5 }} sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="flex-end">
                    <Button
                      variant="outlined"
                      startIcon={<WhatsAppIcon />}
                      onClick={handleSendWhatsAppReminder}
                      sx={{
                        borderColor: '#25D366',
                        color: '#128C7E',
                        fontWeight: 600,
                        textTransform: 'none',
                        borderRadius: 2,
                        px: 2,
                        py: 1,
                        '&:hover': { borderColor: '#128C7E', bgcolor: 'rgba(37, 211, 102, 0.08)' }
                      }}
                    >
                      Text Reminder
                    </Button>
                    <Button
                      variant="contained"
                      startIcon={<PdfIcon />}
                      onClick={handleSendLedgerPdfWhatsApp}
                      sx={{
                        background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                        '&:hover': { background: 'linear-gradient(135deg, #047857 0%, #059669 100%)' },
                        fontWeight: 700,
                        textTransform: 'none',
                        borderRadius: 2,
                        px: 2.5,
                        py: 1,
                        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                      }}
                    >
                      WhatsApp Ledger PDF
                    </Button>
                  </Stack>
                </Grid>
              </Grid>
            </Box>
          )}

          {ledgerData && activeTab === 1 && (
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#6366f1' }}>
                  Pending Uncut Fine Entries (बिना भाव कटी फाइन का हिसाब)
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={() => handleOpenBhavCutModal(null, 'kachi')}
                  sx={{ background: gradients.primary, textTransform: 'none', px: 2 }}
                >
                  Naya Bhav Kaato
                </Button>
              </Box>

              {uncutEntries.length === 0 ? (
                <Paper sx={{ p: 4, textAlign: 'center', bgcolor: '#f8fafc', borderRadius: 2 }}>
                  <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                    Is party ka koi bhi bina bhav ka fine pending nahi hai. Sabhi transactions ka bhav cut chuka hai.
                  </Typography>
                </Paper>
              ) : (
                <TableContainer component={Paper} elevation={1}>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ background: gradients.primary }}>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Date</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Invoice / Ref No</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Metal Type</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Direction</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Total Fine (g)</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Settled Fine (g)</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Pending Uncut (g)</TableCell>
                        <TableCell sx={{ color: '#fff', fontWeight: 600, textAlign: 'center' }}>Action</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {uncutEntries.map((item, idx) => (
                        <TableRow key={idx} hover>
                          <TableCell>{formatDate(item.date)}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{item.invoiceNo || '-'}</TableCell>
                          <TableCell>
                            <Chip
                              label={item.categoryLabel || item.category}
                              size="small"
                              variant="outlined"
                              sx={{ fontWeight: 600 }}
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={item.directionLabel || item.direction}
                              size="small"
                              sx={{
                                fontWeight: 700,
                                bgcolor: item.direction === 'jama' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                color: item.direction === 'jama' ? '#047857' : '#b91c1c',
                              }}
                            />
                          </TableCell>
                          <TableCell>{(item.totalFine || 0).toFixed(3)} g</TableCell>
                          <TableCell>{(item.settledFine || 0).toFixed(3)} g</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: item.direction === 'jama' ? '#047857' : '#b91c1c' }}>
                            {(item.uncutFine || 0).toFixed(3)} g
                          </TableCell>
                          <TableCell sx={{ textAlign: 'center' }}>
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() => handleOpenBhavCutModal(item, item.category)}
                              sx={{
                                background: gradients.warningLight || '#f59e0b',
                                color: '#fff',
                                textTransform: 'none',
                                fontWeight: 600,
                                fontSize: '0.78rem',
                                px: 2,
                              }}
                            >
                              Bhav Kaato
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}

          {ledgerData && activeTab === 2 && (
            <Box sx={{ mt: 2 }}>
              {/* Summary Header Cards */}
              <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: 3 }}>
                <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                  <Card elevation={1} sx={{ height: '100%', borderLeft: '4px solid #6366f1', bgcolor: '#f8fafc' }}>
                    <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                      <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                        Opening Gold Balance (शुरुआती सोना)
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#334155', fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                        {(Math.abs(Number(party?.openingGoldBalance || 0))).toFixed(3)} <span style={{ fontSize: '0.8rem' }}>g</span>
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>
                        {party?.openingGoldBalanceType === 'dena' ? 'Dena (पार्टी को देना)' : 'Lena (पार्टी से लेना)'}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                  <Card elevation={1} sx={{ height: '100%', borderLeft: '4px solid #10b981', bgcolor: '#f0fdf4' }}>
                    <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                      <Typography variant="caption" sx={{ color: '#166534', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                        Total Gold Inward / Buy (कुल आवक फाइन)
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#15803d', fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                        {(summary?.totalGoldPurchaseFine || 0).toFixed(3)} <span style={{ fontSize: '0.8rem' }}>g</span>
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#166534', fontWeight: 500, fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>
                        Gross: {(summary?.totalGoldPurchaseGross || 0).toFixed(3)} g
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                  <Card elevation={1} sx={{ height: '100%', borderLeft: '4px solid #ea580c', bgcolor: '#fff7ed' }}>
                    <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                      <Typography variant="caption" sx={{ color: '#9a3412', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                        Total Gold Outward / Sale (कुल जावक फाइन)
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#c2410c', fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                        {(summary?.totalGoldSalesFine || 0).toFixed(3)} <span style={{ fontSize: '0.8rem' }}>g</span>
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#9a3412', fontWeight: 500, fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>
                        Gross: {(summary?.totalGoldSalesGross || 0).toFixed(3)} g
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                  {(() => {
                    const netG = fineSummary?.goldFine?.netFine || 0;
                    const isJ = netG > 0.001;
                    const isL = netG < -0.001;
                    const col = isJ ? '#10b981' : isL ? '#ef4444' : '#64748b';
                    return (
                      <Card elevation={1} sx={{ height: '100%', borderLeft: `4px solid ${col}`, bgcolor: isJ ? 'rgba(16, 185, 129, 0.06)' : isL ? 'rgba(239, 68, 68, 0.06)' : '#fafafa' }}>
                        <CardContent sx={{ py: { xs: 1.25, sm: 1.5 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.5 } } }}>
                          <Typography variant="caption" sx={{ color: col, fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.66rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
                            Net Gold Balance (शुद्ध बाकी सोना)
                          </Typography>
                          <Typography variant="h6" sx={{ fontWeight: 700, color: col, fontSize: { xs: '1.05rem', sm: '1.25rem' }, mt: 0.25 }}>
                            {Math.abs(netG).toFixed(3)} <span style={{ fontSize: '0.8rem' }}>g</span>
                          </Typography>
                          <Typography variant="caption" sx={{ color: col, fontWeight: 700, fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>
                            {isJ ? 'जमा (पार्टी को देना है)' : (isL ? 'लेना (पार्टी से लेना है)' : 'बराबर')}
                          </Typography>
                        </CardContent>
                      </Card>
                    );
                  })()}
                </Grid>
              </Grid>

              {/* Gold Deliveries Table */}
              {(() => {
                const gList = entries.filter(e => e.metal === 'gold');
                if (gList.length === 0) {
                  return (
                    <Paper sx={{ p: 4, textAlign: 'center', bgcolor: '#f8fafc', borderRadius: 2 }}>
                      <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                        इस पार्टी के लिए चुनी गई अवधि में सोने की कोई डिलीवरी (आवक / जावक) रिकॉर्ड नहीं है।
                      </Typography>
                    </Paper>
                  );
                }
                return (
                  <TableContainer component={Paper} elevation={1}>
                    <Table>
                      <TableHead>
                        <TableRow sx={{ background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)' }}>
                          <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Date</TableCell>
                          <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Type</TableCell>
                          <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Invoice No</TableCell>
                          <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Gold Category</TableCell>
                          <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Gross Wt (g)</TableCell>
                          <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Fine Wt (g)</TableCell>
                          <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Rate (₹/10g)</TableCell>
                          <TableCell align="right" sx={{ color: '#fff', fontWeight: 600 }}>Amount (₹)</TableCell>
                          <TableCell sx={{ color: '#fff', fontWeight: 600, width: 50 }}></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {gList.map((entry, gIdx) => {
                          const isBuy = entry.type === 'Gold Purchase';
                          const isSale = entry.type === 'Gold Sales';
                          const rowKey = `gold-${gIdx}`;
                          const hasDetails = (entry.saudaCuts && entry.saudaCuts.length > 0) || (entry.kachaItems && entry.kachaItems.length > 0);
                          return (
                            <React.Fragment key={gIdx}>
                              <TableRow hover>
                                <TableCell>{formatDate(entry.date)}</TableCell>
                                <TableCell>
                                  <Chip
                                    label={entry.type}
                                    size="small"
                                    sx={{
                                      fontWeight: 700,
                                      bgcolor: isBuy ? '#fef3c7' : (isSale ? '#ffedd5' : '#fee2e2'),
                                      color: isBuy ? '#b45309' : (isSale ? '#c2410c' : '#b91c1c'),
                                    }}
                                  />
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>{entry.invoiceNo}</TableCell>
                                <TableCell>
                                  <Chip
                                    label={entry.goldType === 'kacha' ? 'Gold Kacha' : 'Fine 99.50'}
                                    size="small"
                                    variant="outlined"
                                    sx={{ fontWeight: 600, borderColor: '#f59e0b', color: '#b45309' }}
                                  />
                                </TableCell>
                                <TableCell align="right">{(entry.totalWeight || 0).toFixed(3)} g</TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700, color: isBuy ? '#15803d' : '#c2410c' }}>
                                  {(entry.totalFine || 0).toFixed(3)} g
                                </TableCell>
                                <TableCell align="right">
                                  {entry.rate ? `₹${entry.rate.toLocaleString('en-IN')}` : '-'}
                                </TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700 }}>
                                  {entry.amount ? `₹${Math.trunc(entry.amount).toLocaleString('en-IN')}` : '-'}
                                </TableCell>
                                <TableCell>
                                  {hasDetails && (
                                    <IconButton size="small" onClick={() => toggleRow(rowKey)}>
                                      {expandedRows[rowKey] ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                                    </IconButton>
                                  )}
                                </TableCell>
                              </TableRow>
                              {hasDetails && (
                                <TableRow>
                                  <TableCell colSpan={9} sx={{ p: 0, border: 0 }}>
                                    <Collapse in={expandedRows[rowKey]}>
                                      <Box sx={{ p: 2, background: '#fffbeb', borderBottom: '1px solid #fde68a' }}>
                                        {entry.saudaCuts && entry.saudaCuts.length > 0 && (
                                          <Box sx={{ mb: entry.kachaItems?.length > 0 ? 2 : 0 }}>
                                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700, color: '#92400e' }}>
                                              Gold Sauda Cuts (सौदा कटिंग विवरण)
                                            </Typography>
                                            <Table size="small">
                                              <TableHead>
                                                <TableRow sx={{ bgcolor: '#fef3c7' }}>
                                                  <TableCell sx={{ fontWeight: 600 }}>Sauda No</TableCell>
                                                  <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                                                  <TableCell align="right" sx={{ fontWeight: 600 }}>Booked Qty (g)</TableCell>
                                                  <TableCell align="right" sx={{ fontWeight: 600 }}>Delivered (g)</TableCell>
                                                  <TableCell align="right" sx={{ fontWeight: 600 }}>Rate (₹/10g)</TableCell>
                                                  <TableCell align="right" sx={{ fontWeight: 600 }}>Cut Fine (g)</TableCell>
                                                  <TableCell align="right" sx={{ fontWeight: 600 }}>Amount (₹)</TableCell>
                                                  <TableCell align="center" sx={{ fontWeight: 600 }}>Bhav Cut</TableCell>
                                                </TableRow>
                                              </TableHead>
                                              <TableBody>
                                                {entry.saudaCuts.map((cut, ci) => (
                                                  <TableRow key={ci}>
                                                    <TableCell sx={{ fontWeight: 600 }}>{cut.saudaNo}</TableCell>
                                                    <TableCell>{formatDate(cut.saudaDate)}</TableCell>
                                                    <TableCell align="right">{(parseFloat(cut.quantity) || 0).toFixed(3)}</TableCell>
                                                    <TableCell align="right">{(parseFloat(cut.delivered) || 0).toFixed(3)}</TableCell>
                                                    <TableCell align="right">₹{cut.rate?.toLocaleString('en-IN')}</TableCell>
                                                    <TableCell align="right" sx={{ fontWeight: 700 }}>{(parseFloat(cut.cutFine) || 0).toFixed(3)}</TableCell>
                                                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                                                      ₹{(cut.amount || Math.trunc((cut.cutFine * cut.rate) / (cut.ratePer || 10))).toLocaleString('en-IN')}
                                                    </TableCell>
                                                    <TableCell align="center">
                                                      {cut.isBhavCut ? (
                                                        <Chip label="Bhav Cut" size="small" color="error" sx={{ height: 20, fontSize: '0.7rem' }} />
                                                      ) : (
                                                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>Normal</Typography>
                                                      )}
                                                    </TableCell>
                                                  </TableRow>
                                                ))}
                                              </TableBody>
                                            </Table>
                                          </Box>
                                        )}
                                        {entry.kachaItems && entry.kachaItems.length > 0 && (
                                          <Box>
                                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700, color: '#92400e' }}>
                                              Kacha Breakdown Items (कच्चे सोने का विवरण)
                                            </Typography>
                                            <Table size="small">
                                              <TableHead>
                                                <TableRow sx={{ bgcolor: '#fef3c7' }}>
                                                  <TableCell sx={{ fontWeight: 600 }}>Item Description</TableCell>
                                                  <TableCell align="right" sx={{ fontWeight: 600 }}>Gross Weight (g)</TableCell>
                                                  <TableCell align="right" sx={{ fontWeight: 600 }}>Touch (%)</TableCell>
                                                  <TableCell align="right" sx={{ fontWeight: 600 }}>Fine Weight (g)</TableCell>
                                                </TableRow>
                                              </TableHead>
                                              <TableBody>
                                                {entry.kachaItems.map((kItem, ki) => (
                                                  <TableRow key={ki}>
                                                    <TableCell>{kItem.description || kItem.item || `Item #${ki + 1}`}</TableCell>
                                                    <TableCell align="right">{(parseFloat(kItem.weight) || 0).toFixed(3)}</TableCell>
                                                    <TableCell align="right">{(parseFloat(kItem.touch) || 0).toFixed(2)}%</TableCell>
                                                    <TableCell align="right" sx={{ fontWeight: 700 }}>{(parseFloat(kItem.fine) || 0).toFixed(3)}</TableCell>
                                                  </TableRow>
                                                ))}
                                              </TableBody>
                                            </Table>
                                          </Box>
                                        )}
                                      </Box>
                                    </Collapse>
                                  </TableCell>
                                </TableRow>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                );
              })()}
            </Box>
          )}

          {selectedParty && !ledgerData && (
          <Box sx={{ mt: 4, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Select date range and click Fetch to view ledger
            </Typography>
          </Box>
        )}
      </Paper>

      {/* Bhav Cut Dialog */}
      <Dialog
        open={bhavCutModalOpen}
        onClose={() => !bhavCutSubmitting && setBhavCutModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, color: '#6366f1', pb: 1 }}>
          Bhav Kaatein (Rate Cut)
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 400, mt: 0.5 }}>
            Party: <strong>{selectedParty?.partyName}</strong>
            {bhavCutForm.invoiceNo && (
              <span> | Ref: <strong>#{bhavCutForm.invoiceNo}</strong></span>
            )}
          </Typography>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Date"
                  type="date"
                  value={bhavCutForm.date}
                  onChange={(e) => setBhavCutForm({ ...bhavCutForm, date: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={bhavCutForm.category}
                    label="Category"
                    onChange={(e) => setBhavCutForm({ ...bhavCutForm, category: e.target.value })}
                  >
                    <MenuItem value="kachi">Kachi (कच्ची पग्गा)</MenuItem>
                    <MenuItem value="chorsa999">Chorsa 999 (चौरसा)</MenuItem>
                    <MenuItem value="bank9999">Bank 9999 (बैंक)</MenuItem>
                    <MenuItem value="gold-fine">Gold Fine 99.50 (सोना फाइन)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            <FormControl fullWidth>
              <InputLabel>Sauda Type (Direction)</InputLabel>
              <Select
                value={bhavCutForm.saudaType}
                label="Sauda Type (Direction)"
                onChange={(e) => setBhavCutForm({ ...bhavCutForm, saudaType: e.target.value })}
              >
                <MenuItem value="purchase">Purchase (जमा फाइन का भाव - पार्टी को रुपये देने हैं)</MenuItem>
                <MenuItem value="sales">Sales (लेनी फाइन का भाव - पार्टी से रुपये लेने हैं)</MenuItem>
              </Select>
            </FormControl>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Fine Weight (g)"
                  type="number"
                  value={bhavCutForm.fine}
                  onChange={(e) => setBhavCutForm({ ...bhavCutForm, fine: e.target.value })}
                  InputProps={{
                    endAdornment: <InputAdornment position="end">g</InputAdornment>,
                  }}
                  helperText={bhavCutForm.maxFine > 0 ? `Max pending: ${bhavCutForm.maxFine.toFixed(3)} g` : ''}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label={
                    bhavCutForm.category === 'gold-fine' || bhavCutForm.category === 'gold'
                      ? "Rate / भाव (₹ per 10g)"
                      : "Rate / भाव (₹ per kg / 1000g)"
                  }
                  type="number"
                  value={bhavCutForm.rate}
                  onChange={(e) => setBhavCutForm({ ...bhavCutForm, rate: e.target.value })}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                  }}
                />
              </Grid>
            </Grid>

            {/* Calculated Cash Box */}
            {(() => {
              const fineVal = parseFloat(bhavCutForm.fine) || 0;
              const rateVal = parseFloat(bhavCutForm.rate) || 0;
              const isGold = bhavCutForm.category === 'gold-fine' || bhavCutForm.category === 'gold';
              const divisor = isGold ? 10 : 1000;
              const totalCash = Math.trunc(fineVal * rateVal / divisor);
              return (
                <Box sx={{ p: 2, bgcolor: isGold ? '#fefce8' : '#f0fdf4', borderRadius: 2, border: `1px solid ${isGold ? '#fde047' : '#bbf7d0'}` }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: isGold ? '#854d0e' : '#166534' }}>
                      Total Cash Amount (रुपये):
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: isGold ? '#a16207' : '#15803d' }}>
                      ₹{totalCash.toLocaleString('en-IN')}
                    </Typography>
                  </Box>
                  <Typography variant="caption" sx={{ color: isGold ? '#854d0e' : '#166534', display: 'block', mt: 0.5 }}>
                    Yeh amount Party ke Cash Ledger me {bhavCutForm.saudaType === 'purchase' ? 'Debit (Dena / पार्टी को देना)' : 'Credit (Lena / पार्टी से लेना)'} me add hoga.
                  </Typography>
                </Box>
              );
            })()}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={() => setBhavCutModalOpen(false)}
            disabled={bhavCutSubmitting}
            sx={{ textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSubmitBhavCut}
            disabled={bhavCutSubmitting}
            sx={{ background: gradients.primary, textTransform: 'none', px: 3 }}
          >
            {bhavCutSubmitting ? <CircularProgress size={24} color="inherit" /> : 'Confirm Bhav Cut'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Close / Adjust Sauda Modal */}
      <Dialog 
        open={closeSaudaModalOpen} 
        onClose={() => !closingSaudaLoading && setCloseSaudaModalOpen(false)} 
        maxWidth="sm" 
        fullWidth
      >
        <DialogTitle sx={{ background: 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)', color: '#fff', fontWeight: 700 }}>
          🔒 सौदा पूरा क्लोज करें (Full Deliver / Adjust)
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {selectedSaudaToClose && (
            <Stack spacing={2.5}>
              <Box sx={{ p: 2, bgcolor: '#fef2f2', borderRadius: 2, border: '1px solid #fecaca' }}>
                <Grid container spacing={1.5} sx={{ fontSize: '0.875rem' }}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">सौदा नंबर:</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 700 }}>{selectedSaudaToClose.saudaNo}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">कैटेगरी / प्रकार:</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600, textTransform: 'capitalize' }}>
                      {selectedSaudaToClose.goldCategory
                        ? (selectedSaudaToClose.goldCategory === 'fine' ? 'Gold Fine 99.50' : 'Gold Kacha')
                        : (selectedSaudaToClose.saudaCategory || 'kachi')} ({selectedSaudaToClose.saudaType === 'purchase' ? 'लेनी / Purchase' : 'देनी / Sales'})
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Typography variant="body2" color="text.secondary">कुल बुक वजन:</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      {(parseFloat(selectedSaudaToClose.quantity) || 0).toFixed(selectedSaudaToClose.isGold || selectedSaudaToClose.goldCategory ? 3 : 1)}g
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Typography variant="body2" color="text.secondary">डिलीवर हुआ:</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600, color: '#16a34a' }}>
                      {(parseFloat(selectedSaudaToClose.delivered) || 0).toFixed(selectedSaudaToClose.isGold || selectedSaudaToClose.goldCategory ? 3 : 1)}g
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Typography variant="body2" color="text.secondary">पेंडिंग वजन:</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 700, color: '#dc2626' }}>
                      {Math.max(0, (parseFloat(selectedSaudaToClose.quantity) || 0) - (parseFloat(selectedSaudaToClose.delivered) || 0) - (parseFloat(selectedSaudaToClose.crossQuantity) || 0)).toFixed(selectedSaudaToClose.isGold || selectedSaudaToClose.goldCategory ? 3 : 1)}g
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="body2" color="text.secondary">
                      सौदा भाव: <strong>₹{(parseFloat(selectedSaudaToClose.rate) || 0).toLocaleString('en-IN')}{selectedSaudaToClose.isGold || selectedSaudaToClose.goldCategory ? ' /10g' : ''}</strong>
                    </Typography>
                  </Grid>
                </Grid>
              </Box>

              <FormControl component="fieldset">
                <FormLabel component="legend" sx={{ fontWeight: 600, color: '#1e293b', mb: 1 }}>
                  क्लोज करने का तरीका चुनें:
                </FormLabel>
                <RadioGroup
                  value={closeSaudaMode}
                  onChange={(e) => setCloseSaudaMode(e.target.value)}
                >
                  <FormControlLabel
                    value="current_delivered"
                    control={<Radio color="error" />}
                    label={
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          मौजूदा डिलीवरी ({(parseFloat(selectedSaudaToClose.delivered) || 0).toFixed(selectedSaudaToClose.isGold || selectedSaudaToClose.goldCategory ? 3 : 1)}g) पर क्लोज करें
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          सौदा कुल वजन को डिलीवर वजन के बराबर सेट किया जाएगा और स्टेटस Delivered (क्लोज) हो जाएगा (0g पेंडिंग)।
                        </Typography>
                      </Box>
                    }
                    sx={{ alignItems: 'flex-start', mb: 1 }}
                  />
                  <FormControlLabel
                    value="adjust_weight"
                    control={<Radio color="error" />}
                    label={
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          कस्टम वजन (Custom Weight) डालकर क्लोज करें
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          अपनी पसंद का कुल डिलीवर वजन सेट करें। सौदा पूरा Delivered क्लोज हो जाएगा।
                        </Typography>
                      </Box>
                    }
                    sx={{ alignItems: 'flex-start', mb: 1 }}
                  />
                  <FormControlLabel
                    value="force_close"
                    control={<Radio color="error" />}
                    label={
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          पूरे वजन ({(parseFloat(selectedSaudaToClose.quantity) || 0).toFixed(selectedSaudaToClose.isGold || selectedSaudaToClose.goldCategory ? 3 : 1)}g) को डिलीवर मानकर क्लोज करें
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          सौदा का 100% वजन Delivered मार्क हो जाएगा।
                        </Typography>
                      </Box>
                    }
                    sx={{ alignItems: 'flex-start' }}
                  />
                </RadioGroup>
              </FormControl>

              {closeSaudaMode === 'adjust_weight' && (
                <TextField
                  fullWidth
                  label="अंतिम डिलीवर वजन (Grams)"
                  type="number"
                  value={customAdjustedWeight}
                  onChange={(e) => setCustomAdjustedWeight(e.target.value)}
                  placeholder="उदा. 49.90 या 50.15"
                  helperText="सौदा की मात्रा इस वजन पर सेट होगी और पेंडिंग 0g हो जाएगा"
                  InputProps={{
                    endAdornment: <InputAdornment position="end">g</InputAdornment>,
                  }}
                  autoFocus
                />
              )}

              <TextField
                fullWidth
                label="रिमार्क / कारण (वैकल्पिक)"
                value={closeSaudaRemark}
                onChange={(e) => setCloseSaudaRemark(e.target.value)}
                placeholder="उदा. 10g कम/ज्यादा वजन पर पार्टी की सहमति से क्लोज किया"
                multiline
                rows={2}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={() => setCloseSaudaModalOpen(false)}
            disabled={closingSaudaLoading}
            sx={{ textTransform: 'none' }}
          >
            रद्द करें (Cancel)
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmCloseSauda}
            disabled={closingSaudaLoading}
            sx={{ textTransform: 'none', px: 3, fontWeight: 600 }}
          >
            {closingSaudaLoading ? <CircularProgress size={24} color="inherit" /> : 'सौदा क्लोज करें'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default PartyLedger;

const printStyle = document.createElement('style');
printStyle.textContent = `
  @media print {
    @page {
      size: A4;
      margin: 14mm 5mm 12mm 5mm;
      @top-center { content: "Party Ledger"; font-size: 9pt; border-bottom: 1px solid #000; padding-bottom: 2px; }
      @bottom-center { content: "Page " counter(page); font-size: 8pt; }
    }
    body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; margin: 0; padding: 0; }
    .no-print, button, .MuiButton-root, .MuiIconButton-root, .MuiAutocomplete-root, .MuiTextField-root, .MuiDialog-root { display: none !important; }
    .MuiContainer-root { max-width: 100% !important; padding: 0 !important; margin: 0 !important; }
    table { font-size: 9pt !important; width: 100% !important; border-collapse: collapse !important; }
    thead { display: table-header-group; }
    th { font-size: 9pt !important; padding: 2px !important; border: 1px solid #000 !important; background: none !important; }
    td { font-size: 9pt !important; padding: 2px !important; border: 1px solid #ccc !important; }
    tr { page-break-inside: avoid; }
    h1, h2, h3, h4, h5, h6 { margin: 2px 0 !important; font-size: 11pt !important; font-weight: normal !important; }
    p, span, div { font-size: 9pt !important; }
  }
`;
document.head.appendChild(printStyle);
