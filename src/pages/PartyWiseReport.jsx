import React, { useState, useEffect, useMemo } from 'react';
import {
  Container,
  Paper,
  Box,
  Typography,
  Grid,
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Button,
  IconButton,
  Chip,
  Tooltip,
  InputAdornment,
  CircularProgress,
  Tabs,
  Tab,
  Stack,
  Divider,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Search as SearchIcon,
  Print as PrintIcon,
  Refresh as RefreshIcon,
  AccountBalanceWallet as WalletIcon,
  Visibility as VisibilityIcon,
  ArrowUpward as LenaIcon,
  ArrowDownward as DenaIcon,
  CheckCircle as ClearIcon,
  WhatsApp as WhatsAppIcon,
  LocalShipping as DeliveryIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import reportService from '../services/reportService';
import { openWhatsAppPaymentReminder, sendPaymentReminder, sendPendingDeliveryWhatsApp } from '../utils/whatsappHelper';
import { useThemeMode } from '../context/ThemeContext';
import { gradients } from '../theme';

const PartyWiseReport = () => {
  const { mode } = useThemeMode();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTabletOrBelow = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState({ summary: {}, parties: [] });
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState(0); // 0: All, 1: Payment Pending, 2: Fine Pending, 3: Only Lena, 4: Only Dena, 5: Pending Delivery

  const fetchReport = async () => {
    setLoading(true);
    try {
      const data = await reportService.getPartyWiseReport();
      setReportData(data || { summary: {}, parties: [] });
    } catch (error) {
      console.error('Error fetching party-wise report:', error);
      toast.error('पार्टी रिपोर्ट लोड करने में समस्या आई');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  // Filtered parties list
  const filteredParties = useMemo(() => {
    const list = reportData.parties || [];
    return list.filter((p) => {
      // 1. Search Query (Party Name only - Contact No is completely excluded)
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        if (!p.partyName?.toLowerCase().includes(query)) {
          return false;
        }
      }

      // 2. Tab Filter
      if (filterTab === 1) {
        // Payment Pending (Lena or Dena > 0)
        return (p.payment?.lena || 0) > 0 || (p.payment?.dena || 0) > 0;
      }
      if (filterTab === 2) {
        // Fine Pending (Kachi, Chorsa, Bank or Gold Net Fine != 0)
        return (
          Math.abs(p.fine?.kachi?.netFine || 0) > 0.001 ||
          Math.abs(p.fine?.chorsa999?.netFine || 0) > 0.001 ||
          Math.abs(p.fine?.bank9999?.netFine || 0) > 0.001 ||
          Math.abs(p.fine?.goldFine?.netFine || 0) > 0.001
        );
      }
      if (filterTab === 3) {
        // Only Lena (Payment Lena > 0 or Kachi/Chorsa/Bank/Gold Leni > 0)
        const isPaymentLena = p.payment?.status === 'lena';
        const isKachiLeni = p.fine?.kachi?.status === 'leni';
        const isChorsaLeni = p.fine?.chorsa999?.status === 'leni';
        const isBankLeni = p.fine?.bank9999?.status === 'leni';
        const isGoldLeni = p.fine?.goldFine?.status === 'leni';
        return isPaymentLena || isKachiLeni || isChorsaLeni || isBankLeni || isGoldLeni;
      }
      if (filterTab === 4) {
        // Only Dena (Payment Dena > 0 or Kachi/Chorsa/Bank/Gold Deni/Jama > 0)
        const isPaymentDena = p.payment?.status === 'dena';
        const isKachiDeni = p.fine?.kachi?.status === 'deni';
        const isChorsaDeni = p.fine?.chorsa999?.status === 'deni';
        const isBankDeni = p.fine?.bank9999?.status === 'deni';
        const isGoldDeni = p.fine?.goldFine?.status === 'deni';
        return isPaymentDena || isKachiDeni || isChorsaDeni || isBankDeni || isGoldDeni;
      }
      if (filterTab === 5) {
        // Pending Delivery (Purchase or Sales > 0)
        return p.pendingDelivery?.hasPending;
      }

      return true;
    });
  }, [reportData.parties, searchQuery, filterTab]);

  // Dynamic totals for currently filtered list
  const filteredSummary = useMemo(() => {
    return filteredParties.reduce(
      (acc, p) => {
        acc.lena += p.payment?.lena || 0;
        acc.dena += p.payment?.dena || 0;
        acc.kachiJama += p.fine?.kachi?.jamaFine || 0;
        acc.kachiLeni += p.fine?.kachi?.leniFine || 0;
        acc.chorsaJama += p.fine?.chorsa999?.jamaFine || 0;
        acc.chorsaLeni += p.fine?.chorsa999?.leniFine || 0;

        const pDel = p.pendingDelivery || {};
        acc.purchasePendingQty += pDel.purchaseQty || 0;
        acc.purchasePendingVal += (pDel.purchaseQty || 0) * (pDel.purchaseAvgRate || 0);
        acc.salesPendingQty += pDel.salesQty || 0;
        acc.salesPendingVal += (pDel.salesQty || 0) * (pDel.salesAvgRate || 0);
        if (pDel.hasPending) {
          acc.pendingPartiesCount += 1;
        }

        return acc;
      },
      {
        lena: 0,
        dena: 0,
        kachiJama: 0,
        kachiLeni: 0,
        chorsaJama: 0,
        chorsaLeni: 0,
        purchasePendingQty: 0,
        purchasePendingVal: 0,
        salesPendingQty: 0,
        salesPendingVal: 0,
        pendingPartiesCount: 0,
      }
    );
  }, [filteredParties]);

  // Navigate to Party Ledger directly with pre-selected party
  const handleViewLedger = (partyId) => {
    navigate(`/party-ledger?partyId=${partyId}`);
  };

  // Send WhatsApp Payment Reminder with agreed short summary template
  const handleSendWhatsAppReminder = async (partyItem) => {
    const status = partyItem.payment?.status || 'clear';
    const netAmt = partyItem.payment?.netAmount || 0;
    const typeText = status === 'lena'
      ? 'पार्टी देगी'
      : (status === 'dena' ? 'पार्टी को देना' : 'हिसाब चुकता');

    await sendPaymentReminder({
      partyId: partyItem.partyId,
      phone: partyItem.contactNo,
      partyName: partyItem.partyName,
      amount: netAmt,
      transactionType: typeText,
    });
  };

  // Send Pending Delivery Statement via WhatsApp
  const handleSendPendingDeliveryWhatsApp = async (partyItem) => {
    if (!partyItem.pendingDelivery?.hasPending) {
      toast.info(`${partyItem.partyName} की कोई बाकी डिलीवरी नहीं है।`);
      return;
    }
    await sendPendingDeliveryWhatsApp({
      partyId: partyItem.partyId,
      phone: partyItem.contactNo,
      partyName: partyItem.partyName,
      pendingDelivery: partyItem.pendingDelivery,
    });
  };

  // Professional Clean Print (Without Pagination, Exact A4 Layout, No Contact No)
  const handlePrint = () => {
    const printDate = new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const rowsHtml = filteredParties
      .map((p, idx) => {
        const lena = p.payment?.lena || 0;
        const dena = p.payment?.dena || 0;
        const status = p.payment?.status || 'clear';
        const netAmt = p.payment?.netAmount || 0;

        const netPayText =
          status === 'lena'
            ? `₹${Math.round(netAmt).toLocaleString('en-IN')} (लेना)`
            : status === 'dena'
            ? `₹${Math.round(netAmt).toLocaleString('en-IN')} (देना)`
            : '₹0 (Clear)';

        const kachiNet = p.fine?.kachi?.netFine || 0;
        const kachiText =
          kachiNet > 0
            ? `${Math.abs(kachiNet).toFixed(3)}g देनी`
            : kachiNet < 0
            ? `${Math.abs(kachiNet).toFixed(3)}g लेनी`
            : '-';

        const chorsaNet = p.fine?.chorsa999?.netFine || 0;
        const chorsaText =
          chorsaNet > 0
            ? `${Math.abs(chorsaNet).toFixed(3)}g देनी`
            : chorsaNet < 0
            ? `${Math.abs(chorsaNet).toFixed(3)}g लेनी`
            : '-';

        const pDel = p.pendingDelivery;
        const delStatus = pDel?.status || pDel?.deliveryStatus;
        const delText = pDel && pDel.hasPending
          ? `${pDel.absNetQty.toFixed(2)}g ${delStatus === 'leni' ? 'लेनी' : (delStatus === 'deni' ? 'देनी' : 'बराबर')}${pDel.netAvgRate > 0 ? ` @ ₹${pDel.netAvgRate}` : ''}`
          : '-';

        return `
        <tr>
          <td style="text-align: center;">${idx + 1}</td>
          <td style="font-weight: bold;">${p.partyName || '-'}</td>
          <td style="text-align: right; color: ${lena > 0 ? '#047857' : '#999'}; font-weight: ${lena > 0 ? 'bold' : 'normal'};">
            ${lena > 0 ? `₹${lena.toLocaleString('en-IN')}` : '-'}
          </td>
          <td style="text-align: right; color: ${dena > 0 ? '#b91c1c' : '#999'}; font-weight: ${dena > 0 ? 'bold' : 'normal'};">
            ${dena > 0 ? `₹${dena.toLocaleString('en-IN')}` : '-'}
          </td>
          <td style="text-align: right; font-weight: bold;">${netPayText}</td>
          <td style="text-align: right;">${kachiText}</td>
          <td style="text-align: right;">${chorsaText}</td>
          <td style="text-align: center;">${delText}</td>
        </tr>
      `;
      })
      .join('');

    const grandNetPayment = filteredSummary.lena - filteredSummary.dena;
    const grandNetPayText =
      grandNetPayment > 0
        ? `₹${Math.round(grandNetPayment).toLocaleString('en-IN')} (कुल लेना)`
        : grandNetPayment < 0
        ? `₹${Math.round(Math.abs(grandNetPayment)).toLocaleString('en-IN')} (कुल देना)`
        : '₹0 (Clear)';

    const grandKachiNet = filteredSummary.kachiJama - filteredSummary.kachiLeni;
    const grandKachiText =
      grandKachiNet > 0
        ? `${Math.abs(grandKachiNet).toFixed(3)}g देनी`
        : grandKachiNet < 0
        ? `${Math.abs(grandKachiNet).toFixed(3)}g लेनी`
        : '0.000g';

    const grandChorsaNet = filteredSummary.chorsaJama - filteredSummary.chorsaLeni;
    const grandChorsaText =
      grandChorsaNet > 0
        ? `${Math.abs(grandChorsaNet).toFixed(3)}g देनी`
        : grandChorsaNet < 0
        ? `${Math.abs(grandChorsaNet).toFixed(3)}g लेनी`
        : '0.000g';

    const grandDelNet = filteredSummary.purchasePendingQty - filteredSummary.salesPendingQty;
    const grandDelText = (filteredSummary.purchasePendingQty > 0 || filteredSummary.salesPendingQty > 0)
      ? `${Math.abs(grandDelNet).toFixed(2)}g ${grandDelNet >= 0 ? 'लेनी' : 'देनी'}`
      : '-';

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Party Wise Master Report</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
            color: #111;
            margin: 0;
            padding: 0;
            font-size: 11px;
          }
          .header-box {
            text-align: center;
            border-bottom: 2px solid #222;
            padding-bottom: 8px;
            margin-bottom: 12px;
          }
          .title {
            font-size: 18px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin: 0;
          }
          .subtitle {
            font-size: 12px;
            font-weight: 600;
            color: #444;
            margin-top: 3px;
          }
          .meta {
            display: flex;
            justify-content: space-between;
            font-size: 10px;
            color: #666;
            margin-top: 6px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11px;
            page-break-inside: auto;
          }
          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }
          th {
            background-color: #f1f5f9;
            color: #1e293b;
            font-weight: 700;
            border: 1px solid #cbd5e1;
            padding: 6px 8px;
            text-transform: uppercase;
            font-size: 10px;
          }
          td {
            border: 1px solid #e2e8f0;
            padding: 5px 8px;
            vertical-align: middle;
          }
          tfoot tr td {
            background-color: #f8fafc;
            border-top: 2px solid #334155;
            font-weight: 800;
            padding: 7px 8px;
          }
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <div class="header-box">
          <div class="title">BR JEWELLERS</div>
          <div class="subtitle">पार्टी वार संपूर्ण हिसाब रिपोर्ट (Ledger Payment & Fine Balance)</div>
          <div class="meta">
            <span>कुल पार्टियां: <strong>${filteredParties.length}</strong></span>
            <span>तारीख: <strong>${printDate}</strong></span>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 35px; text-align: center;">क्र.</th>
              <th style="text-align: left;">पार्टी का नाम</th>
              <th style="text-align: right; width: 90px;">पेमेंट लेना (₹)</th>
              <th style="text-align: right; width: 90px;">पेमेंट देना (₹)</th>
              <th style="text-align: right; width: 100px;">नेट पेमेंट (₹)</th>
              <th style="text-align: right; width: 95px;">काची फाइन</th>
              <th style="text-align: right; width: 95px;">चोरसा 999 फाइन</th>
              <th style="text-align: center; width: 110px;">बाकी डिलीवरी</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="text-align: center;">कुल योग (GRAND TOTAL)</td>
              <td style="text-align: right; color: #047857;">₹${Math.round(filteredSummary.lena).toLocaleString('en-IN')}</td>
              <td style="text-align: right; color: #b91c1c;">₹${Math.round(filteredSummary.dena).toLocaleString('en-IN')}</td>
              <td style="text-align: right;">${grandNetPayText}</td>
              <td style="text-align: right;">${grandKachiText}</td>
              <td style="text-align: right;">${grandChorsaText}</td>
              <td style="text-align: center;">${grandDelText}</td>
            </tr>
          </tfoot>
        </table>

        <div style="margin-top: 20px; text-align: right; font-size: 10px; color: #888;">
          Printed automatically from BR Bullion System
        </div>
      </body>
      </html>
    `;

    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'fixed';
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
    }, 1500);
  };

  const grandNet = filteredSummary.lena - filteredSummary.dena;
  const isNetLena = grandNet > 0;
  const isNetDena = grandNet < 0;

  const kachiNetVal = filteredSummary.kachiJama - filteredSummary.kachiLeni;
  const chorsaNetVal = filteredSummary.chorsaJama - filteredSummary.chorsaLeni;

  const pendingPurQty = filteredSummary.purchasePendingQty || 0;
  const pendingPurAvg = pendingPurQty > 0 ? Math.round(filteredSummary.purchasePendingVal / pendingPurQty) : 0;
  const pendingSaleQty = filteredSummary.salesPendingQty || 0;
  const pendingSaleAvg = pendingSaleQty > 0 ? Math.round(filteredSummary.salesPendingVal / pendingSaleQty) : 0;
  const netPendingDeliveryQty = pendingPurQty - pendingSaleQty;
  const isNetDelLeni = netPendingDeliveryQty > 0;
  const isNetDelDeni = netPendingDeliveryQty < 0;
  const netDelAvg = isNetDelLeni ? pendingPurAvg : (isNetDelDeni ? pendingSaleAvg : 0);

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 1.5, md: 3 }, px: { xs: 1, sm: 2, md: 3 } }}>
      {/* Header Bar */}
      <Paper
        elevation={2}
        sx={{
          p: { xs: 1.5, sm: 2.5 },
          mb: { xs: 2, sm: 3 },
          borderRadius: 2,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: { xs: 1.5, sm: 2 },
          background: mode === 'dark' ? 'rgba(255, 255, 255, 0.03)' : '#fff',
        }}
      >
        <Box>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 800,
              color: '#6366f1',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              fontSize: { xs: '1.1rem', sm: '1.35rem', md: '1.5rem' },
              lineHeight: 1.3,
            }}
          >
            <WalletIcon sx={{ fontSize: { xs: 22, sm: 26 }, flexShrink: 0 }} />
            <span>पार्टी वार संपूर्ण रिपोर्ट (Party-Wise Master Report)</span>
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, fontSize: { xs: '0.78rem', sm: '0.875rem' } }}>
            लेजर अनुसार पार्टी से कितना पेमेंट लेना/देना है और काची/चोरसा फाइन का हिसाब – सब एक जगह
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.25} useFlexGap flexWrap="wrap" sx={{ width: { xs: '100%', sm: 'auto' }, flexShrink: 0 }}>
          <Button
            variant="outlined"
            size={isMobile ? 'small' : 'medium'}
            startIcon={<RefreshIcon />}
            onClick={fetchReport}
            disabled={loading}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, flex: { xs: 1, sm: 'none' } }}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            size={isMobile ? 'small' : 'medium'}
            startIcon={<PrintIcon />}
            onClick={handlePrint}
            disabled={loading || filteredParties.length === 0}
            sx={{
              background: gradients.primary,
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 700,
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)',
              flex: { xs: 1.4, sm: 'none' },
            }}
          >
            प्रिंट रिपोर्ट (Print All)
          </Button>
        </Stack>
      </Paper>

      {/* Summary KPI Cards */}
      <Grid container spacing={{ xs: 1.25, sm: 2 }} sx={{ mb: { xs: 2, sm: 3 } }}>
        {/* Card 1: Total Lena */}
        <Grid size={{ xs: 6, sm: 4, md: 4, lg: 2 }}>
          <Card
            elevation={2}
            sx={{
              p: { xs: 1.25, sm: 1.75, lg: 2 },
              height: '100%',
              borderRadius: 2,
              borderLeft: '5px solid #10b981',
              background: mode === 'dark' ? 'rgba(16, 185, 129, 0.08)' : 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
            }}
          >
            <Typography variant="caption" sx={{ color: '#047857', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.68rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
              कुल लेना पेमेंट (Lena Hai)
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#065f46', mt: 0.5, fontSize: { xs: '1.05rem', sm: '1.3rem', lg: '1.35rem' }, wordBreak: 'break-word' }}>
              ₹{Math.round(filteredSummary.lena).toLocaleString('en-IN')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5, display: 'block', fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>
              पार्टियों से आना बाकी
            </Typography>
          </Card>
        </Grid>

        {/* Card 2: Total Dena */}
        <Grid size={{ xs: 6, sm: 4, md: 4, lg: 2 }}>
          <Card
            elevation={2}
            sx={{
              p: { xs: 1.25, sm: 1.75, lg: 2 },
              height: '100%',
              borderRadius: 2,
              borderLeft: '5px solid #ef4444',
              background: mode === 'dark' ? 'rgba(239, 68, 68, 0.08)' : 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
            }}
          >
            <Typography variant="caption" sx={{ color: '#b91c1c', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.68rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
              कुल देना पेमेंट (Dena Hai)
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#991b1b', mt: 0.5, fontSize: { xs: '1.05rem', sm: '1.3rem', lg: '1.35rem' }, wordBreak: 'break-word' }}>
              ₹{Math.round(filteredSummary.dena).toLocaleString('en-IN')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5, display: 'block', fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>
              पार्टियों को देना बाकी
            </Typography>
          </Card>
        </Grid>

        {/* Card 3: Net Cash Balance */}
        <Grid size={{ xs: 6, sm: 4, md: 4, lg: 2 }}>
          <Card
            elevation={2}
            sx={{
              p: { xs: 1.25, sm: 1.75, lg: 2 },
              height: '100%',
              borderRadius: 2,
              borderLeft: isNetLena ? '5px solid #10b981' : isNetDena ? '5px solid #f97316' : '5px solid #64748b',
              background: mode === 'dark' ? 'rgba(99, 102, 241, 0.08)' : '#f8fafc',
            }}
          >
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.68rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
              नेट पेमेंट स्थिति (Net Position)
            </Typography>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 800,
                color: isNetLena ? '#047857' : isNetDena ? '#c2410c' : '#475569',
                mt: 0.5,
                fontSize: { xs: '1.05rem', sm: '1.3rem', lg: '1.35rem' },
                wordBreak: 'break-word',
              }}
            >
              ₹{Math.round(Math.abs(grandNet)).toLocaleString('en-IN')}
            </Typography>
            <Chip
              size="small"
              label={isNetLena ? 'कुल लेना है' : isNetDena ? 'कुल देना है' : 'Clear (NIL)'}
              sx={{
                mt: 0.5,
                fontWeight: 700,
                height: 20,
                fontSize: '0.7rem',
                bgcolor: isNetLena ? 'rgba(16, 185, 129, 0.15)' : isNetDena ? 'rgba(249, 115, 22, 0.15)' : '#e2e8f0',
                color: isNetLena ? '#047857' : isNetDena ? '#c2410c' : '#475569',
              }}
            />
          </Card>
        </Grid>

        {/* Card 4: Kachi Fine */}
        <Grid size={{ xs: 6, sm: 4, md: 4, lg: 2 }}>
          <Card
            elevation={2}
            sx={{
              p: { xs: 1.25, sm: 1.75, lg: 2 },
              height: '100%',
              borderRadius: 2,
              borderLeft: '5px solid #eab308',
              background: mode === 'dark' ? 'rgba(234, 179, 8, 0.08)' : 'linear-gradient(135deg, #fefce8 0%, #fef9c3 100%)',
            }}
          >
            <Typography variant="caption" sx={{ color: '#854d0e', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.68rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
              काची फाइन (Kachi Fine)
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#713f12', mt: 0.5, fontSize: { xs: '1.05rem', sm: '1.3rem', lg: '1.35rem' }, wordBreak: 'break-word' }}>
              {Math.abs(kachiNetVal).toFixed(3)} <span style={{ fontSize: '0.8rem' }}>g</span>
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5, fontSize: { xs: '0.65rem', sm: '0.72rem' }, lineHeight: 1.3 }}>
              लेनी: {filteredSummary.kachiLeni.toFixed(3)}g | देनी: {filteredSummary.kachiJama.toFixed(3)}g
            </Typography>
          </Card>
        </Grid>

        {/* Card 5: Chorsa 999 Fine */}
        <Grid size={{ xs: 6, sm: 4, md: 4, lg: 2 }}>
          <Card
            elevation={2}
            sx={{
              p: { xs: 1.25, sm: 1.75, lg: 2 },
              height: '100%',
              borderRadius: 2,
              borderLeft: '5px solid #8b5cf6',
              background: mode === 'dark' ? 'rgba(139, 92, 246, 0.08)' : 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
            }}
          >
            <Typography variant="caption" sx={{ color: '#6d28d9', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.68rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
              चोरसा 999 फाइन (Chorsa)
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#5b21b6', mt: 0.5, fontSize: { xs: '1.05rem', sm: '1.3rem', lg: '1.35rem' }, wordBreak: 'break-word' }}>
              {Math.abs(chorsaNetVal).toFixed(3)} <span style={{ fontSize: '0.8rem' }}>g</span>
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5, fontSize: { xs: '0.65rem', sm: '0.72rem' }, lineHeight: 1.3 }}>
              लेनी: {filteredSummary.chorsaLeni.toFixed(3)}g | देनी: {filteredSummary.chorsaJama.toFixed(3)}g
            </Typography>
          </Card>
        </Grid>

        {/* Card 6: Pending Delivery */}
        <Grid size={{ xs: 6, sm: 4, md: 4, lg: 2 }}>
          <Card
            elevation={2}
            sx={{
              p: { xs: 1.25, sm: 1.75, lg: 2 },
              height: '100%',
              borderRadius: 2,
              borderLeft: '5px solid #2563eb',
              background: mode === 'dark' ? 'rgba(37, 99, 235, 0.08)' : 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
            }}
          >
            <Typography variant="caption" sx={{ color: '#1d4ed8', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.68rem', sm: '0.75rem' }, display: 'block', lineHeight: 1.3 }}>
              बाकी डिलीवरी (Delivery)
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e40af', mt: 0.5, fontSize: { xs: '1.05rem', sm: '1.3rem', lg: '1.35rem' }, wordBreak: 'break-word' }}>
              {Math.abs(netPendingDeliveryQty).toFixed(2)} <span style={{ fontSize: '0.8rem' }}>g</span>
            </Typography>
            <Box sx={{ mt: 0.5 }}>
              <Chip
                size="small"
                label={isNetDelLeni ? `लेनी @ ₹${netDelAvg}` : isNetDelDeni ? `देनी @ ₹${netDelAvg}` : 'Clear'}
                sx={{
                  fontWeight: 700,
                  height: 20,
                  fontSize: '0.68rem',
                  maxWidth: '100%',
                  bgcolor: isNetDelLeni ? 'rgba(16, 185, 129, 0.15)' : isNetDelDeni ? 'rgba(239, 68, 68, 0.15)' : '#e2e8f0',
                  color: isNetDelLeni ? '#047857' : isNetDelDeni ? '#b91c1c' : '#475569',
                }}
              />
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', display: 'block', mt: 0.3 }}>
                L: {pendingPurQty.toFixed(1)}g | D: {pendingSaleQty.toFixed(1)}g
              </Typography>
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Filter and Search Bar */}
      <Paper elevation={1} sx={{ p: { xs: 1.25, sm: 2 }, mb: 2, borderRadius: 2 }}>
        <Grid container spacing={{ xs: 1.25, sm: 2 }} alignItems="center">
          {/* Search Party */}
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="पार्टी के नाम से खोजें (Search Party)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          {/* Quick Filter Tabs */}
          <Grid size={{ xs: 12, md: 8 }}>
            <Tabs
              value={filterTab}
              onChange={(e, val) => setFilterTab(val)}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              sx={{
                minHeight: 38,
                '& .MuiTab-root': {
                  minHeight: 38,
                  fontSize: { xs: '0.78rem', sm: '0.875rem' },
                  px: { xs: 1.25, sm: 2 },
                  py: 0.75,
                },
              }}
            >
              <Tab label={`सभी पार्टियां (${reportData.parties?.length || 0})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
              <Tab label="पेमेंट बाकी (Payment Pending)" sx={{ textTransform: 'none', fontWeight: 600 }} />
              <Tab label="फाइन बाकी (Fine Pending)" sx={{ textTransform: 'none', fontWeight: 600 }} />
              <Tab label="सिर्फ लेना (Only Lena)" sx={{ textTransform: 'none', fontWeight: 600, color: '#047857' }} />
              <Tab label="सिर्फ देना (Only Dena)" sx={{ textTransform: 'none', fontWeight: 600, color: '#b91c1c' }} />
              <Tab
                label={`बाकी डिलीवरी (${reportData.summary?.pendingDelivery?.totalPartiesWithPending ?? reportData.parties?.filter(p => p.pendingDelivery?.hasPending).length ?? 0})`}
                sx={{ textTransform: 'none', fontWeight: 600, color: '#2563eb' }}
              />
            </Tabs>
          </Grid>
        </Grid>
      </Paper>

      {/* Main Consolidated View: Cards on Mobile/Tablet, Table on Desktop */}
      {loading ? (
        <Paper elevation={3} sx={{ borderRadius: 2, p: 6, textAlign: 'center' }}>
          <CircularProgress />
          <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>
            पार्टी रिपोर्ट लोड हो रही है...
          </Typography>
        </Paper>
      ) : isTabletOrBelow ? (
        <Stack spacing={1.5}>
          {filteredParties.length === 0 ? (
            <Paper elevation={2} sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
              <Typography variant="body2" color="text.secondary">
                कोई रिकॉर्ड नहीं मिला
              </Typography>
            </Paper>
          ) : (
            <>
              {filteredParties.map((p, index) => {
                const lena = p.payment?.lena || 0;
                const dena = p.payment?.dena || 0;
                const status = p.payment?.status || 'clear';
                const netAmt = p.payment?.netAmount || 0;
                const kachi = p.fine?.kachi;
                const chorsa = p.fine?.chorsa999;
                const hasKachi = Math.abs(kachi?.netFine || 0) > 0.001;
                const hasChorsa = Math.abs(chorsa?.netFine || 0) > 0.001;
                const delStatus = p.pendingDelivery?.status || p.pendingDelivery?.deliveryStatus;

                return (
                  <Card
                    key={p.partyId}
                    elevation={2}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      borderLeft: status === 'lena' ? '4px solid #10b981' : status === 'dena' ? '4px solid #ef4444' : '4px solid #94a3b8',
                    }}
                  >
                    {/* Card Header: Party Name + Actions */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 1 }}>
                      <Box sx={{ minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.75 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: '0.95rem', wordBreak: 'break-word' }}>
                            #{index + 1} · {p.partyName}
                          </Typography>
                          {status === 'lena' && (
                            <Chip
                              label="लेना"
                              size="small"
                              sx={{ height: 18, fontSize: '0.65rem', bgcolor: 'rgba(16, 185, 129, 0.15)', color: '#047857', fontWeight: 700 }}
                            />
                          )}
                          {status === 'dena' && (
                            <Chip
                              label="देना"
                              size="small"
                              sx={{ height: 18, fontSize: '0.65rem', bgcolor: 'rgba(239, 68, 68, 0.15)', color: '#b91c1c', fontWeight: 700 }}
                            />
                          )}
                        </Box>
                      </Box>

                      <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                        <Tooltip title="पार्टी लेजर देखें">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleViewLedger(p.partyId)}
                            sx={{ bgcolor: 'rgba(99, 102, 241, 0.08)' }}
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {p.pendingDelivery?.hasPending && (
                          <Tooltip title="बाकी डिलीवरी WhatsApp पर भेजें">
                            <IconButton
                              size="small"
                              onClick={() => handleSendPendingDeliveryWhatsApp(p)}
                              sx={{ bgcolor: 'rgba(37, 99, 235, 0.1)', color: '#2563eb' }}
                            >
                              <DeliveryIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="WhatsApp Payment Reminder">
                          <IconButton
                            size="small"
                            onClick={() => handleSendWhatsAppReminder(p)}
                            sx={{ bgcolor: 'rgba(37, 211, 102, 0.1)', color: '#25D366' }}
                          >
                            <WhatsAppIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Box>

                    {/* Net Payment Status Chip + Lena/Dena */}
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1, py: 0.75, px: 1, borderRadius: 1.5, bgcolor: mode === 'dark' ? 'rgba(255,255,255,0.03)' : '#f8fafc', mb: 1 }}>
                      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.68rem' }}>पेमेंट लेना</Typography>
                          <Typography variant="body2" sx={{ fontWeight: lena > 0 ? 700 : 500, color: lena > 0 ? '#047857' : 'text.disabled' }}>
                            {lena > 0 ? `₹${lena.toLocaleString('en-IN')}` : '-'}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.68rem' }}>पेमेंट देना</Typography>
                          <Typography variant="body2" sx={{ fontWeight: dena > 0 ? 700 : 500, color: dena > 0 ? '#b91c1c' : 'text.disabled' }}>
                            {dena > 0 ? `₹${dena.toLocaleString('en-IN')}` : '-'}
                          </Typography>
                        </Box>
                      </Box>

                      {status === 'lena' ? (
                        <Chip
                          icon={<LenaIcon sx={{ fontSize: '14px !important' }} />}
                          label={`₹${Math.round(netAmt).toLocaleString('en-IN')} लेना`}
                          size="small"
                          sx={{ fontWeight: 700, bgcolor: 'rgba(16, 185, 129, 0.15)', color: '#047857' }}
                        />
                      ) : status === 'dena' ? (
                        <Chip
                          icon={<DenaIcon sx={{ fontSize: '14px !important' }} />}
                          label={`₹${Math.round(netAmt).toLocaleString('en-IN')} देना`}
                          size="small"
                          sx={{ fontWeight: 700, bgcolor: 'rgba(239, 68, 68, 0.15)', color: '#b91c1c' }}
                        />
                      ) : (
                        <Chip
                          icon={<ClearIcon sx={{ fontSize: '14px !important' }} />}
                          label="NIL"
                          size="small"
                          sx={{ fontWeight: 600, bgcolor: '#f1f5f9', color: '#64748b' }}
                        />
                      )}
                    </Box>

                    {/* Fine & Pending Delivery Details */}
                    {(hasKachi || hasChorsa || p.pendingDelivery?.hasPending) && (
                      <Grid container spacing={1}>
                        {hasKachi && (
                          <Grid size={{ xs: 6 }}>
                            <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.68rem', mb: 0.25 }}>काची फाइन</Typography>
                            <Chip
                              size="small"
                              label={`${Math.abs(kachi.netFine).toFixed(3)}g ${kachi.status === 'deni' ? 'देनी' : 'लेनी'}`}
                              sx={{
                                fontWeight: 700,
                                fontSize: '0.72rem',
                                bgcolor: kachi.status === 'deni' ? 'rgba(234, 179, 8, 0.2)' : 'rgba(239, 68, 68, 0.15)',
                                color: kachi.status === 'deni' ? '#854d0e' : '#b91c1c',
                              }}
                            />
                            <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontSize: '0.65rem', mt: 0.2 }}>
                              L: {kachi.leniFine.toFixed(3)}g | D: {kachi.jamaFine.toFixed(3)}g
                            </Typography>
                          </Grid>
                        )}
                        {hasChorsa && (
                          <Grid size={{ xs: 6 }}>
                            <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.68rem', mb: 0.25 }}>चोरसा 999 फाइन</Typography>
                            <Chip
                              size="small"
                              label={`${Math.abs(chorsa.netFine).toFixed(3)}g ${chorsa.status === 'deni' ? 'देनी' : 'लेनी'}`}
                              sx={{
                                fontWeight: 700,
                                fontSize: '0.72rem',
                                bgcolor: chorsa.status === 'deni' ? 'rgba(139, 92, 246, 0.2)' : 'rgba(239, 68, 68, 0.15)',
                                color: chorsa.status === 'deni' ? '#6d28d9' : '#b91c1c',
                              }}
                            />
                            <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontSize: '0.65rem', mt: 0.2 }}>
                              L: {chorsa.leniFine.toFixed(3)}g | D: {chorsa.jamaFine.toFixed(3)}g
                            </Typography>
                          </Grid>
                        )}
                        {p.pendingDelivery?.hasPending && (
                          <Grid size={{ xs: 12 }}>
                            <Divider sx={{ my: 0.5 }} />
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 0.75 }}>
                              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', fontWeight: 600 }}>बाकी डिलीवरी:</Typography>
                              <Chip
                                icon={<DeliveryIcon sx={{ fontSize: '13px !important' }} />}
                                size="small"
                                label={`${p.pendingDelivery.absNetQty.toFixed(2)}g ${delStatus === 'leni' ? 'लेनी' : (delStatus === 'deni' ? 'देनी' : 'बराबर')}${p.pendingDelivery.netAvgRate > 0 ? ` @ ₹${p.pendingDelivery.netAvgRate}` : ''}`}
                                sx={{
                                  fontWeight: 700,
                                  fontSize: '0.72rem',
                                  bgcolor: delStatus === 'leni' ? 'rgba(16, 185, 129, 0.15)' : delStatus === 'deni' ? 'rgba(239, 68, 68, 0.15)' : '#e2e8f0',
                                  color: delStatus === 'leni' ? '#047857' : delStatus === 'deni' ? '#b91c1c' : '#475569',
                                }}
                              />
                            </Box>
                            {(p.pendingDelivery.purchaseQty > 0 || p.pendingDelivery.salesQty > 0) && (
                              <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontSize: '0.68rem', mt: 0.3 }}>
                                {p.pendingDelivery.purchaseQty > 0 && `खरीद: ${p.pendingDelivery.purchaseQty.toFixed(1)}g @ ₹${p.pendingDelivery.purchaseAvgRate}`}
                                {p.pendingDelivery.purchaseQty > 0 && p.pendingDelivery.salesQty > 0 && ' | '}
                                {p.pendingDelivery.salesQty > 0 && `बिक्री: ${p.pendingDelivery.salesQty.toFixed(1)}g @ ₹${p.pendingDelivery.salesAvgRate}`}
                              </Typography>
                            )}
                          </Grid>
                        )}
                      </Grid>
                    )}
                  </Card>
                );
              })}

              {/* Mobile/Tablet Grand Total Card */}
              <Paper
                elevation={3}
                sx={{
                  p: 1.75,
                  borderRadius: 2,
                  border: '2px solid',
                  borderColor: 'primary.main',
                  bgcolor: mode === 'dark' ? 'rgba(99, 102, 241, 0.08)' : '#f8fafc',
                }}
              >
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1, color: 'primary.main' }}>
                  कुल योग (GRAND TOTAL · {filteredParties.length})
                </Typography>
                <Grid container spacing={1.25}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" display="block">कुल लेना</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: '#047857' }}>
                      ₹{Math.round(filteredSummary.lena).toLocaleString('en-IN')}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" display="block">कुल देना</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: '#b91c1c' }}>
                      ₹{Math.round(filteredSummary.dena).toLocaleString('en-IN')}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" display="block">काची फाइन</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: '#854d0e' }}>
                      {Math.abs(kachiNetVal).toFixed(3)}g {kachiNetVal >= 0 ? 'देनी' : 'लेनी'}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" display="block">चोरसा 999 फाइन</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: '#6d28d9' }}>
                      {Math.abs(chorsaNetVal).toFixed(3)}g {chorsaNetVal >= 0 ? 'देनी' : 'लेनी'}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <Divider sx={{ my: 0.5 }} />
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                      <Chip
                        size="small"
                        label={
                          grandNet > 0
                            ? `₹${Math.round(grandNet).toLocaleString('en-IN')} कुल लेना`
                            : grandNet < 0
                            ? `₹${Math.round(Math.abs(grandNet)).toLocaleString('en-IN')} कुल देना`
                            : 'Clear'
                        }
                        sx={{
                          fontWeight: 800,
                          bgcolor: grandNet > 0 ? '#dcfce7' : grandNet < 0 ? '#fee2e2' : '#e2e8f0',
                          color: grandNet > 0 ? '#047857' : grandNet < 0 ? '#b91c1c' : '#475569',
                        }}
                      />
                      {(filteredSummary.purchasePendingQty > 0 || filteredSummary.salesPendingQty > 0) && (
                        <Typography variant="caption" sx={{ fontWeight: 800, color: netPendingDeliveryQty >= 0 ? '#047857' : '#b91c1c' }}>
                          Delivery Net: {Math.abs(netPendingDeliveryQty).toFixed(2)}g {netPendingDeliveryQty >= 0 ? 'लेनी' : 'देनी'}
                        </Typography>
                      )}
                    </Box>
                  </Grid>
                </Grid>
              </Paper>
            </>
          )}
        </Stack>
      ) : (
        <TableContainer component={Paper} elevation={3} sx={{ borderRadius: 2, overflowX: 'auto' }}>
          <Table size="medium" sx={{ minWidth: 960 }}>
            <TableHead>
              <TableRow sx={{ background: gradients.primary }}>
                <TableCell sx={{ color: '#fff', fontWeight: 700, width: 45, textAlign: 'center' }}>#</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700 }}>पार्टी का नाम (Party Name)</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700, textAlign: 'right' }}>पेमेंट लेना (₹ - Lena)</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700, textAlign: 'right' }}>पेमेंट देना (₹ - Dena)</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700, textAlign: 'center' }}>नेट पेमेंट स्थिति (Status)</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700, textAlign: 'right' }}>काची फाइन (g)</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700, textAlign: 'right' }}>चोरसा 999 फाइन (g)</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700, textAlign: 'center' }}>बाकी डिलीवरी (Pending Sauda)</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700, textAlign: 'center', width: 130 }}>एक्शन</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredParties.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} sx={{ textAlign: 'center', py: 5, color: 'text.secondary' }}>
                    कोई रिकॉर्ड नहीं मिला
                  </TableCell>
                </TableRow>
              ) : (
                filteredParties.map((p, index) => {
                  const lena = p.payment?.lena || 0;
                  const dena = p.payment?.dena || 0;
                  const status = p.payment?.status || 'clear';
                  const netAmt = p.payment?.netAmount || 0;
                  const kachi = p.fine?.kachi;
                  const chorsa = p.fine?.chorsa999;

                  return (
                    <TableRow
                      key={p.partyId}
                      hover
                      sx={{
                        '&:nth-of-type(even)': {
                          bgcolor: mode === 'dark' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.015)',
                        },
                      }}
                    >
                      {/* Sr */}
                      <TableCell sx={{ textAlign: 'center', fontWeight: 600, color: 'text.secondary' }}>
                        {index + 1}
                      </TableCell>

                      {/* Party Name (NO CONTACT NUMBER) */}
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.95rem' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <span>{p.partyName}</span>
                          {status === 'lena' && (
                            <Chip
                              label="लेना"
                              size="small"
                              sx={{
                                height: 18,
                                fontSize: '0.65rem',
                                bgcolor: 'rgba(16, 185, 129, 0.15)',
                                color: '#047857',
                                fontWeight: 700,
                              }}
                            />
                          )}
                          {status === 'dena' && (
                            <Chip
                              label="देना"
                              size="small"
                              sx={{
                                height: 18,
                                fontSize: '0.65rem',
                                bgcolor: 'rgba(239, 68, 68, 0.15)',
                                color: '#b91c1c',
                                fontWeight: 700,
                              }}
                            />
                          )}
                        </Box>
                      </TableCell>

                      {/* Payment Lena */}
                      <TableCell
                        sx={{
                          textAlign: 'right',
                          fontWeight: lena > 0 ? 700 : 500,
                          color: lena > 0 ? '#047857' : 'text.disabled',
                          fontSize: '0.95rem',
                        }}
                      >
                        {lena > 0 ? `₹${lena.toLocaleString('en-IN')}` : '-'}
                      </TableCell>

                      {/* Payment Dena */}
                      <TableCell
                        sx={{
                          textAlign: 'right',
                          fontWeight: dena > 0 ? 700 : 500,
                          color: dena > 0 ? '#b91c1c' : 'text.disabled',
                          fontSize: '0.95rem',
                        }}
                      >
                        {dena > 0 ? `₹${dena.toLocaleString('en-IN')}` : '-'}
                      </TableCell>

                      {/* Net Payment Status */}
                      <TableCell sx={{ textAlign: 'center' }}>
                        {status === 'lena' ? (
                          <Chip
                            icon={<LenaIcon sx={{ fontSize: '14px !important' }} />}
                            label={`₹${Math.round(netAmt).toLocaleString('en-IN')} लेना`}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              bgcolor: 'rgba(16, 185, 129, 0.15)',
                              color: '#047857',
                            }}
                          />
                        ) : status === 'dena' ? (
                          <Chip
                            icon={<DenaIcon sx={{ fontSize: '14px !important' }} />}
                            label={`₹${Math.round(netAmt).toLocaleString('en-IN')} देना`}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              bgcolor: 'rgba(239, 68, 68, 0.15)',
                              color: '#b91c1c',
                            }}
                          />
                        ) : (
                          <Chip
                            icon={<ClearIcon sx={{ fontSize: '14px !important' }} />}
                            label="NIL"
                            size="small"
                            sx={{
                              fontWeight: 600,
                              bgcolor: '#f1f5f9',
                              color: '#64748b',
                            }}
                          />
                        )}
                      </TableCell>

                      {/* Kachi Fine */}
                      <TableCell sx={{ textAlign: 'right' }}>
                        {Math.abs(kachi?.netFine || 0) > 0.001 ? (
                          <Box>
                            <Chip
                              size="small"
                              label={`${Math.abs(kachi.netFine).toFixed(3)}g ${kachi.status === 'deni' ? 'देनी' : 'लेनी'}`}
                              sx={{
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                bgcolor: kachi.status === 'deni' ? 'rgba(234, 179, 8, 0.2)' : 'rgba(239, 68, 68, 0.15)',
                                color: kachi.status === 'deni' ? '#854d0e' : '#b91c1c',
                              }}
                            />
                            <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontSize: '0.7rem', mt: 0.2 }}>
                              L: {kachi.leniFine.toFixed(3)}g | D: {kachi.jamaFine.toFixed(3)}g
                            </Typography>
                          </Box>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>-</span>
                        )}
                      </TableCell>

                      {/* Chorsa 999 Fine */}
                      <TableCell sx={{ textAlign: 'right' }}>
                        {Math.abs(chorsa?.netFine || 0) > 0.001 ? (
                          <Box>
                            <Chip
                              size="small"
                              label={`${Math.abs(chorsa.netFine).toFixed(3)}g ${chorsa.status === 'deni' ? 'देनी' : 'लेनी'}`}
                              sx={{
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                bgcolor: chorsa.status === 'deni' ? 'rgba(139, 92, 246, 0.2)' : 'rgba(239, 68, 68, 0.15)',
                                color: chorsa.status === 'deni' ? '#6d28d9' : '#b91c1c',
                              }}
                            />
                            <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontSize: '0.7rem', mt: 0.2 }}>
                              L: {chorsa.leniFine.toFixed(3)}g | D: {chorsa.jamaFine.toFixed(3)}g
                            </Typography>
                          </Box>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>-</span>
                        )}
                      </TableCell>

                      {/* Pending Delivery */}
                      <TableCell sx={{ textAlign: 'center' }}>
                        {p.pendingDelivery?.hasPending ? (() => {
                          const delStatus = p.pendingDelivery.status || p.pendingDelivery.deliveryStatus;
                          return (
                            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.3 }}>
                              <Chip
                                icon={<DeliveryIcon sx={{ fontSize: '13px !important' }} />}
                                size="small"
                                label={`${p.pendingDelivery.absNetQty.toFixed(2)}g ${delStatus === 'leni' ? 'लेनी' : (delStatus === 'deni' ? 'देनी' : 'बराबर')}${p.pendingDelivery.netAvgRate > 0 ? ` @ ₹${p.pendingDelivery.netAvgRate}` : ''}`}
                                sx={{
                                  fontWeight: 700,
                                  fontSize: '0.73rem',
                                  bgcolor: delStatus === 'leni' ? 'rgba(16, 185, 129, 0.15)' : delStatus === 'deni' ? 'rgba(239, 68, 68, 0.15)' : '#e2e8f0',
                                  color: delStatus === 'leni' ? '#047857' : delStatus === 'deni' ? '#b91c1c' : '#475569',
                                }}
                              />
                              {(p.pendingDelivery.purchaseQty > 0 || p.pendingDelivery.salesQty > 0) && (
                                <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontSize: '0.68rem', lineHeight: 1.1 }}>
                                  {p.pendingDelivery.purchaseQty > 0 && `खरीद: ${p.pendingDelivery.purchaseQty.toFixed(1)}g @ ₹${p.pendingDelivery.purchaseAvgRate}`}
                                  {p.pendingDelivery.purchaseQty > 0 && p.pendingDelivery.salesQty > 0 && ' | '}
                                  {p.pendingDelivery.salesQty > 0 && `बिक्री: ${p.pendingDelivery.salesQty.toFixed(1)}g @ ₹${p.pendingDelivery.salesAvgRate}`}
                                </Typography>
                              )}
                            </Box>
                          );
                        })() : (
                          <span style={{ color: '#94a3b8' }}>-</span>
                        )}
                      </TableCell>

                      {/* Actions */}
                      <TableCell sx={{ textAlign: 'center' }}>
                        <Stack direction="row" spacing={0.8} justifyContent="center" alignItems="center">
                          <Tooltip title="पार्टी लेजर देखें (Open Party Ledger)">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleViewLedger(p.partyId)}
                              sx={{
                                bgcolor: 'rgba(99, 102, 241, 0.08)',
                                '&:hover': { bgcolor: 'rgba(99, 102, 241, 0.2)' },
                              }}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          {p.pendingDelivery?.hasPending && (
                            <Tooltip title={`बाकी डिलीवरी WhatsApp पर भेजें (${p.pendingDelivery.absNetQty.toFixed(2)}g ${(p.pendingDelivery.status || p.pendingDelivery.deliveryStatus) === 'leni' ? 'लेनी' : 'देनी'})`}>
                              <IconButton
                                size="small"
                                onClick={() => handleSendPendingDeliveryWhatsApp(p)}
                                sx={{
                                  bgcolor: 'rgba(37, 99, 235, 0.1)',
                                  color: '#2563eb',
                                  '&:hover': { bgcolor: '#2563eb', color: '#fff' },
                                }}
                              >
                                <DeliveryIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}

                          <Tooltip title={`WhatsApp Payment Reminder भेजें (${status === 'lena' ? 'पार्टी देगी' : status === 'dena' ? 'पार्टी को देना' : 'हिसाब चुकता'})`}>
                            <IconButton
                              size="small"
                              onClick={() => handleSendWhatsAppReminder(p)}
                              sx={{
                                bgcolor: 'rgba(37, 211, 102, 0.1)',
                                color: '#25D366',
                                '&:hover': { bgcolor: '#25D366', color: '#fff' },
                              }}
                            >
                              <WhatsAppIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>

            {/* Table Footer with Grand Totals */}
            {filteredParties.length > 0 && (
              <TableHead>
                <TableRow sx={{ bgcolor: mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#f8fafc' }}>
                  <TableCell colSpan={2} sx={{ fontWeight: 800, fontSize: '0.95rem', textAlign: 'center' }}>
                    कुल योग (GRAND TOTAL)
                  </TableCell>
                  <TableCell sx={{ textAlign: 'right', fontWeight: 800, color: '#047857', fontSize: '0.95rem' }}>
                    ₹{Math.round(filteredSummary.lena).toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'right', fontWeight: 800, color: '#b91c1c', fontSize: '0.95rem' }}>
                    ₹{Math.round(filteredSummary.dena).toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center' }}>
                    <Chip
                      label={
                        grandNet > 0
                          ? `₹${Math.round(grandNet).toLocaleString('en-IN')} कुल लेना`
                          : grandNet < 0
                          ? `₹${Math.round(Math.abs(grandNet)).toLocaleString('en-IN')} कुल देना`
                          : 'Clear'
                      }
                      sx={{
                        fontWeight: 800,
                        bgcolor: grandNet > 0 ? '#dcfce7' : grandNet < 0 ? '#fee2e2' : '#e2e8f0',
                        color: grandNet > 0 ? '#047857' : grandNet < 0 ? '#b91c1c' : '#475569',
                      }}
                    />
                  </TableCell>
                  <TableCell sx={{ textAlign: 'right', fontWeight: 800, color: '#854d0e', fontSize: '0.95rem' }}>
                    {Math.abs(kachiNetVal).toFixed(3)}g {kachiNetVal >= 0 ? 'देनी' : 'लेनी'}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'right', fontWeight: 800, color: '#6d28d9', fontSize: '0.95rem' }}>
                    {Math.abs(chorsaNetVal).toFixed(3)}g {chorsaNetVal >= 0 ? 'देनी' : 'लेनी'}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center' }}>
                    {(filteredSummary.purchasePendingQty > 0 || filteredSummary.salesPendingQty > 0) ? (
                      <Box>
                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            color: netPendingDeliveryQty >= 0 ? '#047857' : '#b91c1c',
                          }}
                        >
                          Net: {Math.abs(netPendingDeliveryQty).toFixed(2)}g {netPendingDeliveryQty >= 0 ? 'लेनी' : 'देनी'}
                        </Typography>
                        <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontSize: '0.68rem' }}>
                          L: {filteredSummary.purchasePendingQty.toFixed(1)}g | D: {filteredSummary.salesPendingQty.toFixed(1)}g
                        </Typography>
                      </Box>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>-</span>
                    )}
                  </TableCell>
                  <TableCell></TableCell>
                </TableRow>
              </TableHead>
            )}
          </Table>
        </TableContainer>
      )}
    </Container>
  );
};

export default PartyWiseReport;
