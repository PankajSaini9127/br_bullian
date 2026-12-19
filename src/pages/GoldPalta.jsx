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
  FormControlLabel,
  Alert
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  CheckCircle as CheckCircleIcon,
  Science as ScienceIcon,
  CallReceived as ReceiveIcon,
  Receipt as ReceiptIcon,
  Print as PrintIcon,
  Edit as EditIcon,
  MonetizationOn as CashIcon,
  AccountBalance as AccountIcon
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import goldService from '../services/goldService';
import partyService from '../services/partyService';
import { useThemeMode } from '../context/ThemeContext';
import { gradients } from '../theme';

const round2 = (val) => Math.round((Number(val) || 0) * 100) / 100;

const GoldPalta = () => {
  const { mode, modeColors: mc } = useThemeMode();
  const isDark = mode === 'dark';
  const goldAccent = mc?.gold?.accent || (isDark ? '#fbbf24' : '#d97706');
  const goldBg = mc?.gold?.bg || (isDark ? 'rgba(245, 158, 11, 0.12)' : '#fffbeb');
  const goldBorder = mc?.gold?.border || (isDark ? 'rgba(245, 158, 11, 0.28)' : '#fde68a');
  const [paltas, setPaltas] = useState([]);
  const [summary, setSummary] = useState({});
  const [parties, setParties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [filterPartyId, setFilterPartyId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // Dialogs
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [openReceiveDialog, setOpenReceiveDialog] = useState(false);
  const [openViewDialog, setOpenViewDialog] = useState(false);
  const [activePalta, setActivePalta] = useState(null);

  // Create Form State
  const [formData, setFormData] = useState({
    partyId: '',
    date: new Date().toISOString().split('T')[0],
    grossWeight: '',
    estimatedPurity: '',
    kachaItems: [
      { serialNo: 1, itemName: 'Item 1', weight: '', purity: '', fine: '', remark: '' }
    ],
    // Direct settlement fields (optional on create)
    testedPurity: '',
    tukde: '',
    receivedDate: new Date().toISOString().split('T')[0],
    receivedFine: '',
    settlementType: 'none',
    rate: '',
    ratePer: 10,
    cashStatus: 'settled',
    remarks: ''
  });

  // Receive Form State (for completing pending palta)
  const [receiveData, setReceiveData] = useState({
    testedPurity: '',
    tukde: '',
    receivedDate: new Date().toISOString().split('T')[0],
    receivedFine: '',
    settlementType: 'cash',
    rate: '',
    ratePer: 10,
    cashStatus: 'settled',
    remarks: ''
  });

  useEffect(() => {
    fetchParties();
    fetchPaltas();
  }, [page, filterPartyId, filterStatus, filterStartDate, filterEndDate]);

  const fetchParties = async () => {
    try {
      const res = await partyService.getParties();
      setParties(res.data?.parties || res.data || []);
    } catch (err) {
      console.error('Error fetching parties:', err);
    }
  };

  const fetchPaltas = async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 10
      };
      if (filterPartyId) params.partyId = filterPartyId;
      if (filterStatus) params.status = filterStatus;
      if (filterStartDate && filterEndDate) {
        params.startDate = filterStartDate;
        params.endDate = filterEndDate;
      }

      const res = await goldService.getGoldPaltas(params);
      if (res.success) {
        setPaltas(res.data.paltas || []);
        setSummary(res.data.summary || {});
        setTotalPages(res.data.pagination?.totalPages || 1);
      }
    } catch (err) {
      toast.error('पल्टाई रिकॉर्ड लोड करने में त्रुटि: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  // Kacha Items Handler in Create Form
  const handleItemChange = (index, field, value) => {
    const updated = [...formData.kachaItems];
    updated[index][field] = value;

    if (field === 'weight' || field === 'purity') {
      const wt = Number(field === 'weight' ? value : updated[index].weight) || 0;
      const pur = Number(field === 'purity' ? value : updated[index].purity) || 0;
      updated[index].fine = pur > 0 ? round2((wt * pur) / 100) : 0;
    }

    // Auto-update grossWeight if items exist
    const totalWt = updated.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
    setFormData((prev) => ({
      ...prev,
      kachaItems: updated,
      grossWeight: totalWt > 0 ? round2(totalWt) : prev.grossWeight
    }));
  };

  const addItemRow = () => {
    const nextSr = formData.kachaItems.length + 1;
    setFormData((prev) => ({
      ...prev,
      kachaItems: [
        ...prev.kachaItems,
        { serialNo: nextSr, itemName: `Item ${nextSr}`, weight: '', purity: '', fine: '', remark: '' }
      ]
    }));
  };

  const removeItemRow = (index) => {
    if (formData.kachaItems.length === 1) return;
    const updated = formData.kachaItems.filter((_, idx) => idx !== index);
    const reindexed = updated.map((item, idx) => ({ ...item, serialNo: idx + 1 }));
    const totalWt = reindexed.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
    setFormData((prev) => ({
      ...prev,
      kachaItems: reindexed,
      grossWeight: totalWt > 0 ? round2(totalWt) : ''
    }));
  };

  // Helper to calculate Tukde additions live
  const computeLiveValues = (grossWeight, testedPurity, tukde, receivedFine, rate, ratePer = 10, settlementType = 'cash') => {
    const gross = round2(grossWeight);
    const tested = round2(testedPurity);
    const tuk = Number(tukde) || 0;

    // Formula: testedPurity + (tukde / 100)
    // E.g. 94.80 + 0.30 = 95.10
    const finalPurity = tested > 0 ? round2(tested + (tuk / 100)) : 0;
    const expectedFine = finalPurity > 0 ? round2((gross * finalPurity) / 100) : 0;

    let received = 0;
    let difference = 0;
    let diffType = 'none';
    let cashAmt = 0;
    let cashDir = 'none';

    if (receivedFine !== '' && receivedFine !== undefined && receivedFine !== null) {
      received = round2(receivedFine);
      difference = round2(received - expectedFine);

      if (difference < 0) {
        diffType = 'shortage'; // सोना कम आया
        const shortage = Math.abs(difference);
        const ratePerG = (Number(rate) || 0) / (Number(ratePer) || 10);
        cashAmt = round2(shortage * ratePerG);
        cashDir = 'received'; // भाव काटकर कैश लिया (Refiner pays us)
      } else if (difference > 0) {
        diffType = 'excess'; // सोना ज्यादा आया
        const excess = difference;
        const ratePerG = (Number(rate) || 0) / (Number(ratePer) || 10);
        cashAmt = round2(excess * ratePerG);
        cashDir = 'paid'; // कैश दिया (We pay refiner)
      } else {
        diffType = 'exact';
      }
    }

    return {
      gross,
      tested,
      tuk,
      finalPurity,
      expectedFine,
      received,
      difference,
      diffType,
      cashAmt,
      cashDir
    };
  };

  const handleCreateSubmit = async () => {
    if (!formData.partyId) {
      toast.error('रिफाइनर पार्टी चुनें');
      return;
    }
    if (!formData.grossWeight || Number(formData.grossWeight) <= 0) {
      toast.error('सकल वजन (Gross Weight) दर्ज करें');
      return;
    }

    try {
      const payload = {
        ...formData,
        grossWeight: Number(formData.grossWeight),
        estimatedPurity: Number(formData.estimatedPurity) || 0,
        testedPurity: formData.testedPurity ? Number(formData.testedPurity) : 0,
        tukde: formData.tukde ? Number(formData.tukde) : 0,
        receivedFine: formData.receivedFine ? Number(formData.receivedFine) : undefined,
        rate: Number(formData.rate) || 0,
        ratePer: Number(formData.ratePer) || 10,
        kachaItems: formData.kachaItems.filter((i) => Number(i.weight) > 0)
      };

      const res = await goldService.addGoldPalta(payload);
      if (res.success) {
        toast.success(`पल्टाई वाउचर ${res.data.palta.paltaNo} सफलतापूर्वक दर्ज हुआ!`);
        setOpenCreateDialog(false);
        resetCreateForm();
        fetchPaltas();
      }
    } catch (err) {
      toast.error('त्रुटि: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleOpenReceive = (palta) => {
    setActivePalta(palta);
    setReceiveData({
      testedPurity: palta.testedPurity || '',
      tukde: palta.tukde || '',
      receivedDate: new Date().toISOString().split('T')[0],
      receivedFine: palta.receivedFine || '',
      settlementType: palta.settlementType || 'cash',
      rate: palta.rate || '',
      ratePer: palta.ratePer || 10,
      cashStatus: 'settled',
      remarks: palta.remarks || ''
    });
    setOpenReceiveDialog(true);
  };

  const handleReceiveSubmit = async () => {
    if (!receiveData.testedPurity) {
      toast.error('जांच शुद्धता (Tested Purity) दर्ज करें');
      return;
    }
    if (receiveData.receivedFine === '' || receiveData.receivedFine === null) {
      toast.error('वापस प्राप्त फाइन गोल्ड (Received Fine) दर्ज करें');
      return;
    }

    try {
      const payload = {
        ...receiveData,
        testedPurity: Number(receiveData.testedPurity),
        tukde: Number(receiveData.tukde) || 0,
        receivedFine: Number(receiveData.receivedFine),
        rate: Number(receiveData.rate) || 0,
        ratePer: Number(receiveData.ratePer) || 10
      };

      const res = await goldService.receiveGoldPalta(activePalta._id, payload);
      if (res.success) {
        toast.success(`पल्टाई वाउचर ${res.data.palta.paltaNo} का वापसी व हिसाब सफलतापूर्वक दर्ज हुआ!`);
        setOpenReceiveDialog(false);
        fetchPaltas();
      }
    } catch (err) {
      toast.error('त्रुटि: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDelete = async (id, paltaNo) => {
    if (!window.confirm(`क्या आप पल्टाई वाउचर ${paltaNo} को हटाना चाहते हैं?`)) return;
    try {
      const res = await goldService.deleteGoldPalta(id);
      if (res.success) {
        toast.success(`वाउचर ${paltaNo} हटाया गया`);
        fetchPaltas();
      }
    } catch (err) {
      toast.error('हटाने में त्रुटि: ' + (err.response?.data?.message || err.message));
    }
  };

  const resetCreateForm = () => {
    setFormData({
      partyId: '',
      date: new Date().toISOString().split('T')[0],
      grossWeight: '',
      estimatedPurity: '',
      kachaItems: [
        { serialNo: 1, itemName: 'Item 1', weight: '', purity: '', fine: '', remark: '' }
      ],
      testedPurity: '',
      tukde: '',
      receivedDate: new Date().toISOString().split('T')[0],
      receivedFine: '',
      settlementType: 'none',
      rate: '',
      ratePer: 10,
      cashStatus: 'settled',
      remarks: ''
    });
  };

  // Live calculation objects
  const liveReceiveCalcs = activePalta
    ? computeLiveValues(
        activePalta.grossWeight,
        receiveData.testedPurity,
        receiveData.tukde,
        receiveData.receivedFine,
        receiveData.rate,
        receiveData.ratePer,
        receiveData.settlementType
      )
    : {};

  const liveCreateCalcs = computeLiveValues(
    formData.grossWeight,
    formData.testedPurity,
    formData.tukde,
    formData.receivedFine,
    formData.rate,
    formData.ratePer,
    formData.settlementType
  );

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
            <ScienceIcon sx={{ color: goldAccent, fontSize: 36 }} />
            गोल्ड पल्टाई (Melting & Refining)
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            कच्चा सोना पल्टाई, शुद्धता जांच (टुकड़े जोड़कर अंतिम शुद्धता), वापसी फाइन एवं शॉर्टेज/एक्सेस का कैश या खाता सेटलमेंट
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => {
            resetCreateForm();
            setOpenCreateDialog(true);
          }}
          sx={{
            background: gradients.gold || 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            color: '#fff',
            fontWeight: 700,
            borderRadius: 2,
            px: 3,
            py: 1.2,
            boxShadow: '0 4px 14px rgba(217,119,6,0.35)',
            '&:hover': { background: gradients.goldHover || 'linear-gradient(135deg, #d97706 0%, #b45309 100%)' }
          }}
        >
          नया पल्टाई भेजें (Send Palta)
        </Button>
      </Box>

      {/* KPI Summary Cards */}
      <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
          <Card
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 3,
              bgcolor: isDark ? 'rgba(245, 158, 11, 0.08)' : '#f8fafc',
              border: `1px solid ${isDark ? 'rgba(245, 158, 11, 0.25)' : '#e2e8f0'}`,
              borderLeft: `5px solid ${goldAccent}`,
              boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.04)'
            }}
          >
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              कुल भेजा कच्चा सोना
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary', mt: 0.5 }}>
              {summary.totalGrossSent || '0.00'} <Typography component="span" variant="body2">g</Typography>
            </Typography>
            <Typography variant="caption" sx={{ color: goldAccent, fontWeight: 600 }}>
              पेंडिंग: {summary.pendingCount || 0} वाउचर
            </Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
          <Card
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 3,
              bgcolor: isDark ? 'rgba(59, 130, 246, 0.08)' : '#f8fafc',
              border: `1px solid ${isDark ? 'rgba(59, 130, 246, 0.25)' : '#e2e8f0'}`,
              borderLeft: '5px solid #2563eb',
              boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.04)'
            }}
          >
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              अपेक्षित फाइन सोना
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: isDark ? '#60a5fa' : '#2563eb', mt: 0.5 }}>
              {summary.totalExpectedFine || '0.00'} <Typography component="span" variant="body2">g</Typography>
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              शुद्धता + टुकड़े के आधार पर
            </Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
          <Card
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 3,
              bgcolor: isDark ? 'rgba(16, 185, 129, 0.08)' : '#f8fafc',
              border: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.25)' : '#e2e8f0'}`,
              borderLeft: '5px solid #16a34a',
              boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.04)'
            }}
          >
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              प्राप्त फाइन सोना
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: isDark ? '#4ade80' : '#16a34a', mt: 0.5 }}>
              {summary.totalReceivedFine || '0.00'} <Typography component="span" variant="body2">g</Typography>
            </Typography>
            <Typography variant="caption" sx={{ color: isDark ? '#4ade80' : '#16a34a', fontWeight: 600 }}>
              पूर्ण: {summary.completedCount || 0} वाउचर
            </Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
          <Card
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 3,
              bgcolor: isDark ? 'rgba(239, 68, 68, 0.08)' : '#fef2f2',
              border: `1px solid ${isDark ? 'rgba(239, 68, 68, 0.25)' : '#fecaca'}`,
              borderLeft: '5px solid #dc2626',
              boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.04)'
            }}
          >
            <Typography variant="caption" sx={{ color: isDark ? '#fca5a5' : '#dc2626', fontWeight: 600 }}>
              कुल कम आया (Shortage)
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: isDark ? '#f87171' : '#dc2626', mt: 0.5 }}>
              {summary.totalShortage || '0.00'} <Typography component="span" variant="body2">g</Typography>
            </Typography>
            <Typography variant="caption" sx={{ color: isDark ? '#fca5a5' : '#991b1b', fontWeight: 600 }}>
              कैश लिया: ₹ {summary.totalCashReceived?.toLocaleString('en-IN') || 0}
            </Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
          <Card
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 3,
              bgcolor: isDark ? 'rgba(16, 185, 129, 0.08)' : '#f0fdf4',
              border: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.25)' : '#bbf7d0'}`,
              borderLeft: '5px solid #16a34a',
              boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.04)'
            }}
          >
            <Typography variant="caption" sx={{ color: isDark ? '#86efac' : '#16a34a', fontWeight: 600 }}>
              कुल ज्यादा आया (Excess)
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: isDark ? '#4ade80' : '#16a34a', mt: 0.5 }}>
              {summary.totalExcess || '0.00'} <Typography component="span" variant="body2">g</Typography>
            </Typography>
            <Typography variant="caption" sx={{ color: isDark ? '#86efac' : '#166534', fontWeight: 600 }}>
              कैश दिया: ₹ {summary.totalCashPaid?.toLocaleString('en-IN') || 0}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Filters Bar */}
      <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 3, border: `1px solid ${mc.border}`, bgcolor: mc.background.paper }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 4 }}>
            <Autocomplete
              size="small"
              options={parties}
              getOptionLabel={(option) => option.partyName || ''}
              value={parties.find((p) => p._id === filterPartyId) || null}
              onChange={(e, val) => setFilterPartyId(val?._id || '')}
              renderInput={(params) => <TextField {...params} label="रिफाइनर / पार्टी खोजें" />}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 2.5 }}>
            <TextField
              size="small"
              fullWidth
              select
              label="स्थिति (Status)"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              SelectProps={{ native: true }}
            >
              <option value="">सभी (All)</option>
              <option value="sent">पेंडिंग / भेजा गया (Sent)</option>
              <option value="completed">पूर्ण / वापसी दर्ज (Completed)</option>
            </TextField>
          </Grid>

          <Grid size={{ xs: 6, sm: 2.2 }}>
            <TextField
              size="small"
              fullWidth
              type="date"
              label="प्रारंभ दिनांक"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid size={{ xs: 6, sm: 2.2 }}>
            <TextField
              size="small"
              fullWidth
              type="date"
              label="अंतिम दिनांक"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 1.1 }}>
            <Button
              fullWidth
              variant="outlined"
              size="small"
              onClick={() => {
                setFilterPartyId('');
                setFilterStatus('');
                setFilterStartDate('');
                setFilterEndDate('');
              }}
              sx={{ height: 40 }}
            >
              रीसेट
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Paltas Table */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: `1px solid ${mc.border}`, bgcolor: mc.background.paper, overflow: 'hidden' }}>
        <TableContainer>
          <Table size="medium">
            <TableHead sx={{ bgcolor: isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.08)' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>वाउचर सं.</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>दिनांक</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>रिफाइनर / पार्टी</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>भेजा वजन (Gross)</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>जांच + टुकड़े = अंतिम शुद्धता</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>अपेक्षित फाइन</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>प्राप्त फाइन</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>अंतर (Diff)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>सेटलमेंट विवरण</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>स्थिति</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, color: isDark ? '#fbbf24' : '#92400e' }}>एक्शन</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={36} sx={{ color: goldAccent }} />
                    <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>डेटा लोड हो रहा है...</Typography>
                  </TableCell>
                </TableRow>
              ) : paltas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                    कोई पल्टाई रिकॉर्ड नहीं मिला
                  </TableCell>
                </TableRow>
              ) : (
                paltas.map((palta) => {
                  const isCompleted = palta.status === 'completed';
                  const isShortage = palta.differenceType === 'shortage';
                  const isExcess = palta.differenceType === 'excess';
                  const diffColor = isShortage ? '#dc2626' : isExcess ? '#16a34a' : '#2563eb';

                  return (
                    <TableRow key={palta._id} hover sx={{ '&:hover': { bgcolor: isDark ? 'rgba(245, 158, 11, 0.08)' : '#fffbeb' } }}>
                      <TableCell sx={{ fontWeight: 600, color: goldAccent }}>
                        {palta.paltaNo}
                      </TableCell>
                      <TableCell>{new Date(palta.date).toLocaleDateString('en-IN')}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{palta.partyId?.partyName || '-'}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>
                        {round2(palta.grossWeight)} g
                      </TableCell>
                      <TableCell align="center">
                        {palta.testedPurity > 0 ? (
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {palta.finalPurity}%
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                              ({palta.testedPurity}% + {palta.tukde} टुकड़े)
                            </Typography>
                          </Box>
                        ) : (
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>जांच बाकी</Typography>
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: isDark ? '#60a5fa' : '#2563eb' }}>
                        {round2(palta.expectedFine)} g
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: isCompleted ? (isDark ? '#4ade80' : '#16a34a') : 'text.secondary' }}>
                        {isCompleted ? `${round2(palta.receivedFine)} g` : '-'}
                      </TableCell>
                      <TableCell align="center">
                        {isCompleted ? (
                          <Chip
                            size="small"
                            label={
                              isShortage
                                ? `-${Math.abs(palta.fineDifference)} g (कम)`
                                : isExcess
                                ? `+${palta.fineDifference} g (ज्यादा)`
                                : '0.00 g (बराबर)'
                            }
                            sx={{
                              bgcolor: isShortage
                                ? (isDark ? 'rgba(239, 68, 68, 0.2)' : '#fee2e2')
                                : isExcess
                                ? (isDark ? 'rgba(16, 185, 129, 0.2)' : '#dcfce7')
                                : (isDark ? 'rgba(59, 130, 246, 0.2)' : '#e0f2fe'),
                              color: isShortage
                                ? (isDark ? '#fca5a5' : '#dc2626')
                                : isExcess
                                ? (isDark ? '#86efac' : '#16a34a')
                                : (isDark ? '#93c5fd' : '#2563eb'),
                              fontWeight: 700
                            }}
                          />
                        ) : (
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>-</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {isCompleted ? (
                          <Box>
                            {palta.settlementType === 'cash' || palta.settlementType === 'both' ? (
                              <Typography variant="caption" sx={{ display: 'block', fontWeight: 600, color: isShortage ? (isDark ? '#fcd34d' : '#b45309') : (isDark ? '#4ade80' : '#166534') }}>
                                {palta.cashAction === 'received'
                                  ? `कैश लिया: ₹${palta.cashAmount?.toLocaleString('en-IN')}`
                                  : `कैश दिया: ₹${palta.cashAmount?.toLocaleString('en-IN')}`}
                              </Typography>
                            ) : null}
                            {palta.settlementType === 'account_gold' || palta.settlementType === 'both' ? (
                              <Typography variant="caption" sx={{ display: 'block', fontWeight: 600, color: isDark ? '#a5b4fc' : '#4338ca' }}>
                                {palta.accountGoldDirection === 'lena'
                                  ? `खाते में गोल्ड लेना: ${palta.accountGoldWeight}g`
                                  : `खाते में गोल्ड देना: ${palta.accountGoldWeight}g`}
                              </Typography>
                            ) : null}
                            {palta.settlementType === 'none' && (
                              <Typography variant="caption" sx={{ color: 'text.secondary' }}>कोई हिसाब नहीं</Typography>
                            )}
                          </Box>
                        ) : (
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>-</Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={isCompleted ? 'पूर्ण (Completed)' : 'पेंडिंग (Sent)'}
                          color={isCompleted ? 'success' : 'warning'}
                          variant="outlined"
                          sx={{ fontWeight: 600 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={0.5} justifyContent="center">
                          {!isCompleted && (
                            <Tooltip title="वापसी व हिसाब दर्ज करें">
                              <Button
                                size="small"
                                variant="contained"
                                startIcon={<ReceiveIcon sx={{ fontSize: 16 }} />}
                                onClick={() => handleOpenReceive(palta)}
                                sx={{
                                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                  '&:hover': { background: 'linear-gradient(135deg, #059669 0%, #047857 100%)' },
                                  fontSize: '0.75rem',
                                  py: 0.3,
                                  px: 1,
                                  borderRadius: 1.5,
                                  textTransform: 'none'
                                }}
                              >
                                वापसी
                              </Button>
                            </Tooltip>
                          )}
                          <Tooltip title="विवरण देखें">
                            <IconButton
                              size="small"
                              onClick={() => {
                                setActivePalta(palta);
                                setOpenViewDialog(true);
                              }}
                              sx={{ color: isDark ? '#60a5fa' : '#2563eb' }}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="हटाएं">
                            <IconButton
                              size="small"
                              onClick={() => handleDelete(palta._id, palta.paltaNo)}
                              sx={{ color: isDark ? '#f87171' : '#dc2626' }}
                            >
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

        {/* Pagination */}
        {totalPages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 2, borderTop: `1px solid ${mc.border}` }}>
            <Pagination
              count={totalPages}
              page={page}
              onChange={(e, val) => setPage(val)}
              color="primary"
            />
          </Box>
        )}
      </Paper>

      {/* ===================== CREATE PALTA DIALOG ===================== */}
      <Dialog
        open={openCreateDialog}
        onClose={() => setOpenCreateDialog(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: mc.background.paper,
            backgroundImage: 'none',
            border: `1px solid ${mc.border}`
          }
        }}
      >
        <DialogTitle sx={{ bgcolor: goldBg, borderBottom: `1px solid ${goldBorder}`, display: 'flex', alignItems: 'center', gap: 1 }}>
          <ScienceIcon sx={{ color: goldAccent }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: goldAccent }}>
            नया कच्चा सोना पल्टाई भेजें (Send Gold to Palta)
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Autocomplete
                options={parties}
                getOptionLabel={(p) => p.partyName || ''}
                value={parties.find((p) => p._id === formData.partyId) || null}
                onChange={(e, val) => setFormData((prev) => ({ ...prev, partyId: val?._id || '' }))}
                renderInput={(params) => <TextField {...params} label="रिफाइनर / पार्टी *" required />}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                fullWidth
                type="date"
                label="भेजने की दिनांक *"
                value={formData.date}
                onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                fullWidth
                type="number"
                label="सकल वजन (Gross Wt) *"
                value={formData.grossWeight}
                onChange={(e) => setFormData((prev) => ({ ...prev, grossWeight: e.target.value }))}
                InputProps={{ endAdornment: <InputAdornment position="end">g</InputAdornment> }}
                required
              />
            </Grid>

            {/* Optional Kacha Items Breakdown */}
            <Grid size={{ xs: 12 }}>
              <Box sx={{ border: `1px solid ${mc.border}`, p: 2, borderRadius: 2, bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDark ? '#e2e8f0' : '#334155' }}>
                    कच्चा सोना विवरण (वैकल्पिक - Multiple Items)
                  </Typography>
                  <Button size="small" startIcon={<AddIcon />} onClick={addItemRow} sx={{ textTransform: 'none', color: goldAccent }}>
                    + आइटम जोड़ें
                  </Button>
                </Box>
                {formData.kachaItems.map((item, idx) => (
                  <Grid container spacing={1} key={idx} sx={{ mb: 1 }} alignItems="center">
                    <Grid size={{ xs: 6, sm: 1.5 }}>
                      <TextField
                        size="small"
                        fullWidth
                        label="क्र.सं."
                        value={item.serialNo}
                        InputProps={{ readOnly: true }}
                      />
                    </Grid>
                    <Grid size={{ xs: 6, sm: 3.5 }}>
                      <TextField
                        size="small"
                        fullWidth
                        label="आइटम नाम"
                        value={item.itemName}
                        onChange={(e) => handleItemChange(idx, 'itemName', e.target.value)}
                      />
                    </Grid>
                    <Grid size={{ xs: 4, sm: 2 }}>
                      <TextField
                        size="small"
                        fullWidth
                        type="number"
                        label="वजन (g)"
                        value={item.weight}
                        onChange={(e) => handleItemChange(idx, 'weight', e.target.value)}
                      />
                    </Grid>
                    <Grid size={{ xs: 4, sm: 2 }}>
                      <TextField
                        size="small"
                        fullWidth
                        type="number"
                        label="टच (%)"
                        value={item.purity}
                        onChange={(e) => handleItemChange(idx, 'purity', e.target.value)}
                      />
                    </Grid>
                    <Grid size={{ xs: 4, sm: 2 }}>
                      <TextField
                        size="small"
                        fullWidth
                        label="फाइन (g)"
                        value={item.fine}
                        InputProps={{ readOnly: true }}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 1 }}>
                      <IconButton size="small" onClick={() => removeItemRow(idx)} color="error" disabled={formData.kachaItems.length === 1}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Grid>
                  </Grid>
                ))}
              </Box>
            </Grid>

            {/* Direct Return / Testing Fields (Optional on creation if already returned) */}
            <Grid size={{ xs: 12 }}>
              <Divider sx={{ my: 1 }}>
                <Chip label="जांच और वापसी विवरण (यदि अभी प्राप्त हो गया हो)" size="small" />
              </Divider>
            </Grid>

            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                fullWidth
                type="number"
                label="जांच शुद्धता (Purity %)"
                placeholder="उदा. 94.80"
                value={formData.testedPurity}
                onChange={(e) => setFormData((prev) => ({ ...prev, testedPurity: e.target.value }))}
                InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                fullWidth
                type="number"
                label="टुकड़े (Tukde)"
                placeholder="उदा. 30"
                value={formData.tukde}
                onChange={(e) => setFormData((prev) => ({ ...prev, tukde: e.target.value }))}
                helperText={formData.tukde ? `+${Number(formData.tukde) / 100}%` : 'दशमलव के बाद जुड़ेगा'}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                fullWidth
                label="अंतिम शुद्धता (Final Purity)"
                value={liveCreateCalcs.finalPurity ? `${liveCreateCalcs.finalPurity} %` : ''}
                InputProps={{ readOnly: true }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                fullWidth
                label="अपेक्षित फाइन (Expected Fine)"
                value={liveCreateCalcs.expectedFine ? `${liveCreateCalcs.expectedFine} g` : ''}
                InputProps={{ readOnly: true }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                type="number"
                label="वापस प्राप्त फाइन सोना (g)"
                value={formData.receivedFine}
                onChange={(e) => setFormData((prev) => ({ ...prev, receivedFine: e.target.value }))}
                InputProps={{ endAdornment: <InputAdornment position="end">g</InputAdornment> }}
              />
            </Grid>

            {formData.receivedFine !== '' && (
              <Grid size={{ xs: 12, sm: 8 }}>
                <Alert
                  severity={
                    liveCreateCalcs.diffType === 'shortage'
                      ? 'error'
                      : liveCreateCalcs.diffType === 'excess'
                      ? 'success'
                      : 'info'
                  }
                  sx={{ py: 0.5 }}
                >
                  {liveCreateCalcs.diffType === 'shortage' && (
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      सोना कम आया: {Math.abs(liveCreateCalcs.difference)} g (रिफाइनर भाव काटकर कैश देगा या खाते में गोल्ड लेना जुड़ेगा)
                    </Typography>
                  )}
                  {liveCreateCalcs.diffType === 'excess' && (
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      सोना ज्यादा आया: {liveCreateCalcs.difference} g (रिफाइनर को कैश देना होगा या खाते में गोल्ड देना जुड़ेगा)
                    </Typography>
                  )}
                  {liveCreateCalcs.diffType === 'exact' && (
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      सोना पूरा बराबर आया (0.00 g अंतर)
                    </Typography>
                  )}
                </Alert>
              </Grid>
            )}

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                rows={2}
                label="रिमार्क / नोट"
                value={formData.remarks}
                onChange={(e) => setFormData((prev) => ({ ...prev, remarks: e.target.value }))}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', borderTop: `1px solid ${mc.border}` }}>
          <Button onClick={() => setOpenCreateDialog(false)}>रद्द करें</Button>
          <Button
            variant="contained"
            onClick={handleCreateSubmit}
            sx={{
              background: gradients.gold,
              '&:hover': { background: gradients.goldHover },
              color: '#fff',
              px: 3,
              fontWeight: 600
            }}
          >
            सुरक्षित करें (Save Palta)
          </Button>
        </DialogActions>
      </Dialog>

      {/* ===================== RECEIVE RETURN & SETTLE DIALOG ===================== */}
      <Dialog
        open={openReceiveDialog}
        onClose={() => setOpenReceiveDialog(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: mc.background.paper,
            backgroundImage: 'none',
            border: `1px solid ${mc.border}`
          }
        }}
      >
        <DialogTitle sx={{ bgcolor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#f0fdf4', borderBottom: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.3)' : '#bbf7d0'}`, display: 'flex', alignItems: 'center', gap: 1 }}>
          <ReceiveIcon sx={{ color: isDark ? '#34d399' : '#16a34a' }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: isDark ? '#34d399' : '#166534' }}>
            पल्टाई वापसी एवं हिसाब दर्ज करें ({activePalta?.paltaNo})
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          {activePalta && (
            <Box sx={{ mb: 3, p: 2, bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc', borderRadius: 2, border: `1px solid ${mc.border}` }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 4 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>रिफाइनर पार्टी</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 700 }}>{activePalta.partyId?.partyName}</Typography>
                </Grid>
                <Grid size={{ xs: 4 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>भेजने की दिनांक</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>{new Date(activePalta.date).toLocaleDateString('en-IN')}</Typography>
                </Grid>
                <Grid size={{ xs: 4 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>भेजा गया सकल वजन</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 700, color: goldAccent }}>{round2(activePalta.grossWeight)} g</Typography>
                </Grid>
              </Grid>
            </Box>
          )}

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                type="date"
                label="वापसी दिनांक *"
                value={receiveData.receivedDate}
                onChange={(e) => setReceiveData((prev) => ({ ...prev, receivedDate: e.target.value }))}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                type="number"
                label="जांच शुद्धता (Tested Purity %) *"
                placeholder="उदा. 94.80"
                value={receiveData.testedPurity}
                onChange={(e) => setReceiveData((prev) => ({ ...prev, testedPurity: e.target.value }))}
                InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }}
                required
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                type="number"
                label="टुकड़े (Tukde)"
                placeholder="उदा. 30"
                value={receiveData.tukde}
                onChange={(e) => setReceiveData((prev) => ({ ...prev, tukde: e.target.value }))}
                helperText={receiveData.tukde ? `+${(Number(receiveData.tukde) / 100).toFixed(2)}% (दशमलव के बाद जुड़ेगा)` : 'दशमलव के बाद जुड़ेगा (उदा. 30 = +0.30%)'}
              />
            </Grid>

            {/* Calculated Final Purity & Expected Fine Display */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper sx={{ p: 1.5, bgcolor: isDark ? 'rgba(3, 105, 161, 0.15)' : '#f0f9ff', border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.3)' : '#bae6fd'}`, borderRadius: 2 }}>
                <Typography variant="caption" sx={{ color: isDark ? '#38bdf8' : '#0369a1', fontWeight: 600 }}>
                  अंतिम शुद्धता (Final Purity = जांच + टुकड़े):
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 700, color: isDark ? '#38bdf8' : '#0284c7' }}>
                  {liveReceiveCalcs.finalPurity || 0} %
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {liveReceiveCalcs.tested}% + {(liveReceiveCalcs.tuk / 100).toFixed(2)}%
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper sx={{ p: 1.5, bgcolor: isDark ? 'rgba(3, 105, 161, 0.15)' : '#f0f9ff', border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.3)' : '#bae6fd'}`, borderRadius: 2 }}>
                <Typography variant="caption" sx={{ color: isDark ? '#38bdf8' : '#0369a1', fontWeight: 600 }}>
                  अपेक्षित फाइन सोना (Expected Fine):
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 700, color: isDark ? '#38bdf8' : '#0284c7' }}>
                  {liveReceiveCalcs.expectedFine || 0} g
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  ({activePalta?.grossWeight}g × {liveReceiveCalcs.finalPurity}%) ÷ 100
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                type="number"
                label="वापस प्राप्त फाइन सोना (Received Fine) *"
                placeholder="उदा. 95.00"
                value={receiveData.receivedFine}
                onChange={(e) => setReceiveData((prev) => ({ ...prev, receivedFine: e.target.value }))}
                InputProps={{ endAdornment: <InputAdornment position="end">g</InputAdornment> }}
                required
              />
            </Grid>

            {/* Live Difference Display */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor:
                    liveReceiveCalcs.diffType === 'shortage'
                      ? (isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2')
                      : liveReceiveCalcs.diffType === 'excess'
                      ? (isDark ? 'rgba(16, 185, 129, 0.15)' : '#f0fdf4')
                      : (isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc'),
                  border: `1px solid ${
                    liveReceiveCalcs.diffType === 'shortage'
                      ? (isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca')
                      : liveReceiveCalcs.diffType === 'excess'
                      ? (isDark ? 'rgba(16, 185, 129, 0.3)' : '#bbf7d0')
                      : mc.border
                  }`
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 700,
                    color:
                      liveReceiveCalcs.diffType === 'shortage'
                        ? '#ef4444'
                        : liveReceiveCalcs.diffType === 'excess'
                        ? '#10b981'
                        : 'text.secondary'
                  }}
                >
                  {liveReceiveCalcs.diffType === 'shortage'
                    ? '⚠️ सोना कम आया (Shortage):'
                    : liveReceiveCalcs.diffType === 'excess'
                    ? '✨ सोना ज्यादा आया (Excess):'
                    : 'अंतर (Difference):'}
                </Typography>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                    color:
                      liveReceiveCalcs.diffType === 'shortage'
                        ? '#ef4444'
                        : liveReceiveCalcs.diffType === 'excess'
                        ? '#10b981'
                        : 'text.primary'
                  }}
                >
                  {liveReceiveCalcs.difference !== undefined
                    ? `${liveReceiveCalcs.difference > 0 ? '+' : ''}${liveReceiveCalcs.difference} g`
                    : '0.00 g'}
                </Typography>
              </Paper>
            </Grid>

            {/* Settlement Selection */}
            {liveReceiveCalcs.diffType !== 'none' && liveReceiveCalcs.diffType !== 'exact' && (
              <Grid size={{ xs: 12 }}>
                <Paper sx={{ p: 2, bgcolor: goldBg, border: `1px solid ${goldBorder}`, borderRadius: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: goldAccent, mb: 1 }}>
                    अंतर का हिसाब / सेटलमेंट चुनें:
                  </Typography>

                  <RadioGroup
                    row
                    value={receiveData.settlementType}
                    onChange={(e) => setReceiveData((prev) => ({ ...prev, settlementType: e.target.value }))}
                  >
                    <FormControlLabel
                      value="cash"
                      control={<Radio sx={{ color: goldAccent, '&.Mui-checked': { color: goldAccent } }} />}
                      label={
                        liveReceiveCalcs.diffType === 'shortage'
                          ? 'भाव काटकर कैश लिया (Cash Received)'
                          : 'कैश दिया (Cash Paid)'
                      }
                    />
                    <FormControlLabel
                      value="account_gold"
                      control={<Radio sx={{ color: goldAccent, '&.Mui-checked': { color: goldAccent } }} />}
                      label={
                        liveReceiveCalcs.diffType === 'shortage'
                          ? 'खाते में गोल्ड लेना (Lena)'
                          : 'खाते में गोल्ड देना (Dena)'
                      }
                    />
                    <FormControlLabel value="both" control={<Radio sx={{ color: goldAccent, '&.Mui-checked': { color: goldAccent } }} />} label="दोनों (Both)" />
                    <FormControlLabel value="none" control={<Radio sx={{ color: goldAccent, '&.Mui-checked': { color: goldAccent } }} />} label="कोई नहीं (None)" />
                  </RadioGroup>

                  {(receiveData.settlementType === 'cash' || receiveData.settlementType === 'both') && (
                    <Box sx={{ mt: 2, p: 2, bgcolor: isDark ? 'rgba(20, 20, 32, 0.85)' : '#fff', borderRadius: 2, border: `1px solid ${goldBorder}` }}>
                      <Grid container spacing={2} alignItems="center">
                        <Grid size={{ xs: 12, sm: 4 }}>
                          <TextField
                            fullWidth
                            size="small"
                            type="number"
                            label="गोल्ड भाव (Rate) *"
                            placeholder="उदा. 74500"
                            value={receiveData.rate}
                            onChange={(e) => setReceiveData((prev) => ({ ...prev, rate: e.target.value }))}
                            InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 3 }}>
                          <TextField
                            size="small"
                            fullWidth
                            select
                            label="प्रति (Per)"
                            value={receiveData.ratePer}
                            onChange={(e) => setReceiveData((prev) => ({ ...prev, ratePer: Number(e.target.value) }))}
                            SelectProps={{ native: true }}
                          >
                            <option value={10}>10 ग्राम (Per 10g)</option>
                            <option value={1}>1 ग्राम (Per 1g)</option>
                          </TextField>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 5 }}>
                          <Box sx={{ p: 1, bgcolor: liveReceiveCalcs.diffType === 'shortage' ? (isDark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2') : (isDark ? 'rgba(16, 185, 129, 0.15)' : '#f0fdf4'), borderRadius: 1.5 }}>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                              {liveReceiveCalcs.diffType === 'shortage'
                                ? 'रिफाइनर से कुल कैश लेना:'
                                : 'रिफाइनर को कुल कैश देना:'}
                            </Typography>
                            <Typography variant="h6" sx={{ fontWeight: 700, color: liveReceiveCalcs.diffType === 'shortage' ? '#f59e0b' : '#10b981' }}>
                              ₹ {liveReceiveCalcs.cashAmt?.toLocaleString('en-IN') || '0'}
                            </Typography>
                          </Box>
                        </Grid>
                      </Grid>
                    </Box>
                  )}

                  {(receiveData.settlementType === 'account_gold' || receiveData.settlementType === 'both') && (
                    <Box sx={{ mt: 2, p: 1.5, bgcolor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff', borderRadius: 1.5, border: `1px solid ${isDark ? 'rgba(99, 102, 241, 0.3)' : '#c7d2fe'}` }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: isDark ? '#a5b4fc' : '#3730a3' }}>
                        खाते में असर:{' '}
                        {liveReceiveCalcs.diffType === 'shortage'
                          ? `रिफाइनर खाते में ${Math.abs(liveReceiveCalcs.difference)}g गोल्ड लेना (Debit) दर्ज होगा`
                          : `रिफाइनर खाते में ${liveReceiveCalcs.difference}g गोल्ड देना (Credit) दर्ज होगा`}
                      </Typography>
                    </Box>
                  )}
                </Paper>
              </Grid>
            )}

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                rows={2}
                label="रिमार्क / नोट"
                value={receiveData.remarks}
                onChange={(e) => setReceiveData((prev) => ({ ...prev, remarks: e.target.value }))}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', borderTop: `1px solid ${mc.border}` }}>
          <Button onClick={() => setOpenReceiveDialog(false)}>रद्द करें</Button>
          <Button
            variant="contained"
            onClick={handleReceiveSubmit}
            sx={{
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              '&:hover': { background: 'linear-gradient(135deg, #059669 0%, #047857 100%)' },
              color: '#fff',
              px: 3,
              fontWeight: 600
            }}
          >
            वापसी व हिसाब सुरक्षित करें (Confirm & Settle)
          </Button>
        </DialogActions>
      </Dialog>

      {/* ===================== VIEW VOUCHER DIALOG ===================== */}
      <Dialog
        open={openViewDialog}
        onClose={() => setOpenViewDialog(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: mc.background.paper,
            backgroundImage: 'none',
            border: `1px solid ${mc.border}`
          }
        }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: goldBg, borderBottom: `1px solid ${goldBorder}` }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: goldAccent }}>
            पल्टाई वाउचर: {activePalta?.paltaNo}
          </Typography>
          <Button size="small" startIcon={<PrintIcon />} onClick={() => window.print()} sx={{ color: goldAccent }}>
            प्रिंट
          </Button>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {activePalta && (
            <Box>
              <Table size="small">
                <TableBody>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>रिफाइनर / पार्टी</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{activePalta.partyId?.partyName}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>भेजने की दिनांक</TableCell>
                    <TableCell>{new Date(activePalta.date).toLocaleDateString('en-IN')}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>सकल वजन (Gross Sent)</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: goldAccent }}>{round2(activePalta.grossWeight)} g</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>जांच शुद्धता (Tested Purity)</TableCell>
                    <TableCell>{activePalta.testedPurity}%</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>टुकड़े जोड़े (Tukde Added)</TableCell>
                    <TableCell>+{activePalta.tukde} टुकड़े (+{(Number(activePalta.tukde) / 100).toFixed(2)}%)</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>अंतिम शुद्धता (Final Purity)</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: isDark ? '#38bdf8' : '#0284c7' }}>{activePalta.finalPurity}%</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>अपेक्षित फाइन सोना</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: isDark ? '#60a5fa' : '#2563eb' }}>{round2(activePalta.expectedFine)} g</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>वापस प्राप्त फाइन सोना</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: isDark ? '#34d399' : '#16a34a' }}>{round2(activePalta.receivedFine)} g</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>अंतर (Difference)</TableCell>
                    <TableCell
                      sx={{
                        fontWeight: 700,
                        color:
                          activePalta.differenceType === 'shortage'
                            ? '#ef4444'
                            : activePalta.differenceType === 'excess'
                            ? '#10b981'
                            : 'text.secondary'
                      }}
                    >
                      {activePalta.fineDifference > 0 ? `+${activePalta.fineDifference}` : activePalta.fineDifference} g
                      {' '}({activePalta.differenceType === 'shortage' ? 'कम आया' : activePalta.differenceType === 'excess' ? 'ज्यादा आया' : 'बराबर'})
                    </TableCell>
                  </TableRow>
                  {activePalta.cashAmount > 0 && (
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>कैश सेटलमेंट</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: activePalta.cashAction === 'received' ? '#f59e0b' : '#10b981' }}>
                        ₹ {activePalta.cashAmount?.toLocaleString('en-IN')} ({activePalta.cashAction === 'received' ? 'कैश लिया' : 'कैश दिया'})
                      </TableCell>
                    </TableRow>
                  )}
                  {activePalta.accountGoldWeight > 0 && (
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>खाता गोल्ड सेटलमेंट</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: isDark ? '#a5b4fc' : '#4338ca' }}>
                        {activePalta.accountGoldWeight}g ({activePalta.accountGoldDirection === 'lena' ? 'गोल्ड लेना' : 'गोल्ड देना'})
                      </TableCell>
                    </TableRow>
                  )}
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>स्थिति (Status)</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={activePalta.status === 'completed' ? 'पूर्ण (Completed)' : 'पेंडिंग (Sent)'}
                        color={activePalta.status === 'completed' ? 'success' : 'warning'}
                      />
                    </TableCell>
                  </TableRow>
                  {activePalta.remarks && (
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>रिमार्क</TableCell>
                      <TableCell>{activePalta.remarks}</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', borderTop: `1px solid ${mc.border}` }}>
          <Button onClick={() => setOpenViewDialog(false)}>बंद करें</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default GoldPalta;
