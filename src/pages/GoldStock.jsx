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
  Card,
  CircularProgress,
  Stack,
  Divider,
  Pagination
} from '@mui/material';
import {
  Inventory as StockIcon,
  TrendingUp as InIcon,
  TrendingDown as OutIcon,
  Science as PaltaIcon,
  Print as PrintIcon,
  FilterAlt as FilterIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import goldService from '../services/goldService';
import { useThemeMode } from '../context/ThemeContext';
import { gradients } from '../theme';

const round2 = (val) => Math.round((Number(val) || 0) * 100) / 100;

const GoldStock = () => {
  const { mode, modeColors: mc } = useThemeMode();
  const isDark = mode === 'dark';
  const goldAccent = mc?.gold?.accent || (isDark ? '#fbbf24' : '#d97706');
  const goldBg = mc?.gold?.bg || (isDark ? 'rgba(245, 158, 11, 0.12)' : '#fffbeb');
  const goldBorder = mc?.gold?.border || (isDark ? 'rgba(245, 158, 11, 0.28)' : '#fde68a');

  const [stockData, setStockData] = useState({
    fineGold: { totalPurchased: 0, paltaReceived: 0, totalSold: 0, currentBalance: 0 },
    kachaGold: {
      totalPurchasedGross: 0,
      totalPurchasedFine: 0,
      sentToPaltaGross: 0,
      totalSoldGross: 0,
      totalSoldFine: 0,
      currentBalanceGross: 0,
      currentBalanceFine: 0
    },
    totalHoldingFine: 0,
    movements: []
  });
  const [loading, setLoading] = useState(false);

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterType, setFilterType] = useState('all'); // all, fine, kacha
  const [page, setPage] = useState(1);
  const rowsPerPage = 15;

  useEffect(() => {
    fetchStock();
  }, [startDate, endDate]);

  const fetchStock = async () => {
    setLoading(true);
    try {
      const params = {};
      if (startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const res = await goldService.getGoldStockSummary(params);
      if (res.success && res.data) {
        setStockData(res.data);
      }
    } catch (err) {
      toast.error('स्टॉक विवरण लोड करने में त्रुटि: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const movements = stockData.movements || [];

  const filteredMovements = movements.filter((m) => {
    if (filterType === 'fine' && m.goldType !== 'fine') return false;
    if (filterType === 'kacha' && m.goldType !== 'kacha') return false;
    return true;
  });

  const totalPages = Math.ceil(filteredMovements.length / rowsPerPage) || 1;
  const paginatedMovements = filteredMovements.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const fine = stockData.fineGold || {};
  const kacha = stockData.kachaGold || {};

  return (
    <Container maxWidth="xl" sx={{ mt: 3, mb: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              background: gradients.gold,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em'
            }}
          >
            <StockIcon sx={{ color: goldAccent, fontSize: 36, WebkitTextFillColor: 'initial' }} />
            गोल्ड स्टॉक रजिस्टर (Gold Stock & Inventory)
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            फाइन गोल्ड और कच्चा गोल्ड का लाइव स्टॉक, पल्टाई आवक-जावक एवं विस्तृत मूवमेंट लेजर
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap">
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={fetchStock}
            sx={{ borderRadius: 2, borderColor: mc.border }}
          >
            रिफ्रेश
          </Button>
          <Button
            variant="contained"
            startIcon={<PrintIcon />}
            onClick={() => window.print()}
            sx={{
              background: gradients.gold,
              '&:hover': { background: gradients.goldHover },
              color: '#fff',
              borderRadius: 2,
              fontWeight: 600
            }}
          >
            प्रिंट रजिस्टर
          </Button>
        </Stack>
      </Box>

      {/* Main Stock KPI Highlights */}
      <Grid container spacing={{ xs: 1.25, sm: 2, md: 2.5 }} sx={{ mb: 3 }}>
        {/* Card 1: Fine Gold Live Stock */}
        <Grid size={{ xs: 6, sm: 6, md: 3 }}>
          <Card
            sx={{
              p: 2.5,
              borderRadius: 3,
              bgcolor: mc.background.paper,
              backgroundImage: 'none',
              border: `1px solid ${goldBorder}`,
              borderLeft: `4px solid ${goldAccent}`,
              boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.06)'
            }}
          >
            <Typography variant="caption" sx={{ color: goldAccent, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              फाइन गोल्ड स्टॉक (Fine Balance)
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 800, color: goldAccent, mt: 1 }}>
              {round2(fine.currentBalance)} <Typography component="span" variant="h6">g</Typography>
            </Typography>
            <Divider sx={{ my: 1, borderColor: mc.border }} />
            <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 0.5, fontSize: { xs: '0.68rem', sm: '0.75rem' }, color: 'text.secondary' }}>
              <span style={{ color: '#10b981', fontWeight: 600 }}>खरीद: +{round2(fine.totalPurchased)}g</span>
              <span style={{ color: goldAccent, fontWeight: 600 }}>पल्टाई: +{round2(fine.paltaReceived)}g</span>
              <span style={{ color: '#ef4444', fontWeight: 600 }}>बिक्री: -{round2(fine.totalSold)}g</span>
            </Box>
          </Card>
        </Grid>

        {/* Card 2: Kacha Gold Gross Stock */}
        <Grid size={{ xs: 6, sm: 6, md: 3 }}>
          <Card
            sx={{
              p: 2.5,
              borderRadius: 3,
              bgcolor: mc.background.paper,
              backgroundImage: 'none',
              border: `1px solid ${isDark ? 'rgba(249, 115, 22, 0.3)' : '#fed7aa'}`,
              borderLeft: '4px solid #f97316',
              boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.06)'
            }}
          >
            <Typography variant="caption" sx={{ color: '#f97316', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              कच्चा गोल्ड ग्रॉस वजन (Kacha Gross)
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#f97316', mt: 1 }}>
              {round2(kacha.currentBalanceGross)} <Typography component="span" variant="h6">g</Typography>
            </Typography>
            <Divider sx={{ my: 1, borderColor: mc.border }} />
            <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 0.5, fontSize: { xs: '0.68rem', sm: '0.75rem' }, color: 'text.secondary' }}>
              <span style={{ color: '#10b981', fontWeight: 600 }}>खरीद: +{round2(kacha.totalPurchasedGross)}g</span>
              <span style={{ color: goldAccent, fontWeight: 600 }}>पल्टाई भेजा: -{round2(kacha.sentToPaltaGross)}g</span>
              <span style={{ color: '#ef4444', fontWeight: 600 }}>बिक्री: -{round2(kacha.totalSoldGross)}g</span>
            </Box>
          </Card>
        </Grid>

        {/* Card 3: Kacha Gold Fine Equivalent */}
        <Grid size={{ xs: 6, sm: 6, md: 3 }}>
          <Card
            sx={{
              p: 2.5,
              borderRadius: 3,
              bgcolor: mc.background.paper,
              backgroundImage: 'none',
              border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.3)' : '#bae6fd'}`,
              borderLeft: '4px solid #0284c7',
              boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.06)'
            }}
          >
            <Typography variant="caption" sx={{ color: isDark ? '#38bdf8' : '#0369a1', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              कच्चा गोल्ड फाइन समतुल्य (Kacha Fine)
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 800, color: isDark ? '#38bdf8' : '#0284c7', mt: 1 }}>
              {round2(kacha.currentBalanceFine)} <Typography component="span" variant="h6">g</Typography>
            </Typography>
            <Divider sx={{ my: 1, borderColor: mc.border }} />
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
              कच्चे सोने में मौजूद शुद्ध फाइन धातु
            </Typography>
          </Card>
        </Grid>

        {/* Card 4: Total Holding Fine */}
        <Grid size={{ xs: 6, sm: 6, md: 3 }}>
          <Card
            sx={{
              p: 2.5,
              borderRadius: 3,
              bgcolor: mc.background.paper,
              backgroundImage: 'none',
              border: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.3)' : '#bbf7d0'}`,
              borderLeft: '4px solid #10b981',
              boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.06)'
            }}
          >
            <Typography variant="caption" sx={{ color: isDark ? '#34d399' : '#15803d', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              कुल गोल्ड होल्डिंग (Total Gold Holding)
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 800, color: isDark ? '#34d399' : '#15803d', mt: 1 }}>
              {round2(stockData.totalHoldingFine)} <Typography component="span" variant="h6">g</Typography>
            </Typography>
            <Divider sx={{ my: 1, borderColor: mc.border }} />
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
              फाइन सोना ({round2(fine.currentBalance)}g) + कच्चा फाइन ({round2(kacha.currentBalanceFine)}g)
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Filter Toolbar */}
      <Paper sx={{ p: 2, mb: 3, borderRadius: 2, bgcolor: mc.background.paper, backgroundImage: 'none', border: `1px solid ${mc.border}` }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              size="small"
              fullWidth
              select
              label="गोल्ड प्रकार (Filter Gold Type)"
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value);
                setPage(1);
              }}
              SelectProps={{ native: true }}
            >
              <option value="all">सभी रिकॉर्ड (All Types)</option>
              <option value="fine">फाइन गोल्ड (Fine Gold)</option>
              <option value="kacha">कच्चा गोल्ड (Kacha Gold)</option>
            </TextField>
          </Grid>

          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField
              size="small"
              fullWidth
              type="date"
              label="प्रारंभ दिनांक"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField
              size="small"
              fullWidth
              type="date"
              label="अंतिम दिनांक"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 3 }}>
            <Button
              fullWidth
              variant="outlined"
              size="small"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setFilterType('all');
                setPage(1);
              }}
              sx={{ height: 40, borderColor: mc.border }}
            >
              रीसेट फ़िल्टर
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Itemized Movement Register Table */}
      <Paper sx={{ borderRadius: 2, overflow: 'hidden', bgcolor: mc.background.paper, backgroundImage: 'none', border: `1px solid ${mc.border}` }}>
        <Box sx={{ p: 2, bgcolor: goldBg, borderBottom: `1px solid ${goldBorder}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: goldAccent }}>
            स्टॉक मूवमेंट लेजर (Itemized Stock Movements)
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            कुल एंट्रीज: {filteredMovements.length}
          </Typography>
        </Box>

        <TableContainer>
          <Table size="medium">
            <TableHead sx={{ bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: goldAccent }}>दिनांक</TableCell>
                <TableCell sx={{ fontWeight: 700, color: goldAccent }}>वाउचर सं.</TableCell>
                <TableCell sx={{ fontWeight: 700, color: goldAccent }}>प्रकार (Movement Type)</TableCell>
                <TableCell sx={{ fontWeight: 700, color: goldAccent }}>पार्टी नाम</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, color: goldAccent }}>गोल्ड श्रेणी</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: '#10b981' }}>आवक (In g)</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: '#ef4444' }}>जावक (Out g)</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: isDark ? '#60a5fa' : '#2563eb' }}>फाइन समतुल्य (Fine g)</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: goldAccent }}>रनिंग फाइन बैलेंस</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={36} sx={{ color: goldAccent }} />
                    <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>स्टॉक डेटा लोड हो रहा है...</Typography>
                  </TableCell>
                </TableRow>
              ) : paginatedMovements.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                    कोई स्टॉक मूवमेंट नहीं मिला
                  </TableCell>
                </TableRow>
              ) : (
                paginatedMovements.map((m, idx) => {
                  const isIn = m.inWeight > 0;
                  const isPalta = m.type.includes('Palta');
                  const chipColor = isIn ? 'success' : isPalta ? 'warning' : 'error';

                  return (
                    <TableRow
                      key={idx}
                      hover
                      sx={{
                        '&:hover': {
                          bgcolor: isDark ? 'rgba(245, 158, 11, 0.08)' : 'rgba(245, 158, 11, 0.04)'
                        }
                      }}
                    >
                      <TableCell>{new Date(m.date).toLocaleDateString('en-IN')}</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: goldAccent }}>
                        {m.voucherNo}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={m.type}
                          color={chipColor}
                          variant="outlined"
                          sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{m.partyName}</TableCell>
                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={m.goldType === 'fine' ? 'फाइन' : 'कच्चा'}
                          sx={{
                            bgcolor: m.goldType === 'fine' ? (isDark ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7') : (isDark ? 'rgba(249, 115, 22, 0.2)' : '#ffedd5'),
                            color: m.goldType === 'fine' ? goldAccent : '#ea580c',
                            fontWeight: 700
                          }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: isIn ? '#10b981' : 'text.secondary' }}>
                        {m.inWeight > 0 ? `${round2(m.inWeight)} g` : '-'}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: !isIn ? '#ef4444' : 'text.secondary' }}>
                        {m.outWeight > 0 ? `${round2(m.outWeight)} g` : '-'}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: isDark ? '#60a5fa' : '#2563eb' }}>
                        {round2(m.fineWeight)} g
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: 'text.primary' }}>
                        {round2(m.balanceFine)} g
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
    </Container>
  );
};

export default GoldStock;
