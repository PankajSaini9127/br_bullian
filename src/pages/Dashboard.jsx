import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  TextField,
  IconButton,
  Tooltip,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import {
  ShoppingCart as PurchaseIcon,
  Sell as SalesIcon,
  AccountBalanceWallet as CaseInHandIcon,
  AccountBalance as BankIcon,
  SyncAlt as ChorsaIcon,
  SwapHoriz as SwapHorizIcon,
  Print as PrintIcon,
  Bluetooth as BluetoothIcon,
  WorkspacePremium as GoldIcon,
  TrendingUp as TrendingUpIcon,
  Inventory as InventoryIcon,
} from '@mui/icons-material';
import salesInvoiceService from '../services/salesInvoiceService';
import paggaService from '../services/paggaService';
import { printKachiStock } from '../utils/thermalPrinter';
import { printKachiStockEscPos } from '../utils/bluetoothPrinter';
import { gradients } from '../theme';
import { useThemeMode } from '../context/ThemeContext';

const Dashboard = () => {
  const { mode } = useThemeMode();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [viewTab, setViewTab] = useState('all'); // 'all', 'silver', 'gold'
  const [loading, setLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState({
    kachi: { purchaseWeight: 0, purchaseFine: 0, sellWeight: 0, sellFine: 0 },
    exchange: { kachiWeight: 0, kachiFine: 0, badlaWeight: 0, givenSilver: 0 },
    chorsa: { buyWeight: 0, sellWeight: 0, stockToday: 0, stockYesterday: 0 },
    bank: { buyWeight: 0, sellWeight: 0, stockToday: 0, stockYesterday: 0 },
    cashInHand: { today: 0, yesterday: 0 },
    kachiStock: { todayPuggas: 0, todayFine: 0, yesterdayPuggas: 0, yesterdayFine: 0 },
    gold: {
      todayDelivery: { buyFine: 0, buyGross: 0, sellFine: 0, sellGross: 0 },
      todaySauda: { buyWeight: 0, sellWeight: 0 },
      stockToday: { fineStock: 0, kachaGrossStock: 0, kachaFineStock: 0, totalHoldingFine: 0 },
      stockYesterday: { fineStock: 0, kachaGrossStock: 0, kachaFineStock: 0, totalHoldingFine: 0 }
    }
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const res = await salesInvoiceService.getDashboard({ date: selectedDate });
        const data = res?.data?.data || res?.data || {};
        
        setDashboardData({
          kachi: data.kachi || { purchaseWeight: 0, purchaseFine: 0, sellWeight: 0, sellFine: 0 },
          exchange: data.exchange || { kachiWeight: 0, kachiFine: 0, badlaWeight: 0, givenSilver: 0 },
          chorsa: data.chorsa || { buyWeight: 0, sellWeight: 0, stockToday: 0, stockYesterday: 0 },
          bank: data.bank || { buyWeight: 0, sellWeight: 0, stockToday: 0, stockYesterday: 0 },
          cashInHand: data.cashInHand || { today: 0, yesterday: 0 },
          kachiStock: data.kachiStock || { todayPuggas: 0, todayFine: 0, yesterdayPuggas: 0, yesterdayFine: 0 },
          gold: data.gold || {
            todayDelivery: { buyFine: 0, buyGross: 0, sellFine: 0, sellGross: 0 },
            todaySauda: { buyWeight: 0, sellWeight: 0 },
            stockToday: { fineStock: 0, kachaGrossStock: 0, kachaFineStock: 0, totalHoldingFine: 0 },
            stockYesterday: { fineStock: 0, kachaGrossStock: 0, kachaFineStock: 0, totalHoldingFine: 0 }
          }
        });
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [selectedDate]);

  const [printingKachi, setPrintingKachi] = useState(false);

  const handlePrintKachiStock = async (e) => {
    e?.stopPropagation();
    try {
      setPrintingKachi(true);
      const stockData = await paggaService.getKachiStock({ date: selectedDate });
      if (!stockData || !stockData.puggas || stockData.puggas.length === 0) {
        toast.warn('No kachi stock records found to print');
        return;
      }
      printKachiStock(stockData);
      toast.success('Kachi stock report sent to print');
    } catch (err) {
      console.error('Error printing kachi stock:', err);
      toast.error('Failed to print kachi stock');
    } finally {
      setPrintingKachi(false);
    }
  };

  const handleBluetoothPrintKachiStock = async (e) => {
    e?.stopPropagation();
    const toastId = toast.loading('Connecting Xprinter Bluetooth...');
    try {
      setPrintingKachi(true);
      const stockData = await paggaService.getKachiStock({ date: selectedDate });
      if (!stockData || !stockData.puggas || stockData.puggas.length === 0) {
        toast.dismiss(toastId);
        toast.warn('No kachi stock records found to print');
        return;
      }
      await printKachiStockEscPos(stockData);
      toast.dismiss(toastId);
      toast.success('Kachi stock printed via Xprinter Bluetooth!');
    } catch (err) {
      toast.dismiss(toastId);
      if (err?.name !== 'NotFoundError') {
        toast.error('Bluetooth print failed: ' + (err.message || 'Printer not connected'));
      }
    } finally {
      setPrintingKachi(false);
    }
  };

  const MetricCard = ({ title, value, icon, color, subtitle, action }) => (
    <Card
      sx={{
        borderRadius: 3,
        borderLeft: `6px solid ${color}`,
        boxShadow: mode === 'dark' ? '0 4px 20px rgba(0,0,0,0.4)' : '0 4px 12px rgba(0,0,0,0.05)',
        background: mode === 'dark' ? 'rgba(255,255,255,0.02)' : '#fff',
        borderTop: mode === 'dark' ? '1px solid rgba(255,255,255,0.05)' : 'none',
        borderRight: mode === 'dark' ? '1px solid rgba(255,255,255,0.05)' : 'none',
        borderBottom: mode === 'dark' ? '1px solid rgba(255,255,255,0.05)' : 'none',
        overflow: 'hidden',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: mode === 'dark' ? '0 6px 24px rgba(0,0,0,0.5)' : '0 6px 16px rgba(0,0,0,0.08)',
          transition: 'all 0.3s ease',
        },
      }}
    >
      <CardContent sx={{ p: { xs: 1, sm: 2, md: 2.5 }, '&:last-child': { pb: { xs: 1, sm: 2, md: 2.5 } } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
          <Typography
            variant="subtitle2"
            sx={{
              color: 'text.secondary',
              fontWeight: 600,
              fontSize: { xs: '0.68rem', sm: '0.85rem', md: '0.9rem' },
              lineHeight: 1.25,
              pr: 0.5
            }}
          >
            {title}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {action}
            <Box sx={{ display: 'flex', alignItems: 'center', opacity: 0.8 }}>
              {React.cloneElement(icon, { sx: { color: color, fontSize: { xs: 16, sm: 24 } } })}
            </Box>
          </Box>
        </Box>
        <Typography
          variant="subtitle1"
          sx={{
            fontWeight: 700,
            color: 'text.primary',
            mb: 0.5,
            fontSize: { xs: '0.85rem', sm: '1.15rem', md: '1.4rem' },
            lineHeight: 1.3,
            wordBreak: 'break-word',
          }}
        >
          {value}
        </Typography>
        {subtitle && (
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              fontWeight: 500,
              fontSize: { xs: '0.62rem', sm: '0.75rem', md: '0.80rem' },
              wordBreak: 'break-word',
              mt: 0.5,
            }}
          >
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );

  return (
    <Container maxWidth="xl" sx={{ px: { xs: 1, sm: 2, md: 3 }, py: { xs: 1, md: 1 } }}>
      {/* Top Header */}
      <Box sx={{ mb: { xs: 2, md: 3 } }}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 1.5, mb: 1 }}>
          <Box>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 700,
                fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' },
                background: gradients.primary,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Dashboard
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: { xs: '0.85rem', sm: '0.875rem' } }}>
              Overview of your business metrics
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.75, sm: 1.5 }, flexWrap: 'nowrap' }}>
            <ToggleButtonGroup
              value={viewTab}
              exclusive
              onChange={(e, val) => val && setViewTab(val)}
              size="small"
              sx={{
                bgcolor: mode === 'dark' ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                borderRadius: 2,
                p: 0.3,
                '& .MuiToggleButton-root': {
                  px: { xs: 1, sm: 2 },
                  py: 0.5,
                  fontWeight: 600,
                  fontSize: { xs: '0.72rem', sm: '0.82rem' },
                  textTransform: 'none',
                  border: 'none',
                  color: 'text.secondary',
                  borderRadius: 1.5,
                  '&.Mui-selected': {
                    bgcolor: mode === 'dark' ? 'rgba(99, 102, 241, 0.25)' : '#fff',
                    color: mode === 'dark' ? '#818cf8' : '#4f46e5',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                  }
                }
              }}
            >
              <ToggleButton value="all">All</ToggleButton>
              <ToggleButton value="silver">Silver</ToggleButton>
              <ToggleButton value="gold">Gold</ToggleButton>
            </ToggleButtonGroup>

            <TextField
              type="date"
              label="Select Date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              size="small"
              sx={{
                minWidth: { xs: 0, sm: 160 },
                flex: { xs: 1, sm: 'none' },
                '& .MuiInputBase-input': { fontSize: { xs: '0.8rem !important', sm: '1rem' }, px: { xs: 1, sm: 1.75 } },
                '& .MuiInputLabel-root': { fontSize: { xs: '0.8rem', sm: '1rem' } },
              }}
            />
          </Box>
        </Box>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
          <Typography variant="body1" sx={{ color: 'text.secondary' }}>Loading dashboard analytics...</Typography>
        </Box>
      ) : (
        <Grid container spacing={{ xs: 1, sm: 2.5 }}>
          {/* ===================== SILVER SECTION ===================== */}
          {(viewTab === 'all' || viewTab === 'silver') && (
            <>
              {/* Row 1: Today's Transactions */}
              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Kachi Transactions (Today)"
                  value={`Buy: ${(dashboardData.kachi?.purchaseFine || 0).toFixed(1)}g / Sell: ${(dashboardData.kachi?.sellFine || 0).toFixed(1)}g`}
                  icon={<PurchaseIcon />}
                  color="#4f46e5"
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Metal Exchange (Today)"
                  value={`Kachi Recv: ${(dashboardData.exchange?.kachiFine || 0).toFixed(1)}g`}
                  subtitle={`Badla Wt: ${(dashboardData.exchange?.badlaWeight || 0).toFixed(1)}g | Silver Given: ${(dashboardData.exchange?.givenSilver || 0).toFixed(1)}g`}
                  icon={<SwapHorizIcon />}
                  color="#10b981"
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Chorsa 999 (Today)"
                  value={`Buy: ${(dashboardData.chorsa?.buyWeight || 0).toFixed(1)}g / Sell: ${(dashboardData.chorsa?.sellWeight || 0).toFixed(1)}g`}
                  icon={<ChorsaIcon />}
                  color="#f59e0b"
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Bank 9999 (Today)"
                  value={`Buy: ${(dashboardData.bank?.buyWeight || 0).toFixed(1)}g / Sell: ${(dashboardData.bank?.sellWeight || 0).toFixed(1)}g`}
                  icon={<BankIcon />}
                  color="#ec4899"
                />
              </Grid>

              {/* Row 2: Stocks & Cash in Hand */}
              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Kachi Stock"
                  value={`${(dashboardData.kachiStock?.todayFine || 0).toFixed(1)}g`}
                  subtitle={`Paggas: ${dashboardData.kachiStock?.todayPuggas || 0} (Yesterday: ${(dashboardData.kachiStock?.yesterdayFine || 0).toFixed(1)}g)`}
                  icon={<PurchaseIcon />}
                  color="#6366f1"
                  action={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Tooltip title="Print Kachi Stock & Paggas">
                        <span>
                          <IconButton
                            size="small"
                            onClick={handlePrintKachiStock}
                            disabled={printingKachi}
                            sx={{
                              color: '#6366f1',
                              bgcolor: mode === 'dark' ? 'rgba(99,102,241,0.2)' : 'rgba(99,102,241,0.1)',
                              '&:hover': {
                                bgcolor: mode === 'dark' ? 'rgba(99,102,241,0.35)' : 'rgba(99,102,241,0.2)',
                              },
                              p: 0.6,
                            }}
                          >
                            <PrintIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </span>
                      </Tooltip>
                      <Tooltip title="Bluetooth Print Kachi Stock (Xprinter)">
                        <span>
                          <IconButton
                            size="small"
                            onClick={handleBluetoothPrintKachiStock}
                            disabled={printingKachi}
                            sx={{
                              color: '#0284c7',
                              bgcolor: mode === 'dark' ? 'rgba(2,132,199,0.2)' : 'rgba(2,132,199,0.1)',
                              '&:hover': {
                                bgcolor: mode === 'dark' ? 'rgba(2,132,199,0.35)' : 'rgba(2,132,199,0.2)',
                              },
                              p: 0.6,
                            }}
                          >
                            <BluetoothIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </Box>
                  }
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Cash in Hand"
                  value={`₹${Math.trunc(dashboardData.cashInHand?.today || 0).toLocaleString('en-IN')}`}
                  subtitle={`Yesterday: ₹${Math.trunc(dashboardData.cashInHand?.yesterday || 0).toLocaleString('en-IN')}`}
                  icon={<CaseInHandIcon />}
                  color={(dashboardData.cashInHand?.today || 0) >= 0 ? '#0891b2' : '#ef4444'}
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Chorsa 999 Stock"
                  value={`${(dashboardData.chorsa?.stockToday || 0).toLocaleString('en-IN')}g`}
                  subtitle={`Yesterday: ${(dashboardData.chorsa?.stockYesterday || 0).toLocaleString('en-IN')}g`}
                  icon={<ChorsaIcon />}
                  color="#f59e0b"
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Bank 9999 Stock"
                  value={`${(dashboardData.bank?.stockToday || 0).toLocaleString('en-IN')}g`}
                  subtitle={`Yesterday: ${(dashboardData.bank?.stockYesterday || 0).toLocaleString('en-IN')}g`}
                  icon={<BankIcon />}
                  color="#ec4899"
                />
              </Grid>
            </>
          )}

          {/* ===================== GOLD SECTION ===================== */}
          {(viewTab === 'all' || viewTab === 'gold') && (
            <>
              {/* Gold Row: Today's Transactions & Stocks */}
              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Gold Delivery (Today)"
                  value={`Buy: ${(dashboardData.gold?.todayDelivery?.buyFine || 0).toFixed(2)}g / Sell: ${(dashboardData.gold?.todayDelivery?.sellFine || 0).toFixed(2)}g`}
                  subtitle={`Gross: Buy ${(dashboardData.gold?.todayDelivery?.buyGross || 0).toFixed(2)}g | Sell ${(dashboardData.gold?.todayDelivery?.sellGross || 0).toFixed(2)}g`}
                  icon={<PurchaseIcon />}
                  color="#d97706"
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Gold Sauda (Today)"
                  value={`Buy: ${(dashboardData.gold?.todaySauda?.buyWeight || 0).toFixed(2)}g / Sell: ${(dashboardData.gold?.todaySauda?.sellWeight || 0).toFixed(2)}g`}
                  subtitle="Deals Booked Today"
                  icon={<TrendingUpIcon />}
                  color="#b45309"
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Fine Gold Stock"
                  value={`${(dashboardData.gold?.stockToday?.fineStock || 0).toFixed(2)}g`}
                  subtitle={`Yesterday: ${(dashboardData.gold?.stockYesterday?.fineStock || 0).toFixed(2)}g`}
                  icon={<GoldIcon />}
                  color="#eab308"
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                <MetricCard
                  title="Total Gold Stock"
                  value={`${(dashboardData.gold?.stockToday?.totalHoldingFine || 0).toFixed(2)}g`}
                  subtitle={`Fine: ${(dashboardData.gold?.stockToday?.fineStock || 0).toFixed(2)}g | Kacha: ${(dashboardData.gold?.stockToday?.kachaGrossStock || 0).toFixed(2)}g Gross`}
                  icon={<InventoryIcon />}
                  color="#f59e0b"
                />
              </Grid>

              {/* Extra cards when in Gold-only view */}
              {viewTab === 'gold' && (
                <>
                  <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                    <MetricCard
                      title="Kacha Gold Stock"
                      value={`${(dashboardData.gold?.stockToday?.kachaGrossStock || 0).toFixed(2)}g Gross`}
                      subtitle={`Fine Eq: ${(dashboardData.gold?.stockToday?.kachaFineStock || 0).toFixed(2)}g (Yesterday: ${(dashboardData.gold?.stockYesterday?.kachaGrossStock || 0).toFixed(2)}g)`}
                      icon={<InventoryIcon />}
                      color="#ea580c"
                    />
                  </Grid>

                  <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                    <MetricCard
                      title="Cash in Hand"
                      value={`₹${Math.trunc(dashboardData.cashInHand?.today || 0).toLocaleString('en-IN')}`}
                      subtitle={`Yesterday: ₹${Math.trunc(dashboardData.cashInHand?.yesterday || 0).toLocaleString('en-IN')}`}
                      icon={<CaseInHandIcon />}
                      color={(dashboardData.cashInHand?.today || 0) >= 0 ? '#0891b2' : '#ef4444'}
                    />
                  </Grid>
                </>
              )}
            </>
          )}
        </Grid>
      )}
    </Container>
  );
};

export default Dashboard;
