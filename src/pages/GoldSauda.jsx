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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Autocomplete,
  Stack,
  Card,
  CardContent,
  InputAdornment,
  Pagination,
  Tooltip,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormLabel,
  CircularProgress,
  Checkbox,
  Tabs,
  Tab
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ShoppingCart as ShoppingCartIcon,
  Sell as SellIcon,
  CalendarToday as CalendarIcon,
  CheckCircle as CheckCircleIcon,
  Lock as LockIcon,
  Search as SearchIcon,
  Clear as ClearIcon,
  WhatsApp as WhatsAppIcon,
  Bluetooth as BluetoothIcon
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { printGoldSaudaEscPos } from '../utils/bluetoothPrinter';
import goldService from '../services/goldService';
import partyService from '../services/partyService';
import whatsappService from '../services/whatsappService';
import { sendSaudaWhatsAppWithFallback } from '../utils/whatsappHelper';
import { useThemeMode } from '../context/ThemeContext';
import { gradients } from '../theme';
import SaveConfirmDialog from '../components/SaveConfirmDialog';

const GoldSauda = () => {
  const { mode, modeColors: mc } = useThemeMode();
  const isDark = mode === 'dark';
  const goldAccent = mc?.gold?.accent || (isDark ? '#fbbf24' : '#d97706');
  const goldBg = mc?.gold?.bg || (isDark ? 'rgba(245, 158, 11, 0.12)' : '#fffbeb');
  const goldBorder = mc?.gold?.border || (isDark ? 'rgba(245, 158, 11, 0.28)' : '#fde68a');
  const [saudas, setSaudas] = useState([]);
  const [summary, setSummary] = useState({
    purchase: { totalQuantity: 0, delivered: 0, remaining: 0 },
    sales: { totalQuantity: 0, delivered: 0, remaining: 0 },
    netPending: 0
  });
  const [parties, setParties] = useState([]);
  const [loading, setLoading] = useState(false);

  // Pagination & Filters
  const [tabValue, setTabValue] = useState('purchase');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterPartyId, setFilterPartyId] = useState('');
  const [filterGoldCategory, setFilterGoldCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingSauda, setEditingSauda] = useState(null);
  const canCrossCutEdit = !!editingId && !!editingSauda &&
    ['pending', 'partial'].includes(editingSauda.status) &&
    ((Number(editingSauda.quantity) || 0) - (Number(editingSauda.delivered) || 0) - (Number(editingSauda.crossQuantity) || 0)) > 0;
  const [formData, setFormData] = useState({
    partyId: '',
    saudaDate: new Date().toISOString().split('T')[0],
    saudaType: 'purchase',
    goldCategory: 'fine',
    quantity: '',
    rate: '',
    ratePer: 10,
    remarks: '',
    isCrossCut: false,
    selectedSourceSaudaIds: []
  });
  const [oppositePendingSaudas, setOppositePendingSaudas] = useState([]);
  const [loadingOpposite, setLoadingOpposite] = useState(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [savingSauda, setSavingSauda] = useState(false);

  // Fetch opposite pending saudas for cross cut
  useEffect(() => {
    const fetchOpposite = async () => {
      if (!modalOpen || !formData.isCrossCut || !formData.partyId) {
        setOppositePendingSaudas([]);
        return;
      }
      setLoadingOpposite(true);
      try {
        const res = await goldService.getPartyPendingGoldSaudas(formData.partyId, {
          saudaType: formData.saudaType === 'purchase' ? 'sales' : 'purchase',
          goldCategory: formData.goldCategory
        });
        setOppositePendingSaudas((res?.data?.saudas || []).filter(s => s._id !== editingId));
      } catch (err) {
        console.error('Failed to fetch opposite pending gold saudas:', err);
        setOppositePendingSaudas([]);
      } finally {
        setLoadingOpposite(false);
      }
    };
    fetchOpposite();
  }, [modalOpen, editingId, formData.isCrossCut, formData.partyId, formData.saudaType, formData.goldCategory]);

  // Close / Adjust Sauda Modal
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [selectedSaudaToClose, setSelectedSaudaToClose] = useState(null);
  const [closeMode, setCloseMode] = useState('current_delivered');
  const [customAdjustedWeight, setCustomAdjustedWeight] = useState('');
  const [closeRemark, setCloseRemark] = useState('');
  const [closingLoading, setClosingLoading] = useState(false);

  useEffect(() => {
    fetchParties();
  }, []);

  useEffect(() => {
    fetchSaudas();
  }, [page, tabValue, filterPartyId, filterGoldCategory, filterStatus, filterStartDate, filterEndDate]);

  const fetchParties = async () => {
    try {
      const res = await partyService.getParties({ limit: 1000 });
      setParties(res?.parties || res?.data?.parties || []);
    } catch (err) {
      console.error('Error fetching parties:', err);
    }
  };

  const fetchSaudas = async () => {
    setLoading(true);
    try {
      const baseParams = {
        partyId: filterPartyId || undefined,
        goldCategory: filterGoldCategory || undefined,
        status: filterStatus || undefined,
        startDate: filterStartDate || undefined,
        endDate: filterEndDate || undefined
      };
      const [listRes, summaryRes] = await Promise.all([
        goldService.getGoldSaudas({ ...baseParams, page, limit: 10, saudaType: tabValue }),
        goldService.getGoldSaudas({ ...baseParams, page: 1, limit: 1 })
      ]);
      if (listRes?.success) {
        setSaudas(listRes.data?.saudas || []);
        setTotalPages(listRes.data?.pagination?.totalPages || 1);
      }
      if (summaryRes?.success && summaryRes.data?.summary) {
        setSummary(summaryRes.data.summary);
      } else if (listRes?.success && listRes.data?.summary) {
        setSummary(listRes.data.summary);
      }
    } catch (err) {
      toast.error('Failed to load gold saudas');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setEditingSauda(null);
    setFormData({
      partyId: '',
      saudaDate: new Date().toISOString().split('T')[0],
      saudaType: tabValue,
      goldCategory: 'fine',
      quantity: '',
      rate: '',
      ratePer: 10,
      remarks: '',
      isCrossCut: false,
      selectedSourceSaudaIds: []
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (sauda) => {
    setEditingId(sauda._id);
    setEditingSauda(sauda);
    setFormData({
      partyId: sauda.partyId?._id || sauda.partyId,
      saudaDate: sauda.saudaDate ? new Date(sauda.saudaDate).toISOString().split('T')[0] : '',
      saudaType: sauda.saudaType,
      goldCategory: sauda.goldCategory,
      quantity: sauda.quantity,
      rate: sauda.rate,
      ratePer: sauda.ratePer || 10,
      remarks: sauda.remarks || '',
      isCrossCut: false,
      selectedSourceSaudaIds: [],
      crossDelivered: sauda.delivered || 0
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!formData.partyId || !formData.quantity || !formData.rate) {
      toast.error('Party, Quantity and Rate are required');
      return;
    }
    setConfirmSaveOpen(true);
  };

  const executeSubmit = async () => {
    setSavingSauda(true);
    try {
      if (editingId) {
        await goldService.updateGoldSauda(editingId, formData);
        if (formData.isCrossCut) {
          const cr = await goldService.crossCutGoldSauda(editingId, {
            selectedSourceSaudaIds: formData.selectedSourceSaudaIds,
            delivered: formData.crossDelivered
          });
          const cc = cr?.data?.crosscut;
          toast.success(cc
            ? `Cross cut ho gaya (${cc.quantity}g): ${cc.creditDebitType === 'credit' ? 'Credit' : 'Debit'} ₹${cc.amount.toLocaleString('en-IN')}`
            : 'Cross cut ho gaya');
        } else {
          toast.success('Gold sauda updated successfully');
        }
      } else {
        const res = await goldService.addGoldSauda({
          ...formData,
          selectedSourceSaudaIds: formData.isCrossCut ? formData.selectedSourceSaudaIds : []
        });
        if (res?.data?.crossCutSkipped) {
          toast.warning(res.message);
        } else if (res?.data?.crosscut) {
          const cc = res.data.crosscut;
          toast.success(`Cross cut ho gaya: ${cc.creditDebitType === 'credit' ? 'Credit' : 'Debit'} ₹${cc.amount.toLocaleString('en-IN')}`);
        } else {
          toast.success('Gold sauda created successfully');
        }
      }
      setConfirmSaveOpen(false);
      setModalOpen(false);
      fetchSaudas();
    } catch (err) {
      setConfirmSaveOpen(false);
      toast.error(err?.response?.data?.message || 'Error saving gold sauda');
    } finally {
      setSavingSauda(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this gold sauda?')) return;
    try {
      await goldService.deleteGoldSauda(id);
      toast.success('Gold sauda deleted successfully');
      fetchSaudas();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete gold sauda');
    }
  };

  const handleOpenCloseModal = (sauda) => {
    setSelectedSaudaToClose(sauda);
    setCloseMode('current_delivered');
    setCustomAdjustedWeight(String(sauda.delivered || 0));
    setCloseRemark('');
    setCloseModalOpen(true);
  };

  const handleConfirmClose = async () => {
    if (!selectedSaudaToClose) return;
    setClosingLoading(true);
    try {
      await goldService.closeOrAdjustGoldSauda(selectedSaudaToClose._id, {
        mode: closeMode,
        adjustedWeight: closeMode === 'adjust_weight' ? parseFloat(customAdjustedWeight) : undefined,
        remark: closeRemark
      });
      toast.success(`Gold Sauda #${selectedSaudaToClose.saudaNo} marked full delivered & closed!`);
      setCloseModalOpen(false);
      fetchSaudas();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to close gold sauda');
    } finally {
      setClosingLoading(false);
    }
  };

  const clearFilters = () => {
    setFilterPartyId('');
    setFilterSaudaType('');
    setFilterGoldCategory('');
    setFilterStatus('');
    setFilterStartDate('');
    setFilterEndDate('');
    setPage(1);
  };

  const handleShareWhatsApp = async (sauda) => {
    const contactNo = sauda.partyId?.contactNo;
    if (!contactNo) {
      toast.error('इस पार्टी का मोबाइल नंबर उपलब्ध नहीं है!');
      return;
    }

    const partyName = sauda.partyId?.partyName || '-';
    await sendSaudaWhatsAppWithFallback({
      saudaId: sauda._id,
      metal: 'gold',
      phone: contactNo,
      partyName,
      saudaNo: sauda.saudaNo || '-',
      saudaType: sauda.saudaType,
      category: sauda.goldCategory,
      quantity: sauda.quantity,
      rate: sauda.rate,
      date: sauda.saudaDate,
      isGold: true,
      isBhavCut: sauda.isBhavCut
    });
  };

  const calcTotalAmount = () => {
    const q = parseFloat(formData.quantity) || 0;
    const r = parseFloat(formData.rate) || 0;
    return Math.round((q * r) / 10);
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
              background: gradients.gold || 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              display: 'flex',
              alignItems: 'center',
              gap: 1
            }}
          >
            🪙 गोल्ड सौदा (Gold Sauda)
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Gold Buy & Sell Deals Management (Fine Gold & Kacha Gold)
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenAdd}
          sx={{
            background: gradients.gold || 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            color: '#fff',
            fontWeight: 700,
            px: 3,
            boxShadow: '0 4px 14px rgba(217,119,6,0.35)',
            '&:hover': { background: gradients.goldHover || 'linear-gradient(135deg, #d97706 0%, #b45309 100%)' }
          }}
        >
          नया {tabValue === 'purchase' ? 'Purchase' : 'Sales'} सौदा
        </Button>
      </Box>

      {/* Summary Cards - 3 cards in 1 row (responsive) */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: { xs: 1, sm: 2 },
          mb: { xs: 2, sm: 3 },
        }}
      >
        <Card
          elevation={0}
          sx={{
            p: { xs: 1, sm: 2 },
            borderRadius: { xs: 2, sm: 3 },
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            bgcolor: isDark ? 'rgba(16, 185, 129, 0.08)' : '#f0fdf4',
            border: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.25)' : '#bbf7d0'}`,
            borderLeft: { xs: '3px solid #16a34a', sm: '5px solid #16a34a' },
            boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.04)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 }, mb: 0.5 }}>
            <ShoppingCartIcon sx={{ color: isDark ? '#4ade80' : '#16a34a', fontSize: { xs: 15, sm: 20 }, flexShrink: 0 }} />
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 700,
                color: isDark ? '#86efac' : '#15803d',
                fontSize: { xs: '0.68rem', sm: '0.875rem' },
                lineHeight: 1.2,
              }}
            >
              Purchase (खरीद)
            </Typography>
          </Box>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 800,
              color: isDark ? '#4ade80' : '#166534',
              fontSize: { xs: '0.95rem', sm: '1.5rem' },
              lineHeight: 1.2,
              wordBreak: 'break-word',
            }}
          >
            {(summary.purchase.remaining || 0).toFixed(2)} g
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: 'text.secondary',
              fontSize: { xs: '0.62rem', sm: '0.75rem' },
              lineHeight: 1.25,
              mt: 0.5,
              display: 'block',
            }}
          >
            कुल: {(summary.purchase.totalQuantity || 0).toFixed(2)}g | प्राप्त: {(summary.purchase.delivered || 0).toFixed(2)}g
          </Typography>
        </Card>

        <Card
          elevation={0}
          sx={{
            p: { xs: 1, sm: 2 },
            borderRadius: { xs: 2, sm: 3 },
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            bgcolor: isDark ? 'rgba(239, 68, 68, 0.08)' : '#fef2f2',
            border: `1px solid ${isDark ? 'rgba(239, 68, 68, 0.25)' : '#fecaca'}`,
            borderLeft: { xs: '3px solid #dc2626', sm: '5px solid #dc2626' },
            boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.04)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 }, mb: 0.5 }}>
            <SellIcon sx={{ color: isDark ? '#f87171' : '#dc2626', fontSize: { xs: 15, sm: 20 }, flexShrink: 0 }} />
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 700,
                color: isDark ? '#fca5a5' : '#b91c1c',
                fontSize: { xs: '0.68rem', sm: '0.875rem' },
                lineHeight: 1.2,
              }}
            >
              Sales (बिक्री)
            </Typography>
          </Box>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 800,
              color: isDark ? '#f87171' : '#991b1b',
              fontSize: { xs: '0.95rem', sm: '1.5rem' },
              lineHeight: 1.2,
              wordBreak: 'break-word',
            }}
          >
            {(summary.sales.remaining || 0).toFixed(2)} g
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: 'text.secondary',
              fontSize: { xs: '0.62rem', sm: '0.75rem' },
              lineHeight: 1.25,
              mt: 0.5,
              display: 'block',
            }}
          >
            कुल: {(summary.sales.totalQuantity || 0).toFixed(2)}g | डिलीवर: {(summary.sales.delivered || 0).toFixed(2)}g
          </Typography>
        </Card>

        <Card
          elevation={0}
          sx={{
            p: { xs: 1, sm: 2 },
            borderRadius: { xs: 2, sm: 3 },
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            bgcolor: goldBg,
            border: `1px solid ${goldBorder}`,
            borderLeft: { xs: `3px solid ${goldAccent}`, sm: `5px solid ${goldAccent}` },
            boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.04)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 }, mb: 0.5 }}>
            <Box component="span" sx={{ fontSize: { xs: 14, sm: 18 }, lineHeight: 1 }}>⚖️</Box>
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 700,
                color: isDark ? '#fcd34d' : '#92400e',
                fontSize: { xs: '0.68rem', sm: '0.875rem' },
                lineHeight: 1.2,
              }}
            >
              Net Position
            </Typography>
          </Box>
          <Box>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 800,
                fontSize: { xs: '0.95rem', sm: '1.5rem' },
                lineHeight: 1.2,
                color: summary.netPending > 0 ? (isDark ? '#4ade80' : '#15803d') : (summary.netPending < 0 ? (isDark ? '#f87171' : '#b91c1c') : 'text.primary'),
              }}
            >
              {Math.abs(summary.netPending || 0).toFixed(2)} g
            </Typography>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 700,
                fontSize: { xs: '0.62rem', sm: '0.78rem' },
                color: summary.netPending > 0 ? (isDark ? '#4ade80' : '#15803d') : (summary.netPending < 0 ? (isDark ? '#f87171' : '#b91c1c') : 'text.secondary'),
                display: 'block',
                lineHeight: 1.2,
              }}
            >
              {summary.netPending > 0 ? '(Net Lena)' : (summary.netPending < 0 ? '(Net Dena)' : '(बराबर)')}
            </Typography>
          </Box>
          <Typography
            variant="caption"
            sx={{
              color: 'text.secondary',
              fontSize: { xs: '0.6rem', sm: '0.75rem' },
              lineHeight: 1.25,
              mt: 0.5,
              display: 'block',
            }}
          >
            Purchase - Sales
          </Typography>
        </Card>
      </Box>

      {/* Purchase / Sales Tabs (same as Silver Sauda) */}
      <Paper
        elevation={0}
        sx={{
          mb: 2,
          borderRadius: 3,
          border: `1px solid ${mc.border}`,
          bgcolor: mc.background.paper,
          overflow: 'hidden',
        }}
      >
        <Tabs
          value={tabValue}
          onChange={(e, newValue) => {
            setTabValue(newValue);
            setPage(1);
          }}
          variant="fullWidth"
          sx={{
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 700,
              fontSize: { xs: '0.88rem', sm: '1rem' },
              minHeight: { xs: 48, sm: 54 },
            },
            '& .Mui-selected': {
              color: `${goldAccent} !important`,
            },
            '& .MuiTabs-indicator': {
              backgroundColor: goldAccent,
              height: 3,
            },
          }}
        >
          <Tab
            value="purchase"
            icon={<ShoppingCartIcon fontSize="small" />}
            iconPosition="start"
            label="Purchase Sauda (खरीद)"
          />
          <Tab
            value="sales"
            icon={<SellIcon fontSize="small" />}
            iconPosition="start"
            label="Sales Sauda (बिक्री)"
          />
        </Tabs>
      </Paper>

      {/* Filters Bar - 2 rows on mobile, 1 row on desktop */}
      <Paper elevation={0} sx={{ p: { xs: 1.25, sm: 2 }, mb: { xs: 2, sm: 3 }, borderRadius: 3, border: `1px solid ${mc.border}`, bgcolor: mc.background.paper }}>
        <Grid container spacing={{ xs: 1, sm: 1.5 }} alignItems="center">
          <Grid size={{ xs: 4, md: 4 }}>
            <Autocomplete
              size="small"
              options={parties}
              getOptionLabel={(p) => p.partyName || ''}
              value={parties.find(p => p._id === filterPartyId) || null}
              onChange={(e, val) => {
                setFilterPartyId(val ? val._id : '');
                setPage(1);
              }}
              renderInput={(params) => <TextField {...params} label="Party फ़िल्टर" />}
            />
          </Grid>
          <Grid size={{ xs: 4, md: 2 }}>
            <FormControl size="small" fullWidth>
              <InputLabel>Category</InputLabel>
              <Select
                value={filterGoldCategory}
                label="Category"
                onChange={(e) => {
                  setFilterGoldCategory(e.target.value);
                  setPage(1);
                }}
              >
                <MenuItem value="">सभी (All)</MenuItem>
                <MenuItem value="fine">Fine (फाइन)</MenuItem>
                <MenuItem value="kacha">Kacha (कच्चा)</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 4, md: 2 }}>
            <FormControl size="small" fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={filterStatus}
                label="Status"
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setPage(1);
                }}
              >
                <MenuItem value="">सभी (All)</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="partial">Partial</MenuItem>
                <MenuItem value="delivered">Delivered</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <TextField
              size="small"
              type="date"
              label="From"
              value={filterStartDate}
              onChange={(e) => {
                setFilterStartDate(e.target.value);
                setPage(1);
              }}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <TextField
              size="small"
              type="date"
              label="To"
              value={filterEndDate}
              onChange={(e) => {
                setFilterEndDate(e.target.value);
                setPage(1);
              }}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Table */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: `1px solid ${mc.border}`, bgcolor: mc.background.paper, overflow: 'hidden' }}>
        <TableContainer sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 850 }}>
            <TableHead sx={{ bgcolor: isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.08)' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>सौदा No</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>तारीख</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>पार्टी</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>प्रकार (Type)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>कैटेगरी</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }} align="right">कुल वजन (g)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }} align="right">डिलीवर (g)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }} align="right">पेंडिंग (g)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }} align="right">भाव (Rate / 10g)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }} align="center">स्टेटस</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }} align="center">एक्शन</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 4 }}>
                    <CircularProgress size={30} sx={{ color: goldAccent }} />
                  </TableCell>
                </TableRow>
              ) : saudas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    कोई गोल्ड सौदा नहीं मिला (No Gold Saudas Found)
                  </TableCell>
                </TableRow>
              ) : (
                saudas.map((s) => {
                  const rem = Math.max(0, (Number(s.quantity) || 0) - (Number(s.delivered) || 0) - (Number(s.crossQuantity) || 0));
                  const crossQty = Number(s.crossQuantity) || 0;
                  const isPur = s.saudaType === 'purchase';
                  return (
                    <TableRow key={s._id} hover sx={{ '&:hover': { bgcolor: isDark ? 'rgba(245, 158, 11, 0.08)' : '#fffbeb' } }}>
                      <TableCell sx={{ fontWeight: 700, color: goldAccent }}>
                        #{s.saudaNo}
                      </TableCell>
                      <TableCell>
                        {s.saudaDate ? new Date(s.saudaDate).toLocaleDateString('en-GB') : '-'}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {s.partyId?.partyName || '-'}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={isPur ? 'Purchase (खरीद)' : 'Sales (बिक्री)'}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor: isPur ? (isDark ? 'rgba(16, 185, 129, 0.2)' : '#dcfce7') : (isDark ? 'rgba(239, 68, 68, 0.2)' : '#fee2e2'),
                            color: isPur ? (isDark ? '#86efac' : '#166534') : (isDark ? '#fca5a5' : '#991b1b'),
                            height: 22
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={s.goldCategory === 'fine' ? 'Fine (फाइन)' : 'Kacha (कच्चा)'}
                          size="small"
                          sx={{
                            fontWeight: 600,
                            bgcolor: s.goldCategory === 'fine' ? (isDark ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7') : (isDark ? 'rgba(99, 102, 241, 0.2)' : '#e0e7ff'),
                            color: s.goldCategory === 'fine' ? (isDark ? '#fcd34d' : '#92400e') : (isDark ? '#a5b4fc' : '#3730a3'),
                            height: 20,
                            fontSize: '0.72rem'
                          }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {(Number(s.quantity) || 0).toFixed(2)}
                      </TableCell>
                      <TableCell align="right" sx={{ color: isDark ? '#4ade80' : '#16a34a', fontWeight: 600 }}>
                        {(Number(s.delivered) || 0).toFixed(2)}
                        {crossQty > 0 && (
                          <Typography component="div" variant="caption" sx={{ color: '#6366f1', fontWeight: 700 }}>
                            Cross: {crossQty.toFixed(2)}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ color: rem > 0 ? (isDark ? '#f87171' : '#dc2626') : (isDark ? '#4ade80' : '#16a34a'), fontWeight: 700 }}>
                        {rem.toFixed(2)}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: goldAccent }}>
                        ₹{(Number(s.rate) || 0).toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={s.isCrosscut && s.status === 'delivered' && crossQty >= (Number(s.quantity) || 0) ? 'cross cut' : s.status}
                          size="small"
                          color={s.status === 'delivered' ? 'success' : (s.status === 'partial' ? 'warning' : 'default')}
                          sx={{ textTransform: 'capitalize', fontWeight: 600, height: 22 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={0.5} justifyContent="center">
                          <Tooltip title="WhatsApp पर सौदा भेजें">
                            <IconButton size="small" sx={{ color: '#25D366' }} onClick={() => handleShareWhatsApp(s)}>
                              <WhatsAppIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Bluetooth Print (Xprinter)">
                            <IconButton
                              size="small"
                              sx={{ color: '#0284c7' }}
                              onClick={async () => {
                                const toastId = toast.loading('Connecting Xprinter Bluetooth...');
                                try {
                                  await printGoldSaudaEscPos(s);
                                  toast.dismiss(toastId);
                                  toast.success('Gold Sauda printed via Xprinter Bluetooth!');
                                } catch (err) {
                                  toast.dismiss(toastId);
                                  if (err?.name !== 'NotFoundError') {
                                    toast.error('Bluetooth print failed: ' + (err.message || 'Printer not connected'));
                                  }
                                }
                              }}
                            >
                              <BluetoothIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {s.status !== 'delivered' && rem > 0 && (
                            <Tooltip title="सौदा क्लोज करें (Full Deliver)">
                              <IconButton size="small" color="success" onClick={() => handleOpenCloseModal(s)}>
                                <CheckCircleIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="एडिट करें">
                            <IconButton size="small" color="primary" onClick={() => handleOpenEdit(s)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="डिलीट करें">
                            <IconButton size="small" color="error" onClick={() => handleDelete(s._id)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })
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

      {/* Add / Edit Sauda Modal */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle sx={{ fontWeight: 700, bgcolor: goldBg, borderBottom: `1px solid ${goldBorder}`, color: isDark ? '#fbbf24' : '#92400e' }}>
            {editingId ? 'गोल्ड सौदा एडिट करें (Edit Gold Sauda)' : 'नया गोल्ड सौदा (New Gold Sauda)'}
          </DialogTitle>
          <DialogContent sx={{ mt: 2 }}>
            <Stack spacing={2}>
              <Autocomplete
                options={parties}
                getOptionLabel={(p) => p.partyName || ''}
                value={parties.find(p => p._id === formData.partyId) || null}
                onChange={(e, val) => setFormData(prev => ({ ...prev, partyId: val ? val._id : '' }))}
                renderInput={(params) => <TextField {...params} label="पार्टी चुनें (Select Party) *" required />}
              />

              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    type="date"
                    label="सौदा तारीख (Date) *"
                    value={formData.saudaDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, saudaDate: e.target.value }))}
                    InputLabelProps={{ shrink: true }}
                    required
                  />
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>सौदा प्रकार (Type) *</InputLabel>
                    <Select
                      value={formData.saudaType}
                      label="सौदा प्रकार (Type) *"
                      onChange={(e) => setFormData(prev => ({ ...prev, saudaType: e.target.value }))}
                    >
                      <MenuItem value="purchase">Purchase (खरीद / लेनी)</MenuItem>
                      <MenuItem value="sales">Sales (बिक्री / देनी)</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>गोल्ड कैटेगरी *</InputLabel>
                    <Select
                      value={formData.goldCategory}
                      label="गोल्ड कैटेगरी *"
                      onChange={(e) => setFormData(prev => ({ ...prev, goldCategory: e.target.value }))}
                    >
                      <MenuItem value="fine">Fine Gold (फाइन 99.50)</MenuItem>
                      <MenuItem value="kacha">Kacha Gold (कच्चा सोना)</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    type="number"
                    step="0.01"
                    label="वजन (Weight in Grams) *"
                    value={formData.quantity}
                    onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                    InputProps={{ endAdornment: <InputAdornment position="end">g</InputAdornment> }}
                    required
                  />
                </Grid>
              </Grid>

              <TextField
                fullWidth
                type="number"
                label="भाव (Rate / 10g) *"
                value={formData.rate}
                onChange={(e) => setFormData(prev => ({ ...prev, rate: e.target.value }))}
                error={formData.rate !== '' && parseFloat(formData.rate) <= 0}
                helperText={
                  formData.rate !== '' && parseFloat(formData.rate) <= 0
                    ? 'भाव 0 से अधिक होना चाहिए! बिना भाव सौदा सेव नहीं होगा'
                    : 'भाव (Rate) अनिवार्य है * (बिना भाव सौदा सेव नहीं होगा)'
                }
                InputProps={{
                  startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                  endAdornment: <InputAdornment position="end">/ 10g</InputAdornment>
                }}
                placeholder="उदा. 75000"
                required
              />

              {formData.quantity && formData.rate && (
                <Box sx={{ p: 1.5, bgcolor: goldBg, borderRadius: 2, border: `1px solid ${goldBorder}` }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    अनुमानित कुल रकम (Est. Amount):
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: goldAccent }}>
                    ₹{calcTotalAmount().toLocaleString('en-IN')}
                  </Typography>
                </Box>
              )}

              {(!editingId || canCrossCutEdit) && (
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: formData.isCrossCut ? '#6366f1' : 'divider',
                    bgcolor: formData.isCrossCut ? 'rgba(99, 102, 241, 0.04)' : 'transparent'
                  }}
                >
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={formData.isCrossCut}
                        onChange={(e) => setFormData(prev => ({ ...prev, isCrossCut: e.target.checked, selectedSourceSaudaIds: [] }))}
                        sx={{ color: '#6366f1', '&.Mui-checked': { color: '#6366f1' } }}
                      />
                    }
                    label={
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          Cross Cut ({formData.saudaType === 'purchase' ? 'Sales' : 'Purchase'} Saude Se Cross Karein)
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          Opposite pending saude se settle / cross karein
                        </Typography>
                      </Box>
                    }
                  />
                  {formData.isCrossCut && editingId && (() => {
                    const prevCross = Number(editingSauda?.crossQuantity) || 0;
                    const crossQty = Math.max(0, (parseFloat(formData.quantity) || 0) - (parseFloat(formData.crossDelivered) || 0) - prevCross);
                    return (
                      <Box sx={{ mt: 1.5 }}>
                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          label="Delivered Qty (g) - kam karke baki cross hogi"
                          value={formData.crossDelivered}
                          onChange={(e) => setFormData(prev => ({ ...prev, crossDelivered: e.target.value }))}
                          InputProps={{ endAdornment: <InputAdornment position="end">g</InputAdornment> }}
                          helperText={`Cross hone wali qty: ${crossQty.toFixed(2)} g (Total ${formData.quantity || 0} - Delivered ${formData.crossDelivered || 0}${prevCross ? ` - Pehle ka cross ${prevCross}` : ''})`}
                        />
                      </Box>
                    );
                  })()}
                  {formData.isCrossCut && (
                    <Box sx={{ mt: 1.5 }}>
                      {!formData.partyId ? (
                        <Typography variant="body2" sx={{ color: 'warning.main', fontStyle: 'italic' }}>
                          Pehle party select karein.
                        </Typography>
                      ) : loadingOpposite ? (
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>Pending saude load ho rahe hain...</Typography>
                      ) : oppositePendingSaudas.length === 0 ? (
                        <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                          Is party ke paas koi pending {formData.saudaType === 'purchase' ? 'Sales' : 'Purchase'} gold sauda nahi hai ({formData.goldCategory}).
                        </Typography>
                      ) : (
                        <Box>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="caption" sx={{ fontWeight: 600, color: '#4338ca' }}>
                              Saude select karein (Optional - nahi karne par oldest se automatic cross hoga):
                            </Typography>
                            {formData.selectedSourceSaudaIds.length > 0 && (
                              <Button size="small" sx={{ textTransform: 'none', py: 0 }} onClick={() => setFormData(prev => ({ ...prev, selectedSourceSaudaIds: [] }))}>
                                Clear
                              </Button>
                            )}
                          </Box>
                          <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 200 }}>
                            <Table size="small" stickyHeader>
                              <TableHead>
                                <TableRow>
                                  <TableCell padding="checkbox" />
                                  <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Sauda No</TableCell>
                                  <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Date</TableCell>
                                  <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }} align="right">Pending (g)</TableCell>
                                  <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }} align="right">Rate / 10g</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {oppositePendingSaudas.map((src) => {
                                  const isSelected = formData.selectedSourceSaudaIds.includes(src._id);
                                  return (
                                    <TableRow
                                      key={src._id}
                                      hover
                                      selected={isSelected}
                                      sx={{ cursor: 'pointer' }}
                                      onClick={() => setFormData(prev => ({
                                        ...prev,
                                        selectedSourceSaudaIds: isSelected
                                          ? prev.selectedSourceSaudaIds.filter(id => id !== src._id)
                                          : [...prev.selectedSourceSaudaIds, src._id]
                                      }))}
                                    >
                                      <TableCell padding="checkbox"><Checkbox size="small" checked={isSelected} /></TableCell>
                                      <TableCell sx={{ fontWeight: 600, fontSize: '0.8rem' }}>{src.saudaNo}</TableCell>
                                      <TableCell sx={{ fontSize: '0.8rem' }}>{src.saudaDate ? new Date(src.saudaDate).toLocaleDateString('en-GB') : '-'}</TableCell>
                                      <TableCell align="right" sx={{ fontWeight: 700, color: '#f59e0b', fontSize: '0.8rem' }}>{src.remaining}</TableCell>
                                      <TableCell align="right" sx={{ fontSize: '0.8rem' }}>₹{Number(src.rate).toLocaleString('en-IN')}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </TableContainer>
                          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}>
                            Available: <strong>
                              {oppositePendingSaudas
                                .filter(s => formData.selectedSourceSaudaIds.length === 0 || formData.selectedSourceSaudaIds.includes(s._id))
                                .reduce((sum, s) => sum + s.remaining, 0).toFixed(2)} g
                            </strong>
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  )}
                </Box>
              )}

              <TextField
                fullWidth
                label="रिमार्क / टिप्पणी (वैकल्पिक)"
                value={formData.remarks}
                onChange={(e) => setFormData(prev => ({ ...prev, remarks: e.target.value }))}
                multiline
                rows={2}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2, borderTop: `1px solid ${mc.border}`, bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc' }}>
            <Button onClick={() => setModalOpen(false)}>रद्द करें (Cancel)</Button>
            <Button
              type="submit"
              variant="contained"
              sx={{
                background: gradients.gold || 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                color: '#fff',
                '&:hover': { background: gradients.goldHover || 'linear-gradient(135deg, #d97706 0%, #b45309 100%)' },
                px: 3,
                fontWeight: 700
              }}
            >
              {editingId ? 'अपडेट करें' : 'सौदा सेव करें'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Full Close / Adjust Sauda Modal */}
      <Dialog open={closeModalOpen} onClose={() => setCloseModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, bgcolor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2', color: isDark ? '#fca5a5' : '#991b1b', borderBottom: `1px solid ${mc.border}` }}>
          🔒 गोल्ड सौदा पूरा क्लोज करें (Full Deliver & Close)
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {selectedSaudaToClose && (
            <Stack spacing={2}>
              <Box sx={{ p: 2, bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc', borderRadius: 2, border: `1px solid ${mc.border}` }}>
                <Grid container spacing={1}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>सौदा नंबर:</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: goldAccent }}>#{selectedSaudaToClose.saudaNo}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>कुल वजन:</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{(Number(selectedSaudaToClose.quantity) || 0).toFixed(2)}g</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>डिलीवर हुआ:</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: isDark ? '#4ade80' : '#16a34a' }}>{(Number(selectedSaudaToClose.delivered) || 0).toFixed(2)}g</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>पेंडिंग:</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: isDark ? '#f87171' : '#dc2626' }}>
                      {Math.max(0, (Number(selectedSaudaToClose.quantity) || 0) - (Number(selectedSaudaToClose.delivered) || 0)).toFixed(2)}g
                    </Typography>
                  </Grid>
                </Grid>
              </Box>

              <FormControl component="fieldset">
                <FormLabel component="legend" sx={{ fontWeight: 600, color: 'text.primary', mb: 1 }}>
                  क्लोज करने का तरीका चुनें:
                </FormLabel>
                <RadioGroup value={closeMode} onChange={(e) => setCloseMode(e.target.value)}>
                  <FormControlLabel
                    value="current_delivered"
                    control={<Radio color="warning" />}
                    label={
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          मौजूदा डिलीवरी ({(Number(selectedSaudaToClose.delivered) || 0).toFixed(2)}g) पर क्लोज करें
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          सौदा का कुल वजन डिलीवरी वजन के बराबर मानकर स्टेटस Delivered हो जाएगा (0g पेंडिंग)।
                        </Typography>
                      </Box>
                    }
                    sx={{ alignItems: 'flex-start', mb: 1 }}
                  />
                  <FormControlLabel
                    value="adjust_weight"
                    control={<Radio color="warning" />}
                    label={
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          कस्टम वजन (Custom Weight) डालकर क्लोज करें
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          अपनी पसंद का अंतिम डिलीवर वजन डालें।
                        </Typography>
                      </Box>
                    }
                    sx={{ alignItems: 'flex-start', mb: 1 }}
                  />
                  <FormControlLabel
                    value="force_close"
                    control={<Radio color="warning" />}
                    label={
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          पूरे वजन ({(Number(selectedSaudaToClose.quantity) || 0).toFixed(2)}g) को डिलीवर मानकर क्लोज करें
                        </Typography>
                      </Box>
                    }
                    sx={{ alignItems: 'flex-start' }}
                  />
                </RadioGroup>
              </FormControl>

              {closeMode === 'adjust_weight' && (
                <TextField
                  fullWidth
                  type="number"
                  step="0.01"
                  label="अंतिम डिलीवर वजन (Grams)"
                  value={customAdjustedWeight}
                  onChange={(e) => setCustomAdjustedWeight(e.target.value)}
                  InputProps={{ endAdornment: <InputAdornment position="end">g</InputAdornment> }}
                  required
                />
              )}

              <TextField
                fullWidth
                label="रिमार्क / कारण (वैकल्पिक)"
                value={closeRemark}
                onChange={(e) => setCloseRemark(e.target.value)}
                placeholder="उदा. पार्टी की सहमति से सौदा क्लोज किया"
                multiline
                rows={2}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: `1px solid ${mc.border}`, bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc' }}>
          <Button onClick={() => setCloseModalOpen(false)}>रद्द करें</Button>
          <Button
            variant="contained"
            color="warning"
            onClick={handleConfirmClose}
            disabled={closingLoading}
            sx={{ fontWeight: 700 }}
          >
            {closingLoading ? <CircularProgress size={24} color="inherit" /> : 'सौदा क्लोज करें'}
          </Button>
        </DialogActions>
      </Dialog>
      <SaveConfirmDialog
        open={confirmSaveOpen}
        title={editingId ? 'Confirm Update Gold Sauda' : 'Confirm Save Gold Sauda'}
        confirmText={editingId ? 'Confirm & Update' : 'Confirm & Save'}
        loading={savingSauda}
        onClose={() => setConfirmSaveOpen(false)}
        onConfirm={executeSubmit}
        rows={(() => {
          const partyObj = parties.find((p) => p._id === formData.partyId);
          const prevCross = Number(editingSauda?.crossQuantity) || 0;
          const crossQty = Math.max(0, (parseFloat(formData.quantity) || 0) - (parseFloat(formData.crossDelivered) || 0) - prevCross);
          return [
            { label: 'Party', value: partyObj?.partyName || editingSauda?.partyId?.partyName || '-' },
            { label: 'Sauda Type', value: formData.saudaType === 'purchase' ? 'Purchase' : 'Sales' },
            { label: 'Category', value: formData.goldCategory === 'kacha' ? 'Kacha Gold' : 'Fine Gold' },
            { label: 'Date', value: formData.saudaDate ? new Date(formData.saudaDate).toLocaleDateString('en-GB') : '-' },
            { label: 'Quantity', value: `${formData.quantity} g` },
            { label: 'Rate', value: `₹${Number(formData.rate || 0).toLocaleString('en-IN')} / ${formData.ratePer || 10}g` },
            { label: 'Est. Amount', value: `₹${calcTotalAmount().toLocaleString('en-IN')}`, highlight: true },
            formData.isCrossCut
              ? {
                  label: 'Cross Cut',
                  value: editingId ? `Yes (${crossQty.toFixed(2)} g)` : 'Yes',
                  highlight: true,
                }
              : null,
            formData.remarks ? { label: 'Remarks', value: formData.remarks } : null,
          ];
        })()}
      />
    </Container>
  );
};

export default GoldSauda;
