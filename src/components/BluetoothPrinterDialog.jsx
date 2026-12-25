import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  Typography,
  Chip,
  ToggleButtonGroup,
  ToggleButton,
  Alert,
  Box,
  IconButton,
  Divider,
} from '@mui/material';
import {
  Bluetooth as BluetoothIcon,
  BluetoothConnected as BluetoothConnectedIcon,
  BluetoothDisabled as BluetoothDisabledIcon,
  Print as PrintIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import {
  subscribeBluetoothStatus,
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  savePrinterSettings,
  printTestReceiptBluetooth,
} from '../utils/bluetoothPrinter';
import { gradients } from '../theme';

const BluetoothPrinterDialog = ({ open, onClose }) => {
  const [status, setStatus] = useState({
    supported: false,
    isAndroid: false,
    connected: false,
    deviceName: '',
    paperWidth: '80',
    mode: 'ble',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return subscribeBluetoothStatus(setStatus);
  }, []);

  const handleConnect = async () => {
    setBusy(true);
    try {
      const { device } = await connectBluetoothPrinter({ forcePicker: true });
      toast.success(`Xprinter connected: ${device?.name || 'Bluetooth Printer'}`);
    } catch (error) {
      if (error?.name !== 'NotFoundError') {
        toast.error(error?.message || 'Bluetooth connection failed');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = () => {
    disconnectBluetoothPrinter();
    toast.info('Bluetooth printer disconnected');
  };

  const handleTestPrint = async () => {
    setBusy(true);
    try {
      await printTestReceiptBluetooth();
      toast.success('Test print sent to Xprinter!');
    } catch (error) {
      if (error?.name !== 'NotFoundError') {
        toast.error(error?.message || 'Bluetooth test print failed');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ background: gradients.primary, color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <BluetoothIcon />
          <Typography variant="subtitle1" fontWeight={700}>Xprinter Bluetooth Setup</Typography>
        </Stack>
        <IconButton size="small" onClick={onClose} sx={{ color: '#fff' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: '16px !important' }}>
        <Stack spacing={2}>
          {/* Connection Status */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.25, borderRadius: 2, bgcolor: 'action.hover' }}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Printer Status</Typography>
              <Typography variant="body2" fontWeight={700}>
                {status.mode === 'rawbt'
                  ? 'RawBT App (Classic Bluetooth)'
                  : status.connected
                  ? status.deviceName
                  : 'Not Connected'}
              </Typography>
            </Box>
            <Chip
              size="small"
              icon={status.mode === 'rawbt' || status.connected ? <BluetoothConnectedIcon /> : <BluetoothDisabledIcon />}
              label={status.mode === 'rawbt' ? 'RawBT Ready' : status.connected ? 'Connected' : 'Disconnected'}
              color={status.mode === 'rawbt' || status.connected ? 'success' : 'default'}
            />
          </Box>

          {/* Connection Mode */}
          <Box>
            <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" sx={{ mb: 0.75 }}>
              Bluetooth Mode (Android PWA)
            </Typography>
            <ToggleButtonGroup
              fullWidth
              size="small"
              exclusive
              value={status.mode}
              onChange={(e, val) => {
                if (val) savePrinterSettings({ mode: val });
              }}
            >
              <ToggleButton value="ble" sx={{ textTransform: 'none', fontWeight: 600 }}>
                Direct BLE
              </ToggleButton>
              <ToggleButton value="rawbt" sx={{ textTransform: 'none', fontWeight: 600 }}>
                RawBT (Classic BT)
              </ToggleButton>
            </ToggleButtonGroup>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
              {status.mode === 'ble'
                ? 'Chrome Android PWA se direct BLE Xprinter connect karta hai.'
                : 'Classic Bluetooth Xprinter (XP-58/XP-80) ke liye RawBT Android app se print bhejta hai.'}
            </Typography>
          </Box>

          {/* Paper Width */}
          <Box>
            <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" sx={{ mb: 0.75 }}>
              Thermal Paper Width
            </Typography>
            <ToggleButtonGroup
              fullWidth
              size="small"
              exclusive
              value={status.paperWidth}
              onChange={(e, val) => {
                if (val) savePrinterSettings({ paperWidth: val });
              }}
            >
              <ToggleButton value="58" sx={{ textTransform: 'none', fontWeight: 600 }}>
                58mm (2 inch)
              </ToggleButton>
              <ToggleButton value="80" sx={{ textTransform: 'none', fontWeight: 600 }}>
                80mm (3 inch)
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          {!status.supported && status.mode === 'ble' && (
            <Alert severity="info" sx={{ py: 0.5 }}>
              Direct BLE ke liye Chrome Android (HTTPS) chahiye. Classic Bluetooth Xprinter ke liye upar <b>RawBT</b> select karein.
            </Alert>
          )}

          <Divider />

          <Stack direction="row" spacing={1}>
            {status.mode === 'ble' && (
              status.connected ? (
                <Button fullWidth variant="outlined" color="error" size="small" onClick={handleDisconnect} disabled={busy}>
                  Disconnect
                </Button>
              ) : (
                <Button
                  fullWidth
                  variant="contained"
                  size="small"
                  startIcon={<BluetoothIcon />}
                  onClick={handleConnect}
                  disabled={busy || !status.supported}
                  sx={{ background: gradients.primary }}
                >
                  Connect Xprinter
                </Button>
              )
            )}
            <Button
              fullWidth
              variant="outlined"
              size="small"
              startIcon={<PrintIcon />}
              onClick={handleTestPrint}
              disabled={busy}
            >
              Test Print
            </Button>
          </Stack>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 2.5, pb: 1.5 }}>
        <Button onClick={onClose} size="small">Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default BluetoothPrinterDialog;
