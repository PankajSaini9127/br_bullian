import React, { useState, useEffect } from 'react';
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
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Autocomplete,
  Stack,
  Card,
  InputAdornment,
  Pagination,
  Tooltip,
  Divider,
  CircularProgress,
  Radio,
  RadioGroup,
  FormControlLabel
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  Receipt as ReceiptIcon,
  CheckCircle as CheckCircleIcon,
  TrendingDown as CutIcon,
  WhatsApp as WhatsAppIcon,
  Bluetooth as BluetoothIcon
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { printGoldInvoiceEscPos } from '../utils/bluetoothPrinter';
import goldService from '../services/goldService';
import partyService from '../services/partyService';
import { sendGoldDeliveryWhatsAppWithFallback } from '../utils/whatsappHelper';
import { useThemeMode } from '../context/ThemeContext';
import { gradients } from '../theme';
import SaveConfirmDialog from '../components/SaveConfirmDialog';

const round2 = (val) => Math.round((Number(val) || 0) * 100) / 100;
const getTodayLocal = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const GoldPurchase = () => {
  const { mode, modeColors: mc } = useThemeMode();
  const isDark = mode === 'dark';
  const goldAccent = mc?.gold?.accent || (isDark ? '#fbbf24' : '#d97706');
  const goldBg = mc?.gold?.bg || (isDark ? 'rgba(245, 158, 11, 0.12)' : '#fffbeb');
  const goldBorder = mc?.gold?.border || (isDark ? 'rgba(245, 158, 11, 0.28)' : '#fde68a');
  const [invoices, setInvoices] = useState([]);
  const [parties, setParties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterPartyId, setFilterPartyId] = useState('');
  const [filterStartDate, setFilterStartDate] = useState(() => getTodayLocal());
  const [filterEndDate, setFilterEndDate] = useState(() => getTodayLocal());
  const [summary, setSummary] = useState({ totalGrossWeight: 0, totalFineWeight: 0, totalAmount: 0 });

  // Add Bill View/Modal
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedParty, setSelectedParty] = useState(null);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [goldType, setGoldType] = useState('fine'); // 'fine', 'kacha', 'both'

  // Direct Fine Gold
  const [fineWeight, setFineWeight] = useState('');

  // Multiple Kacha Gold Items
  const [kachaItems, setKachaItems] = useState([
    { serialNo: 1, itemName: '', weight: '', purity: '', fine: '', remark: '' },
    { serialNo: 2, itemName: '', weight: '', purity: '', fine: '', remark: '' },
    { serialNo: 3, itemName: '', weight: '', purity: '', fine: '', remark: '' },
    { serialNo: 4, itemName: '', weight: '', purity: '', fine: '', remark: '' },
  ]);

  // Bill Remarks
  const [billRemarks, setBillRemarks] = useState('');

  // Bhav Cut Modal States (Silver format)
  const [excessFineModalOpen, setExcessFineModalOpen] = useState(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [excessWeight, setExcessWeight] = useState('');
  const [excessRate, setExcessRate] = useState('');
  const [submittingInvoice, setSubmittingInvoice] = useState(false);

  // Party Pending Saudas (for auto-cut display)
  const [pendingSaudas, setPendingSaudas] = useState([]);
  const [loadingPending, setLoadingPending] = useState(false);

  // View Bill Modal
  const [viewInvoice, setViewInvoice] = useState(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);

  useEffect(() => {
    fetchParties();
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [page, filterPartyId, filterStartDate, filterEndDate]);

  useEffect(() => {
    if (selectedParty?._id) {
      fetchPartyPending(selectedParty._id);
    } else {
      setPendingSaudas([]);
    }
  }, [selectedParty]);

  const fetchParties = async () => {
    try {
      const res = await partyService.getParties({ limit: 1000 });
      setParties(res?.parties || res?.data?.parties || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const params = {
        invoiceType: 'purchase',
        page,
        limit: 10,
        partyId: filterPartyId || undefined,
        startDate: filterStartDate || undefined,
        endDate: filterEndDate || undefined
      };
      const res = await goldService.getGoldInvoices(params);
      if (res?.success) {
        setInvoices(res.data?.invoices || []);
        setTotalPages(res.data?.pagination?.totalPages || 1);
        if (res.data?.summary) {
          setSummary(res.data.summary);
        }
      }
    } catch (err) {
      toast.error('Failed to load purchase bills');
    } finally {
      setLoading(false);
    }
  };

  const fetchPartyPending = async (pId) => {
    setLoadingPending(true);
    try {
      const res = await goldService.getPartyPendingGoldSaudas(pId, { saudaType: 'purchase' });
      setPendingSaudas(res?.data?.saudas || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPending(false);
    }
  };

  const handleKachaItemChange = (index, field, value) => {
    setKachaItems(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };

      // Auto-calculate fine with 2 decimal places: (weight * purity) / 100
      if (field === 'weight' || field === 'purity') {
        const wt = parseFloat(field === 'weight' ? value : updated[index].weight) || 0;
        const pur = parseFloat(field === 'purity' ? value : updated[index].purity) || 0;
        if (wt > 0 && pur > 0) {
          updated[index].fine = round2((wt * pur) / 100).toFixed(2);
        } else {
          updated[index].fine = '';
        }
      }
      return updated;
    });
  };

  const handleAddKachaRow = () => {
    setKachaItems(prev => [
      ...prev,
      { serialNo: prev.length + 1, itemName: '', weight: '', purity: '', fine: '', remark: '' }
    ]);
  };

  const handleRemoveKachaRow = (index) => {
    if (kachaItems.length <= 1) return;
    setKachaItems(prev => {
      const filtered = prev.filter((_, i) => i !== index);
      return filtered.map((item, i) => ({ ...item, serialNo: i + 1 }));
    });
  };

  // Calculations
  const totalKachaGross = kachaItems.reduce((sum, item) => sum + (parseFloat(item.weight) || 0), 0);
  const totalKachaFine = kachaItems.reduce((sum, item) => sum + (parseFloat(item.fine) || 0), 0);
  const numFineWeight = parseFloat(fineWeight) || 0;
  const overallGross = round2(totalKachaGross + (goldType !== 'kacha' ? numFineWeight : 0));
  const overallFine = round2(totalKachaFine + (goldType !== 'kacha' ? numFineWeight : 0));
  const totalPendingPurchaseFine = pendingSaudas.reduce((s, x) => s + (Number(x.remaining) || 0), 0);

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

  const handleSubmitBill = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!selectedParty?._id) {
      toast.error('पार्टी चुनना अनिवार्य है');
      return;
    }
    if (overallFine <= 0 && overallGross <= 0) {
      toast.error('कच्चा सोना या फाइन सोना का वैध वजन दर्ज करें');
      return;
    }

    // Check if fine exceeds pending purchase saudas (Silver logic)
    if (overallFine > totalPendingPurchaseFine) {
      const excess = round2(overallFine - totalPendingPurchaseFine);
      setExcessWeight(excess.toFixed(2));
      setExcessRate('');
      setExcessFineModalOpen(true);
      return;
    }

    // If fully covered by pending saudas, show confirmation dialog before saving
    setConfirmSaveOpen(true);
  };

  const saveInvoiceWithBhavcut = async (bhavcutData = null) => {
    setSubmittingInvoice(true);
    const toastId = toast.loading('खरीद बिल सेव किया जा रहा है...');
    try {
      const filledKachaItems = kachaItems
        .filter(item => parseFloat(item.weight) > 0 && parseFloat(item.purity) > 0)
        .map(item => ({
          serialNo: item.serialNo,
          itemName: item.itemName || `Item ${item.serialNo}`,
          weight: round2(item.weight),
          purity: round2(item.purity),
          fine: round2(item.fine),
          remark: item.remark || ''
        }));

      const payload = {
        invoiceType: 'purchase',
        partyId: selectedParty._id,
        invoiceDate,
        goldType,
        fineWeight: goldType !== 'kacha' ? round2(numFineWeight) : 0,
        fineRate: 0,
        kachaItems: filledKachaItems,
        rate: bhavcutData ? Number(bhavcutData.rate) : 0,
        ratePer: 10,
        totalAmount: bhavcutData ? round2((Number(bhavcutData.weight) * Number(bhavcutData.rate)) / 10) : 0,
        bhavcut: bhavcutData ? {
          weight: round2(bhavcutData.weight),
          rate: Number(bhavcutData.rate)
        } : null,
        remarks: billRemarks
      };

      const res = await goldService.addGoldInvoice(payload);
      toast.dismiss(toastId);
      toast.success(res?.message || 'गोल्ड खरीद बिल सफलतापूर्वक बनाया गया!');

      setConfirmSaveOpen(false);
      setExcessFineModalOpen(false);
      setShowAddForm(false);
      resetForm();
      fetchInvoices();
    } catch (err) {
      toast.dismiss(toastId);
      toast.error(err?.response?.data?.message || 'खरीद बिल बनाने में त्रुटि हुई');
    } finally {
      setSubmittingInvoice(false);
    }
  };

  const handleSaveWithoutBhavcut = async () => {
    await saveInvoiceWithBhavcut(null);
  };

  const handleSaveWithBhavcut = async () => {
    const rateVal = parseFloat(excessRate);
    if (excessRate === '' || excessRate === undefined || excessRate === null || isNaN(rateVal) || rateVal < 0) {
      toast.error('कृपया भाव (Rate / 10g) दर्ज करें');
      return;
    }
    await saveInvoiceWithBhavcut({
      weight: parseFloat(excessWeight) || 0,
      rate: rateVal
    });
  };

  const resetForm = () => {
    setSelectedParty(null);
    setGoldType('fine');
    setFineWeight('');
    setKachaItems([
      { serialNo: 1, itemName: '', weight: '', purity: '', fine: '', remark: '' },
      { serialNo: 2, itemName: '', weight: '', purity: '', fine: '', remark: '' },
      { serialNo: 3, itemName: '', weight: '', purity: '', fine: '', remark: '' },
      { serialNo: 4, itemName: '', weight: '', purity: '', fine: '', remark: '' },
    ]);
    setBillRemarks('');
    setExcessWeight('');
    setExcessRate('');
    setExcessFineModalOpen(false);
    setPendingSaudas([]);
  };

  const handleDeleteInvoice = async (id) => {
    if (!window.confirm('Kya aap is gold purchase invoice ko delete karna chahte hain? Sauda cuts wapas revert ho jayenge.')) return;
    try {
      await goldService.deleteGoldInvoice(id);
      toast.success('Gold purchase bill deleted successfully');
      fetchInvoices();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete invoice');
    }
  };

  const handleOpenView = async (inv) => {
    try {
      const res = await goldService.getGoldInvoiceById(inv._id);
      setViewInvoice(res?.data?.invoice || inv);
      setViewModalOpen(true);
    } catch (err) {
      setViewInvoice(inv);
      setViewModalOpen(true);
    }
  };

  const handleSendWhatsApp = async (inv) => {
    const partyObj = inv.partyId && typeof inv.partyId === 'object' ? inv.partyId : {};
    const partyName = partyObj.partyName || '-';
    const phone = partyObj.contactNo || '';
    if (!phone) {
      toast.error('इस पार्टी का मोबाइल नंबर उपलब्ध नहीं है!');
      return;
    }

    try {
      const res = await goldService.getGoldInvoiceById(inv._id);
      const fullInv = res?.data?.invoice || inv;
      const cuts = fullInv.saudaCuts || [];
      const invDate = fullInv.invoiceDate ? new Date(fullInv.invoiceDate).toLocaleDateString('en-GB') : '-';
      const cat = fullInv.goldType === 'kacha' ? 'Gold Kacha' : (fullInv.goldType === 'both' ? 'Gold Fine & Kacha' : 'Gold Fine 99.50');
      const wt = fullInv.totalFineWeight || fullInv.fineWeight || fullInv.totalGrossWeight || 0;

      await sendGoldDeliveryWhatsAppWithFallback({
        invoiceId: fullInv._id,
        phone,
        partyName,
        invoiceNo: fullInv.invoiceNo,
        date: invDate,
        categoryName: cat,
        typeText: 'Purchase',
        weight: wt,
        cuts,
        totalAmount: fullInv.totalAmount
      });
    } catch (err) {
      console.error('Error sending Gold Purchase WhatsApp:', err);
      toast.error('WhatsApp भेजने में त्रुटि हुई');
    }
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 3, mb: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              fontSize: { xs: '1.5rem', sm: '2rem' },
              background: gradients.successDark || 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              display: 'flex',
              alignItems: 'center',
              gap: 1
            }}
          >
            📥 गोल्ड खरीद / आवक (Gold Purchase)
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Inward Gold Delivery (Kacha Gold Items & Fine Gold) with Sauda Auto-Cut
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={showAddForm ? undefined : <AddIcon />}
          onClick={() => setShowAddForm(!showAddForm)}
          sx={{
            background: showAddForm
              ? (isDark ? 'rgba(255,255,255,0.1)' : '#64748b')
              : (gradients.successDark || 'linear-gradient(135deg, #10b981 0%, #059669 100%)'),
            color: '#fff',
            fontWeight: 700,
            px: 3,
            boxShadow: '0 4px 14px rgba(16,185,129,0.35)',
            '&:hover': {
              background: showAddForm
                ? (isDark ? 'rgba(255,255,255,0.15)' : '#475569')
                : (gradients.successDarkHover || 'linear-gradient(135deg, #059669 0%, #047857 100%)')
            }
          }}
        >
          {showAddForm ? 'सूची देखें (View Bills)' : '+ नया खरीद बिल (New Purchase Bill)'}
        </Button>
      </Box>

      {/* CREATE NEW PURCHASE BILL FORM */}
      {showAddForm && (
        <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 3 }, mb: { xs: 2.5, sm: 4 }, borderRadius: 3, border: `1.5px solid ${isDark ? 'rgba(16, 185, 129, 0.4)' : '#10b981'}`, bgcolor: mc.background.paper }}>
          <form onSubmit={handleSubmitBill}>
            <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: '1rem', sm: '1.25rem' }, color: isDark ? '#6ee7b7' : '#065f46', mb: { xs: 1.5, sm: 2 }, display: 'flex', alignItems: 'center', gap: 1 }}>
              <ReceiptIcon fontSize="small" /> नया गोल्ड खरीद बिल बनाएं (Inward Entry)
            </Typography>

            <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: 2 }}>
              <Grid size={{ xs: 6, sm: 4 }}>
                <Autocomplete
                  options={parties}
                  getOptionLabel={(p) => p.partyName || ''}
                  value={selectedParty}
                  onChange={(e, val) => setSelectedParty(val)}
                  renderInput={(params) => <TextField {...params} label="पार्टी (Party) *" required size="small" />}
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="तारीख (Date) *"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 5 }}>
                <RadioGroup
                  row
                  value={goldType}
                  onChange={(e) => setGoldType(e.target.value)}
                  sx={{
                    mt: { xs: 0, sm: 0.5 },
                    justifyContent: { xs: 'space-between', sm: 'flex-start' },
                    '& .MuiFormControlLabel-root': { mr: { xs: 0.5, sm: 2 } },
                  }}
                >
                  <FormControlLabel value="fine" control={<Radio color="success" size="small" />} label={<Typography variant="body2" sx={{ fontWeight: 600, fontSize: { xs: '0.78rem', sm: '0.875rem' } }}>फाइन (Fine)</Typography>} />
                  <FormControlLabel value="kacha" control={<Radio color="success" size="small" />} label={<Typography variant="body2" sx={{ fontWeight: 600, fontSize: { xs: '0.78rem', sm: '0.875rem' } }}>कच्चा (Kacha)</Typography>} />
                  <FormControlLabel value="both" control={<Radio color="success" size="small" />} label={<Typography variant="body2" sx={{ fontWeight: 600, fontSize: { xs: '0.78rem', sm: '0.875rem' } }}>दोनों (Both)</Typography>} />
                </RadioGroup>
              </Grid>
            </Grid>

            {/* Pending Saudas Banner */}
            {selectedParty && (
              <Box sx={{ mb: 2, p: { xs: 1.25, sm: 1.5 }, bgcolor: goldBg, borderRadius: 2, border: `1px solid ${goldBorder}` }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 0.5, mb: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: { xs: '0.78rem', sm: '0.875rem' }, color: isDark ? '#fcd34d' : '#92400e', display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <CutIcon fontSize="small" /> पेंडिंग खरीद सौदे (Auto Cut FIFO):
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 800, fontSize: { xs: '0.8rem', sm: '0.875rem' }, color: goldAccent }}>
                    कुल पेंडिंग: {totalPendingPurchaseFine.toFixed(2)} g
                  </Typography>
                </Box>
                {loadingPending ? (
                  <CircularProgress size={20} sx={{ color: goldAccent }} />
                ) : pendingSaudas.length === 0 ? (
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    इस पार्टी का कोई पेंडिंग खरीद सौदा नहीं है। (Bill will create direct stock entry)
                  </Typography>
                ) : (
                  <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', py: 0.5 }}>
                    {pendingSaudas.map(s => (
                      <Chip
                        key={s._id}
                        label={`#${s.saudaNo} | Date: ${new Date(s.saudaDate).toLocaleDateString('en-GB')} | Rem: ${s.remaining}g @ ₹${s.rate}`}
                        size="small"
                        sx={{
                          bgcolor: isDark ? 'rgba(245, 158, 11, 0.15)' : '#fff',
                          border: `1px solid ${isDark ? 'rgba(245, 158, 11, 0.4)' : '#f59e0b'}`,
                          fontWeight: 600,
                          color: isDark ? '#fcd34d' : '#78350f'
                        }}
                      />
                    ))}
                  </Stack>
                )}
              </Box>
            )}

            {/* DIRECT FINE GOLD ENTRY (If goldType is 'fine' or 'both') */}
            {(goldType === 'fine' || goldType === 'both') && (
              <Paper elevation={0} sx={{ p: 2, mb: 2.5, bgcolor: isDark ? 'rgba(16, 185, 129, 0.08)' : '#f0fdf4', borderRadius: 2, border: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.25)' : '#bbf7d0'}` }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#166534', mb: 1.5 }}>
                  फाइन गोल्ड वजन (Fine Gold 99.50)
                </Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      step="0.01"
                      label="फाइन वजन (Fine Weight) *"
                      value={fineWeight}
                      onChange={(e) => setFineWeight(e.target.value)}
                      InputProps={{ endAdornment: <InputAdornment position="end">g</InputAdornment> }}
                    />
                  </Grid>
                </Grid>
              </Paper>
            )}

            {/* KACHA GOLD MULTIPLE ITEMS ENTRY (If goldType is 'kacha' or 'both') */}
            {(goldType === 'kacha' || goldType === 'both') && (
              <Box sx={{ mb: 2.5 }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: { xs: '0.8rem', sm: '0.875rem' }, color: 'text.primary' }}>
                    कच्चा गोल्ड आइटम्स (Kacha Gold Items):
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={handleAddKachaRow}
                    sx={{ textTransform: 'none', fontWeight: 700, color: isDark ? '#6ee7b7' : '#059669', borderColor: isDark ? 'rgba(16, 185, 129, 0.4)' : '#10b981' }}
                  >
                    + आइटम जोड़ें
                  </Button>
                </Box>

                <TableContainer component={Paper} elevation={0} sx={{ border: `1px solid ${mc.border}`, borderRadius: 2, bgcolor: mc.background.paper, overflowX: 'auto' }}>
                  <Table size="small" sx={{ minWidth: 720 }}>
                    <TableHead sx={{ bgcolor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, width: 60, color: 'text.secondary' }} align="center">Sr No</TableCell>
                        <TableCell sx={{ fontWeight: 700, width: 220, color: 'text.secondary' }}>आइटम विवरण (Item Name / Description)</TableCell>
                        <TableCell sx={{ fontWeight: 700, width: 140, color: 'text.secondary' }} align="right">कुल वजन (Gross g) *</TableCell>
                        <TableCell sx={{ fontWeight: 700, width: 140, color: 'text.secondary' }} align="right">टच/प्योरिटी (Purity %) *</TableCell>
                        <TableCell sx={{ fontWeight: 700, width: 140, color: 'text.secondary' }} align="right">फाइन (Fine g) [Auto]</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>रिमार्क</TableCell>
                        <TableCell sx={{ width: 50 }} align="center"></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {kachaItems.map((item, idx) => (
                        <TableRow key={idx} hover sx={{ '&:hover': { bgcolor: isDark ? 'rgba(16, 185, 129, 0.06)' : '#f0fdf4' } }}>
                          <TableCell align="center" sx={{ fontWeight: 700 }}>
                            {item.serialNo}
                          </TableCell>
                          <TableCell>
                            <TextField
                              size="small"
                              fullWidth
                              placeholder="उदा. चेन, कंगन, बिस्किट"
                              value={item.itemName}
                              onChange={(e) => handleKachaItemChange(idx, 'itemName', e.target.value)}
                            />
                          </TableCell>
                          <TableCell align="right">
                            <TextField
                              size="small"
                              type="number"
                              step="0.01"
                              value={item.weight}
                              onChange={(e) => handleKachaItemChange(idx, 'weight', e.target.value)}
                              placeholder="0.00"
                              InputProps={{ endAdornment: <InputAdornment position="end">g</InputAdornment> }}
                            />
                          </TableCell>
                          <TableCell align="right">
                            <TextField
                              size="small"
                              type="number"
                              step="0.01"
                              value={item.purity}
                              onChange={(e) => handleKachaItemChange(idx, 'purity', e.target.value)}
                              placeholder="91.60"
                              InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }}
                            />
                          </TableCell>
                          <TableCell align="right">
                            <Typography sx={{ fontWeight: 800, color: isDark ? '#4ade80' : '#16a34a' }}>
                              {item.fine ? `${item.fine} g` : '-'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <TextField
                              size="small"
                              fullWidth
                              placeholder="रिमार्क"
                              value={item.remark}
                              onChange={(e) => handleKachaItemChange(idx, 'remark', e.target.value)}
                            />
                          </TableCell>
                          <TableCell align="center">
                            <IconButton size="small" color="error" onClick={() => handleRemoveKachaRow(idx)} disabled={kachaItems.length <= 1}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            {/* BILL TOTALS SECTION (NO RATE / BHAV ENTRY AS REQUESTED) */}
            <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc', borderRadius: 2, border: `1px solid ${mc.border}`, mb: 2 }}>
              <Grid container spacing={{ xs: 1.25, sm: 2 }} alignItems="center">
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>कुल ग्रॉस (Gross):</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800, fontSize: { xs: '1rem', sm: '1.25rem' }, color: 'text.primary' }}>{overallGross.toFixed(2)} g</Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>कुल फाइन (Fine):</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800, fontSize: { xs: '1rem', sm: '1.25rem' }, color: isDark ? '#4ade80' : '#16a34a' }}>{overallFine.toFixed(2)} g</Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>सौदा कट (Sauda Cut):</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800, fontSize: { xs: '1rem', sm: '1.25rem' }, color: goldAccent }}>
                    {Math.min(overallFine, totalPendingPurchaseFine).toFixed(2)} g
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>अतिरिक्त (Excess):</Typography>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 800,
                      fontSize: { xs: '1rem', sm: '1.25rem' },
                      color: (overallFine > totalPendingPurchaseFine) ? (isDark ? '#f87171' : '#dc2626') : 'text.secondary'
                    }}
                  >
                    {Math.max(0, round2(overallFine - totalPendingPurchaseFine)).toFixed(2)} g
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    size="small"
                    fullWidth
                    label="बिल रिमार्क / विवरण (Remarks)"
                    value={billRemarks}
                    onChange={(e) => setBillRemarks(e.target.value)}
                    placeholder="कोई विशेष विवरण (वैकल्पिक)"
                  />
                </Grid>
              </Grid>
            </Paper>

            {/* Action Buttons */}
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column-reverse', sm: 'row' }, justifyContent: 'flex-end', gap: 1.5 }}>
              <Button fullWidth={false} onClick={() => setShowAddForm(false)} sx={{ width: { xs: '100%', sm: 'auto' } }}>रद्द करें</Button>
              <Button
                type="submit"
                variant="contained"
                sx={{
                  width: { xs: '100%', sm: 'auto' },
                  background: gradients.successDark || 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: '#fff',
                  fontWeight: 700,
                  px: 4,
                  boxShadow: '0 4px 14px rgba(16,185,129,0.35)',
                  '&:hover': {
                    background: gradients.successDarkHover || 'linear-gradient(135deg, #059669 0%, #047857 100%)'
                  }
                }}
              >
                खरीद बिल सेव करें (Save Bill)
              </Button>
            </Box>
          </form>
        </Paper>
      )}

      {/* FILTER BAR FOR BILLS */}
      <Paper elevation={0} sx={{ p: { xs: 1.25, sm: 2 }, mb: { xs: 2, sm: 3 }, borderRadius: 3, border: `1px solid ${mc.border}`, bgcolor: mc.background.paper }}>
        <Grid container spacing={{ xs: 1, sm: 2 }} alignItems="center">
          <Grid size={{ xs: 4, sm: 4 }}>
            <Autocomplete
              size="small"
              options={parties}
              getOptionLabel={(p) => p.partyName || ''}
              value={parties.find(p => p._id === filterPartyId) || null}
              onChange={(e, val) => setFilterPartyId(val ? val._id : '')}
              renderInput={(params) => <TextField {...params} label="Party" />}
            />
          </Grid>
          <Grid size={{ xs: 4, sm: 3 }}>
            <TextField
              size="small"
              type="date"
              label="From Date"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 4, sm: 3 }}>
            <TextField
              size="small"
              type="date"
              label="To Date"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Grid>
        </Grid>
      </Paper>

      {/* SUMMARY STATS CARDS - 3 cards in 1 row (responsive) */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: { xs: 1, sm: 2 },
          mb: { xs: 2, sm: 3 },
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1, sm: 2 },
            borderRadius: { xs: 2, sm: 3 },
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            border: `1px solid ${mc.border}`,
            bgcolor: mc.background.paper,
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: 'text.secondary',
              fontWeight: 600,
              fontSize: { xs: '0.65rem', sm: '0.75rem' },
              lineHeight: 1.2,
              display: 'block',
            }}
          >
            Total Gross (ग्रॉस)
          </Typography>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 800,
              mt: 0.5,
              color: 'text.primary',
              fontSize: { xs: '0.95rem', sm: '1.5rem' },
              lineHeight: 1.2,
              wordBreak: 'break-word',
            }}
          >
            {(Number(summary.totalGrossWeight) || 0).toFixed(2)} g
          </Typography>
        </Paper>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1, sm: 2 },
            borderRadius: { xs: 2, sm: 3 },
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            border: `1px solid ${mc.border}`,
            bgcolor: mc.background.paper,
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: 'text.secondary',
              fontWeight: 600,
              fontSize: { xs: '0.65rem', sm: '0.75rem' },
              lineHeight: 1.2,
              display: 'block',
            }}
          >
            Total Fine (फाइन)
          </Typography>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 800,
              mt: 0.5,
              color: isDark ? '#4ade80' : '#16a34a',
              fontSize: { xs: '0.95rem', sm: '1.5rem' },
              lineHeight: 1.2,
              wordBreak: 'break-word',
            }}
          >
            {(Number(summary.totalFineWeight) || 0).toFixed(2)} g
          </Typography>
        </Paper>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1, sm: 2 },
            borderRadius: { xs: 2, sm: 3 },
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            border: `1px solid ${mc.border}`,
            bgcolor: mc.background.paper,
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: 'text.secondary',
              fontWeight: 600,
              fontSize: { xs: '0.65rem', sm: '0.75rem' },
              lineHeight: 1.2,
              display: 'block',
            }}
          >
            Total Amount (रकम)
          </Typography>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 800,
              mt: 0.5,
              color: goldAccent,
              fontSize: { xs: '0.95rem', sm: '1.5rem' },
              lineHeight: 1.2,
              wordBreak: 'break-word',
            }}
          >
            ₹{Math.round(Number(summary.totalAmount) || 0).toLocaleString('en-IN')}
          </Typography>
        </Paper>
      </Box>

      {/* INVOICES TABLE */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: `1px solid ${mc.border}`, bgcolor: mc.background.paper, overflow: 'hidden' }}>
        <TableContainer sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 850 }}>
            <TableHead sx={{ bgcolor: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.08)' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#065f46' }}>बिल No (Bill No)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#065f46' }}>तारीख</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#065f46' }}>पार्टी नाम</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#065f46' }}>प्रकार</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#065f46' }} align="right">कुल ग्रॉस (g)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#065f46' }} align="right">कुल फाइन (Fine g)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#065f46' }} align="right">भाव (Rate / 10g)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#065f46' }} align="right">कुल रकम (Amount)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#065f46' }} align="center">सौदा कटिंग (Sauda Cuts)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#065f46' }} align="center">एक्शन</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 4 }}>
                    <CircularProgress size={30} sx={{ color: '#10b981' }} />
                  </TableCell>
                </TableRow>
              ) : invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    कोई खरीद बिल नहीं मिला (No Purchase Bills Found)
                  </TableCell>
                </TableRow>
              ) : (
                invoices.map((inv) => (
                  <TableRow key={inv._id} hover sx={{ '&:hover': { bgcolor: isDark ? 'rgba(16, 185, 129, 0.08)' : '#f0fdf4' } }}>
                    <TableCell sx={{ fontWeight: 700, color: isDark ? '#6ee7b7' : '#059669' }}>
                      #{inv.invoiceNo}
                    </TableCell>
                    <TableCell>
                      {inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString('en-GB') : '-'}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {inv.partyId?.partyName || '-'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={inv.goldType === 'kacha' ? 'कच्चा (Kacha)' : (inv.goldType === 'fine' ? 'फाइन (Fine)' : 'दोनों (Both)')}
                        size="small"
                        sx={{
                          bgcolor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#e0e7ff',
                          color: isDark ? '#a5b4fc' : '#3730a3',
                          fontWeight: 600,
                          height: 20
                        }}
                      />
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>
                      {(Number(inv.totalGrossWeight) || 0).toFixed(2)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800, color: isDark ? '#4ade80' : '#16a34a' }}>
                      {(Number(inv.totalFineWeight) || 0).toFixed(2)}
                    </TableCell>
                    <TableCell align="right" sx={{ color: goldAccent, fontWeight: 600 }}>
                      {inv.rate ? `₹${(Number(inv.rate) || 0).toLocaleString('en-IN')}` : '-'}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {inv.totalAmount ? `₹${(Number(inv.totalAmount) || 0).toLocaleString('en-IN')}` : '-'}
                    </TableCell>
                    <TableCell align="center">
                      {inv.saudaCuts?.length > 0 ? (
                        <Chip
                          label={`${inv.saudaCuts.length} सौदा कटा (${inv.saudaCuts.reduce((s, c) => s + (c.fine || 0), 0).toFixed(2)}g)`}
                          size="small"
                          color="success"
                          sx={{ height: 20, fontSize: '0.7rem' }}
                        />
                      ) : (
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>-</Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={0.5} justifyContent="center">
                        <Tooltip title="WhatsApp भेजें">
                          <IconButton
                            size="small"
                            onClick={() => handleSendWhatsApp(inv)}
                            sx={{ color: '#25D366', '&:hover': { background: 'rgba(37, 211, 102, 0.12)' } }}
                          >
                            <WhatsAppIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Bluetooth Print (Xprinter)">
                          <IconButton
                            size="small"
                            onClick={async () => {
                              const toastId = toast.loading('Connecting Xprinter Bluetooth...');
                              try {
                                await printGoldInvoiceEscPos(inv, 'purchase');
                                toast.dismiss(toastId);
                                toast.success('Gold purchase invoice printed via Xprinter Bluetooth!');
                              } catch (err) {
                                toast.dismiss(toastId);
                                if (err?.name !== 'NotFoundError') {
                                  toast.error('Bluetooth print failed: ' + (err.message || 'Printer not connected'));
                                }
                              }
                            }}
                            sx={{ color: '#0284c7', '&:hover': { background: 'rgba(2, 132, 199, 0.12)' } }}
                          >
                            <BluetoothIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="बिल विवरण देखें (View)">
                          <IconButton size="small" color="primary" onClick={() => handleOpenView(inv)}>
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="डिलीट करें">
                          <IconButton size="small" color="error" onClick={() => handleDeleteInvoice(inv._id)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {totalPages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 2, borderTop: `1px solid ${mc.border}` }}>
            <Pagination count={totalPages} page={page} onChange={(e, p) => setPage(p)} color="primary" />
          </Box>
        )}
      </Paper>

      {/* BHAV CUT / EXCESS FINE MODAL (Silver format) */}
      <Dialog
        open={excessFineModalOpen}
        onClose={() => !submittingInvoice && setExcessFineModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            bgcolor: mc.background.paper,
            border: `1.5px solid ${isDark ? 'rgba(245, 158, 11, 0.4)' : '#f59e0b'}`,
            p: 1
          }
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: goldAccent, display: 'flex', alignItems: 'center', gap: 1 }}>
          <ReceiptIcon /> भाव काट (Bhav Cut) या बिना भाव फाइन जमा
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Box
              sx={{
                p: 2,
                bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#fffbeb',
                borderRadius: 2,
                border: `1px solid ${isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a'}`
              }}
            >
              <Typography variant="body2" sx={{ color: isDark ? '#fcd34d' : '#92400e', fontWeight: 700 }}>
                {totalPendingPurchaseFine > 0 ? (
                  <>
                    बिल का फाइन वजन (<strong>{overallFine.toFixed(2)}g</strong>) पेंडिंग सौदों (<strong>{totalPendingPurchaseFine.toFixed(2)}g</strong>) से <strong>{excessWeight}g</strong> अधिक है।
                  </>
                ) : (
                  <>
                    इस पार्टी का कोई खरीद सौदा पेंडिंग नहीं है। कुल फाइन वजन <strong>{excessWeight}g</strong> है।
                  </>
                )}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 1, lineHeight: 1.5 }}>
                आप चाहें तो अभी <strong>भाव काट सकते हैं</strong> (नया खरीद सौदा बनेगा), या <strong>बिना भाव काटे</strong> फाइन को पार्टी के खाते में जमा रख सकते हैं (भाव बाद में भी काटा जा सकता है)।
              </Typography>
            </Box>

            <Grid container spacing={2}>
              <Grid size={{ xs: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="कुल बिल फाइन (Total Fine)"
                  value={`${overallFine.toFixed(2)} g`}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="सौदा कट वजन (Sauda Cut)"
                  value={`${Math.min(overallFine, totalPendingPurchaseFine).toFixed(2)} g`}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="एक्सेस फाइन वजन (Bhav Cut Weight)"
                  value={`${excessWeight} g`}
                  disabled
                  InputProps={{
                    sx: { fontWeight: 800, color: isDark ? '#fbbf24' : '#b45309' }
                  }}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  autoFocus
                  label="भाव (Rate / 10g) *"
                  placeholder="उदा. 75000"
                  type="text"
                  value={formatRate(excessRate)}
                  onChange={(e) => handleExcessRateChange(e.target.value)}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                    endAdornment: <InputAdornment position="end">/ 10g</InputAdornment>
                  }}
                  helperText={
                    excessRate && !isNaN(Number(excessRate)) ? (
                      `कुल रकम: ₹${Math.round((Number(excessWeight) * Number(excessRate)) / 10).toLocaleString('en-IN')}`
                    ) : 'सौदा काटने के लिए भाव दर्ज करें (बिना भाव जमा के लिए खाली छोड़ सकते हैं)'
                  }
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1, flexWrap: 'wrap' }}>
          <Button
            onClick={() => setExcessFineModalOpen(false)}
            color="inherit"
            disabled={submittingInvoice}
          >
            रद्द करें (Cancel)
          </Button>
          <Button
            onClick={handleSaveWithoutBhavcut}
            variant="outlined"
            color="primary"
            disabled={submittingInvoice}
            sx={{ fontWeight: 600 }}
          >
            बिना भाव फाइन जमा करें (Save Without Bhav Cut)
          </Button>
          <Button
            onClick={handleSaveWithBhavcut}
            variant="contained"
            disabled={submittingInvoice}
            sx={{
              background: gradients.successDark || 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: '#fff',
              fontWeight: 700,
              px: 3,
              '&:hover': {
                background: gradients.successDarkHover || 'linear-gradient(135deg, #059669 0%, #047857 100%)'
              }
            }}
          >
            {submittingInvoice ? <CircularProgress size={20} color="inherit" /> : 'भाव काटें और सेव करें (Save with Bhav Cut)'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* VIEW BILL MODAL */}
      <Dialog open={viewModalOpen} onClose={() => setViewModalOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, bgcolor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#f0fdf4', color: isDark ? '#6ee7b7' : '#065f46', borderBottom: `1px solid ${mc.border}` }}>
          गोल्ड खरीद बिल विवरण (Invoice #{viewInvoice?.invoiceNo})
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {viewInvoice && (
            <Stack spacing={2}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>पार्टी:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{viewInvoice.partyId?.partyName || '-'}</Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>तारीख:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {viewInvoice.invoiceDate ? new Date(viewInvoice.invoiceDate).toLocaleDateString('en-GB') : '-'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>कुल ग्रॉस वजन:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{(Number(viewInvoice.totalGrossWeight) || 0).toFixed(2)} g</Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>कुल फाइन सोना:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 800, color: isDark ? '#4ade80' : '#16a34a' }}>{(Number(viewInvoice.totalFineWeight) || 0).toFixed(2)} g</Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>औसत भाव (Rate / 10g):</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: goldAccent }}>
                    {viewInvoice.rate ? `₹${Number(viewInvoice.rate).toLocaleString('en-IN')}` : '-'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>कुल बिल रकम (Amount):</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 800, color: isDark ? '#4ade80' : '#16a34a' }}>
                    {viewInvoice.totalAmount ? `₹${Math.round(Number(viewInvoice.totalAmount)).toLocaleString('en-IN')}` : '-'}
                  </Typography>
                </Grid>
              </Grid>

              {/* Kacha items table */}
              {viewInvoice.kachaItems?.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>कच्चा गोल्ड आइटम्स सूची:</Typography>
                  <TableContainer component={Paper} elevation={0} sx={{ border: `1px solid ${mc.border}`, bgcolor: mc.background.paper }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc' }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Sr No</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>आइटम नाम</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }} align="right">वजन (g)</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }} align="right">टच (%)</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }} align="right">फाइन (g)</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>रिमार्क</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {viewInvoice.kachaItems.map((item, idx) => (
                          <TableRow key={idx}>
                            <TableCell>{item.serialNo || idx + 1}</TableCell>
                            <TableCell>{item.itemName || '-'}</TableCell>
                            <TableCell align="right">{(Number(item.weight) || 0).toFixed(2)}</TableCell>
                            <TableCell align="right">{(Number(item.purity) || 0).toFixed(2)}%</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700, color: isDark ? '#4ade80' : '#16a34a' }}>{(Number(item.fine) || 0).toFixed(2)}</TableCell>
                            <TableCell>{item.remark || '-'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}

              {/* Sauda cuts */}
              {viewInvoice.saudaCuts?.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: isDark ? '#fcd34d' : '#b45309' }}>
                    काटे गए सौदे (Sauda Cuts):
                  </Typography>
                  <TableContainer component={Paper} elevation={0} sx={{ border: `1px solid ${goldBorder}`, bgcolor: mc.background.paper }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: goldBg }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, color: isDark ? '#fcd34d' : '#92400e' }}>सौदा No</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: isDark ? '#fcd34d' : '#92400e' }}>सौदा तारीख</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: isDark ? '#fcd34d' : '#92400e' }} align="right">भाव (Rate)</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: isDark ? '#fcd34d' : '#92400e' }} align="right">कटा वजन (Cut Fine g)</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: isDark ? '#fcd34d' : '#92400e' }} align="right">रकम (Amount)</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {viewInvoice.saudaCuts.map((c, i) => {
                          const cutFine = Number(c.fine) || 0;
                          const cutRate = Number(c.rate || c.saudaId?.rate) || 0;
                          const cutAmt = Math.trunc((cutFine * cutRate) / 10);
                          return (
                            <TableRow key={i}>
                              <TableCell sx={{ fontWeight: 600 }}>#{c.saudaId?.saudaNo || '-'}</TableCell>
                              <TableCell>{c.saudaId?.saudaDate ? new Date(c.saudaId.saudaDate).toLocaleDateString('en-GB') : '-'}</TableCell>
                              <TableCell align="right">₹{cutRate.toLocaleString('en-IN')}</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700, color: isDark ? '#4ade80' : '#16a34a' }}>{cutFine.toFixed(2)} g</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700 }}>₹{cutAmt.toLocaleString('en-IN')}</TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: `1px solid ${mc.border}`, bgcolor: isDark ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc', justifyContent: 'space-between' }}>
          {viewInvoice ? (
            <Button
              variant="contained"
              size="small"
              startIcon={<BluetoothIcon />}
              onClick={async () => {
                const toastId = toast.loading('Connecting Xprinter Bluetooth...');
                try {
                  await printGoldInvoiceEscPos(viewInvoice, 'purchase');
                  toast.dismiss(toastId);
                  toast.success('Gold purchase invoice printed via Xprinter Bluetooth!');
                } catch (err) {
                  toast.dismiss(toastId);
                  if (err?.name !== 'NotFoundError') {
                    toast.error('Bluetooth print failed: ' + (err.message || 'Printer not connected'));
                  }
                }
              }}
              sx={{ bgcolor: '#0284c7', '&:hover': { bgcolor: '#0369a1' }, fontWeight: 600 }}
            >
              BT Print
            </Button>
          ) : <Box />}
          <Button onClick={() => setViewModalOpen(false)}>बंद करें</Button>
        </DialogActions>
      </Dialog>
      <SaveConfirmDialog
        open={confirmSaveOpen}
        title="Confirm Save Gold Purchase Invoice"
        confirmText="Confirm & Save"
        loading={submittingInvoice}
        onClose={() => setConfirmSaveOpen(false)}
        onConfirm={() => saveInvoiceWithBhavcut(null)}
        rows={[
          { label: 'Party', value: selectedParty?.partyName || '-' },
          { label: 'Date', value: invoiceDate ? new Date(invoiceDate).toLocaleDateString('en-GB') : '-' },
          { label: 'Gold Type', value: goldType === 'kacha' ? 'Kacha Gold' : goldType === 'fine' ? 'Fine Gold' : 'Both (Kacha + Fine)' },
          { label: 'Gross Weight', value: `${round2(overallGross).toFixed(2)} g` },
          { label: 'Total Fine', value: `${round2(overallFine).toFixed(2)} g`, highlight: true },
          billRemarks ? { label: 'Remarks', value: billRemarks } : null,
        ]}
      />
    </Container>
  );
};

export default GoldPurchase;
