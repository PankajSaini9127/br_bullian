import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  TextField,
  Button,
  Stack,
  Alert,
  Chip,
} from '@mui/material';
import {
  ShoppingCart as ShoppingCartIcon,
  Sell as SellIcon,
  Scale as ScaleIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { gradients } from '../../theme';

const PakkiBhavcutModal = ({
  bhavcutModalOpen,
  setBhavcutModalOpen,
  formData,
  bhavcutWeight,
  bhavcutDate,
  setBhavcutDate,
  bhavcutRate,
  setBhavcutRate,
  handleBhavcutSubmit,
  handleSaveWithoutBhavcut,
  handleSaveFullCloseSauda,
  hasPendingSauda,
  pageTitle,
}) => {
  const isBuy = formData?.type === 'buy';
  const weightNum = parseFloat(bhavcutWeight) || 0;
  const rateNum = parseFloat(bhavcutRate) || 0;
  const totalCash = Math.trunc((weightNum * rateNum) / 1000);

  return (
    <Dialog
      open={bhavcutModalOpen}
      onClose={() => setBhavcutModalOpen(false)}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
        },
      }}
    >
      <DialogTitle
        sx={{
          background: isBuy
            ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
            : 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)',
          color: '#fff',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          py: 2.5,
          px: 3,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {isBuy ? <ShoppingCartIcon /> : <SellIcon />}
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Excess Metal / Bhav Cut ({pageTitle})
          </Typography>
        </Box>
        <Chip
          label={`Metal ${isBuy ? 'Jama' : 'Leni'}: ${bhavcutWeight}g`}
          size="small"
          sx={{
            bgcolor: 'rgba(255, 255, 255, 0.25)',
            color: '#fff',
            fontWeight: 700,
          }}
        />
      </DialogTitle>

      <DialogContent sx={{ py: 3, px: 3, mt: 1 }}>
        <Stack spacing={2.5}>
          <Alert severity="info" sx={{ borderRadius: 2 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Party: <strong>{formData?.partyName}</strong>
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              कुल <strong>{bhavcutWeight} g</strong> का कोई पेंडिंग सौदा नहीं है। 
              आप इसे <strong>बिना भाव मेटल {isBuy ? 'जमा (Fine Jama)' : 'लेनी (Fine Leni)'}</strong> रख सकते हैं, 
              या नीचे रेट डालकर <strong>तुरंत भाव काट (Bhav Cut)</strong> सकते हैं।
            </Typography>
          </Alert>

          <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#334155', mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
              <ScaleIcon sx={{ color: '#6366f1', fontSize: 18 }} />
              Bhav Cut Details (यदि अभी भाव काटना हो):
            </Typography>
            <Stack spacing={2}>
              <TextField
                fullWidth
                label="Bhavcut Weight (g)"
                type="number"
                value={bhavcutWeight}
                disabled
                size="small"
              />
              <TextField
                fullWidth
                label="Bhavcut Date"
                type="date"
                value={bhavcutDate}
                onChange={(e) => setBhavcutDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                size="small"
              />
              <TextField
                fullWidth
                label="Bhavcut Rate (₹ per 10g)"
                placeholder="उदा. 72000"
                type="number"
                value={bhavcutRate}
                onChange={(e) => setBhavcutRate(e.target.value)}
                size="small"
                helperText={
                  rateNum > 0
                    ? `Total Cash: ₹${totalCash.toLocaleString('en-IN')}`
                    : 'भाव तय करने के लिए रेट डालें'
                }
              />
            </Stack>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 2.5, px: 3, borderTop: '1px solid #e2e8f0', bgcolor: '#fafafa', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Button
          onClick={() => setBhavcutModalOpen(false)}
          sx={{ color: '#64748b', textTransform: 'none' }}
        >
          Cancel
        </Button>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          {hasPendingSauda && handleSaveFullCloseSauda && (
            <Button
              onClick={handleSaveFullCloseSauda}
              variant="outlined"
              color="success"
              sx={{
                fontWeight: 700,
                textTransform: 'none',
                px: 2,
                borderColor: '#10b981',
                color: '#059669',
                '&:hover': {
                  bgcolor: '#ecfdf5',
                  borderColor: '#059669',
                },
              }}
            >
              🔒 सौदा पूरा क्लोज करें
            </Button>
          )}
          <Button
            onClick={handleSaveWithoutBhavcut}
            variant="outlined"
            sx={{
              color: isBuy ? '#059669' : '#d97706',
              borderColor: isBuy ? '#059669' : '#d97706',
              fontWeight: 700,
              textTransform: 'none',
              px: 2.5,
              '&:hover': {
                bgcolor: isBuy ? 'rgba(5, 150, 105, 0.08)' : 'rgba(217, 119, 6, 0.08)',
                borderColor: isBuy ? '#047857' : '#b45309',
              },
            }}
          >
            Bina Bhav {isBuy ? 'Fine Jama Karein' : 'Fine Leni Rakhein'}
          </Button>
          <Button
            onClick={handleBhavcutSubmit}
            variant="contained"
            sx={{
              background: gradients.primary,
              color: '#fff',
              fontWeight: 700,
              textTransform: 'none',
              px: 3,
            }}
          >
            Bhav Kaatein & Save
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};

export default PakkiBhavcutModal;
