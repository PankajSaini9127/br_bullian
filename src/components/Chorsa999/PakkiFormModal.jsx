import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  IconButton,
  Grid,
  Paper,
  Divider,
  Collapse,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Chip,
  TextField,
  InputAdornment,
  Button,
  Autocomplete,
  Alert,
  Stack,
  LinearProgress,
} from '@mui/material';
import {
  Close as CloseIcon,
  Check as CheckIcon,
  Add as AddIcon,
  Edit as EditIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  HourglassEmpty as PendingIcon,
  ShoppingCart as ShoppingCartIcon,
  Sell as SellIcon,
  Scale as ScaleIcon,
  Inventory2 as Inventory2Icon,
  InfoOutlined as InfoIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { gradients } from '../../theme';

const PakkiFormModal = ({
  modalOpen,
  handleCloseModal,
  editingChorsa,
  formData,
  setFormData,
  parties,
  partySearchQuery,
  setPartySearchQuery,
  partySearchResults,
  formPendingPakkiGroups,
  loadingFormPending,
  expandedFormGroups,
  setExpandedFormGroups,
  handleInputChange,
  handleSaveChorsa,
  formatDate,
  pageTitle,
}) => {
  const isBuy = formData.type === 'buy';
  const activeColor = isBuy ? '#10b981' : '#f59e0b';
  const activeCategory = pageTitle?.includes('Bank') ? 'bank-9999' : 'chorsa-999';
  const activeSaudaType = isBuy ? 'purchase' : 'sales';

  const matchingGroup = formPendingPakkiGroups?.find(
    (g) => g.saudaType === activeSaudaType && g.saudaCategory === activeCategory
  );
  const remainingSaudaQty = matchingGroup ? Number(matchingGroup.totalRemaining) || 0 : 0;

  const inputWeight = parseFloat(formData.weight) || 0;
  const inputPcs = parseInt(formData.pcs, 10) || 0;
  const excessWeight = inputWeight > remainingSaudaQty ? inputWeight - remainingSaudaQty : 0;
  const avgWeightPerPiece = inputWeight > 0 && inputPcs > 0 ? (inputWeight / inputPcs).toFixed(3) : null;
  const weightInKg = inputWeight > 0 ? (inputWeight / 1000).toFixed(3) : null;

  const handleTypeSelect = (newType) => {
    setFormData((prev) => ({
      ...prev,
      type: newType,
    }));
  };

  return (
    <Dialog
      open={modalOpen}
      onClose={handleCloseModal}
      maxWidth="md"
      fullWidth
      sx={{ '& .MuiDialog-paper': { m: { xs: 1, sm: 2 } } }}
      PaperProps={{
        sx: {
          borderRadius: { xs: 2, sm: 3 },
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
          maxWidth: { sm: 720, md: 780 },
          width: { xs: 'calc(100% - 16px)' },
        },
      }}
    >
      {/* ── Dialog Header ── */}
      <DialogTitle
        sx={{
          background: isBuy
            ? 'linear-gradient(135deg, #065f46 0%, #059669 50%, #10b981 100%)'
            : 'linear-gradient(135deg, #9a3412 0%, #d97706 50%, #f59e0b 100%)',
          color: '#fff',
          fontWeight: 700,
          py: 2.5,
          px: { xs: 2.5, sm: 3.5 },
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          transition: 'background 0.3s ease',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2.5,
              background: 'rgba(255, 255, 255, 0.2)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            }}
          >
            {editingChorsa ? <EditIcon sx={{ fontSize: 26, color: '#fff' }} /> : <AddIcon sx={{ fontSize: 28, color: '#fff' }} />}
          </Box>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
              <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: '-0.02em', fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
                {editingChorsa ? `Edit ${pageTitle}` : `Add New ${pageTitle}`}
              </Typography>
              <Chip
                label={isBuy ? 'BUY / खरीद' : 'SELL / बिक्री'}
                size="small"
                sx={{
                  bgcolor: 'rgba(255, 255, 255, 0.25)',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '0.72rem',
                  letterSpacing: '0.04em',
                  backdropFilter: 'blur(4px)',
                }}
              />
            </Box>
            <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.3, fontSize: '0.85rem' }}>
              Enter pure bullion details and reconcile against pending saudas
            </Typography>
          </Box>
        </Box>
        <IconButton
          onClick={handleCloseModal}
          sx={{
            color: '#fff',
            bgcolor: 'rgba(255, 255, 255, 0.1)',
            '&:hover': {
              bgcolor: 'rgba(255, 255, 255, 0.25)',
            },
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 3, pb: 2, px: { xs: 2, sm: 3.5 } }}>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          {/* ── Transaction Type Selector ── */}
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              borderRadius: 2.5,
              bgcolor: '#f8fafc',
              borderColor: '#e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1.5,
            }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: 1 }}>
              <Inventory2Icon sx={{ fontSize: 20, color: '#6366f1' }} />
              Transaction Type (प्रकार):
            </Typography>
            <Box sx={{ display: 'inline-flex', bgcolor: '#e2e8f0', borderRadius: 2, p: 0.5, gap: 0.5 }}>
              <Button
                size="small"
                variant={isBuy ? 'contained' : 'text'}
                onClick={() => handleTypeSelect('buy')}
                startIcon={<ShoppingCartIcon />}
                sx={{
                  px: 2.5,
                  py: 0.8,
                  fontWeight: 700,
                  borderRadius: 1.5,
                  textTransform: 'none',
                  bgcolor: isBuy ? '#10b981' : 'transparent',
                  color: isBuy ? '#fff' : '#64748b',
                  boxShadow: isBuy ? '0 2px 8px rgba(16, 185, 129, 0.3)' : 'none',
                  '&:hover': {
                    bgcolor: isBuy ? '#059669' : '#cbd5e1',
                  },
                }}
              >
                Buy (खरीद)
              </Button>
              <Button
                size="small"
                variant={!isBuy ? 'contained' : 'text'}
                onClick={() => handleTypeSelect('sell')}
                startIcon={<SellIcon />}
                sx={{
                  px: 2.5,
                  py: 0.8,
                  fontWeight: 700,
                  borderRadius: 1.5,
                  textTransform: 'none',
                  bgcolor: !isBuy ? '#f59e0b' : 'transparent',
                  color: !isBuy ? '#fff' : '#64748b',
                  boxShadow: !isBuy ? '0 2px 8px rgba(245, 158, 11, 0.3)' : 'none',
                  '&:hover': {
                    bgcolor: !isBuy ? '#d97706' : '#cbd5e1',
                  },
                }}
              >
                Sell (बिक्री)
              </Button>
            </Box>
          </Paper>

          {/* ── Main Form 4-Fields (1 Row = 2 Columns) ── */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 2,
              width: '100%',
            }}
          >
            {/* Row 1, Column 1: Party Selection */}
            <Autocomplete
              fullWidth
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
                  placeholder="Search party by name..."
                  InputLabelProps={{
                    ...params.InputLabelProps,
                    shrink: true,
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      height: 56,
                      borderRadius: 2,
                    },
                  }}
                />
              )}
            />

            {/* Row 1, Column 2: Date */}
            <TextField
              fullWidth
              label="Date *"
              type="date"
              value={formData.date}
              name="date"
              onChange={handleInputChange}
              InputLabelProps={{
                shrink: true,
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  height: 56,
                  borderRadius: 2,
                },
              }}
            />

            {/* Row 2, Column 1: Weight */}
            <TextField
              fullWidth
              label="Weight (वजन) *"
              placeholder="Enter weight in grams"
              type="text"
              value={formData.weight}
              name="weight"
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9.]/g, '');
                handleInputChange({ target: { name: 'weight', value: val } });
              }}
              InputLabelProps={{ shrink: true }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, bgcolor: '#e0e7ff', px: 1, py: 0.3, borderRadius: 1 }}>
                      <ScaleIcon sx={{ fontSize: 16, color: '#4f46e5' }} />
                      <Typography sx={{ color: '#4f46e5', fontWeight: 700, fontSize: '0.8rem' }}>g</Typography>
                    </Box>
                  </InputAdornment>
                ),
              }}
              helperText={weightInKg ? `${weightInKg} kg` : 'Pure gold weight in grams'}
              sx={{
                '& .MuiOutlinedInput-root': {
                  height: 56,
                  borderRadius: 2,
                },
                '& .MuiFormHelperText-root': {
                  color: '#4f46e5',
                  fontWeight: 600,
                },
              }}
            />

            {/* Row 2, Column 2: Pieces */}
            <TextField
              fullWidth
              label="Pieces (नग / Pcs)"
              placeholder="Enter number of pieces"
              type="text"
              value={formData.pcs}
              name="pcs"
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9.]/g, '');
                handleInputChange({ target: { name: 'pcs', value: val } });
              }}
              InputLabelProps={{ shrink: true }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Box sx={{ bgcolor: '#f1f5f9', px: 1, py: 0.3, borderRadius: 1 }}>
                      <Typography sx={{ color: '#64748b', fontWeight: 700, fontSize: '0.8rem' }}>pcs</Typography>
                    </Box>
                  </InputAdornment>
                ),
              }}
              helperText={avgWeightPerPiece ? `Avg: ${avgWeightPerPiece} g/pc` : 'Optional: Number of bars / pieces'}
              sx={{
                '& .MuiOutlinedInput-root': {
                  height: 56,
                  borderRadius: 2,
                },
                '& .MuiFormHelperText-root': {
                  color: '#64748b',
                  fontWeight: 600,
                },
              }}
            />
          </Box>

          {/* ── Pending Sauda Option (Adjust in Sauda vs Direct Fine Metal Jama/Leni) ── */}
          {formData.partyId && remainingSaudaQty > 0 && (
            <Paper
              elevation={0}
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: '#f1f5f9',
                border: '1px solid #cbd5e1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1.5,
              }}
            >
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b' }}>
                  Pending Sauda Option (सौदा ऑप्शन)
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748b' }}>
                  Pending sauda उपलब्ध है ({remainingSaudaQty.toFixed(3)}g). सौदा में काटना है या डायरेक्ट मेटल जमा/लेनी रखना है?
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button
                  size="small"
                  variant={formData.settlementMode !== 'direct_fine' && !formData.isFullCloseSauda ? 'contained' : 'outlined'}
                  onClick={() => setFormData(prev => ({ ...prev, settlementMode: 'sauda', isFullCloseSauda: false }))}
                  sx={{
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    borderRadius: 1.5,
                    bgcolor: formData.settlementMode !== 'direct_fine' && !formData.isFullCloseSauda ? '#3b82f6' : '#fff',
                  }}
                >
                  सौदा में काटें
                </Button>
                <Button
                  size="small"
                  variant={formData.isFullCloseSauda ? 'contained' : 'outlined'}
                  onClick={() => setFormData(prev => ({
                    ...prev,
                    settlementMode: 'sauda',
                    isFullCloseSauda: true,
                    closeSaudaId: prev.closeSaudaId || matchingGroup?.saudas?.[0]?._id
                  }))}
                  sx={{
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    borderRadius: 1.5,
                    bgcolor: formData.isFullCloseSauda ? '#10b981' : '#fff',
                    borderColor: '#10b981',
                    color: formData.isFullCloseSauda ? '#fff' : '#059669',
                    '&:hover': {
                      bgcolor: formData.isFullCloseSauda ? '#059669' : '#ecfdf5',
                    }
                  }}
                >
                  🔒 सौदा पूरा क्लोज करें (Full Deliver)
                </Button>
                <Button
                  size="small"
                  variant={formData.settlementMode === 'direct_fine' ? 'contained' : 'outlined'}
                  onClick={() => setFormData(prev => ({ ...prev, settlementMode: 'direct_fine', isFullCloseSauda: false }))}
                  sx={{
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    borderRadius: 1.5,
                    bgcolor: formData.settlementMode === 'direct_fine' ? (isBuy ? '#059669' : '#d97706') : '#fff',
                    borderColor: isBuy ? '#059669' : '#d97706',
                    color: formData.settlementMode === 'direct_fine' ? '#fff' : (isBuy ? '#059669' : '#d97706'),
                  }}
                >
                  Direct Metal {isBuy ? 'Jama (जमा)' : 'Leni (लेनी)'}
                </Button>
              </Box>
            </Paper>
          )}

          {/* ── Full Close Sauda Selection Box ── */}
          {formData.partyId && remainingSaudaQty > 0 && formData.isFullCloseSauda && (
            <Paper
              elevation={0}
              sx={{
                p: 1.8,
                borderRadius: 2,
                bgcolor: '#ecfdf5',
                border: '1.5px solid #10b981',
                display: 'flex',
                flexDirection: 'column',
                gap: 1.2,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CheckCircleIcon sx={{ color: '#059669', fontSize: 22 }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#065f46' }}>
                    फुल डिलीवरी / सौदा क्लोज मोड (Full Delivered & Closed)
                  </Typography>
                </Box>
                <Chip
                  label="100% Sauda Closed (0g Pending)"
                  size="small"
                  color="success"
                  sx={{ fontWeight: 700, fontSize: '0.72rem' }}
                />
              </Box>

              {matchingGroup?.saudas?.length > 1 && (
                <Box sx={{ mt: 0.5 }}>
                  <Typography variant="caption" sx={{ fontWeight: 600, color: '#374151', mb: 0.5, display: 'block' }}>
                    क्लोज करने के लिए सौदा चुनें (Select target sauda):
                  </Typography>
                  <TextField
                    select
                    size="small"
                    fullWidth
                    value={formData.closeSaudaId || matchingGroup.saudas[0]?._id}
                    onChange={(e) => setFormData(prev => ({ ...prev, closeSaudaId: e.target.value }))}
                    SelectProps={{ native: true }}
                    sx={{ bgcolor: '#fff', borderRadius: 1 }}
                  >
                    {matchingGroup.saudas.map(s => (
                      <option key={s._id} value={s._id}>
                        सौदा #{s.saudaNo} — Booked: {s.quantity}g, Remaining: {s.remaining}g @ Rate: ₹{s.rate}
                      </option>
                    ))}
                  </TextField>
                </Box>
              )}

              {(() => {
                const selectedSauda = matchingGroup?.saudas?.find(s => s._id === (formData.closeSaudaId || matchingGroup?.saudas?.[0]?._id)) || matchingGroup?.saudas?.[0];
                return (
                  <Typography variant="caption" sx={{ color: '#047857', fontWeight: 600 }}>
                    💡 यह डिलीवरी ({inputWeight || 0}g) सौदा #{selectedSauda?.saudaNo} (बुक: {selectedSauda?.quantity}g, बकाया: {selectedSauda?.remaining}g) में पूरी एडजस्ट होकर सौदा को 100% Closed/Delivered कर देगी। कोई पेंडिंग वज़न या अतिरिक्त भावकट नहीं रहेगा।
                  </Typography>
                );
              })()}
            </Paper>
          )}

          {/* ── Realtime Sauda Allocation / Metal Status Indicator ── */}
          {formData.partyId && inputWeight > 0 && (
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2.5,
                bgcolor: formData.settlementMode === 'direct_fine'
                  ? (isBuy ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)')
                  : formData.isFullCloseSauda
                  ? 'rgba(16, 185, 129, 0.12)'
                  : (excessWeight > 0 ? 'rgba(99, 102, 241, 0.08)' : 'rgba(16, 185, 129, 0.08)'),
                border: '1px solid',
                borderColor: formData.settlementMode === 'direct_fine'
                  ? (isBuy ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)')
                  : formData.isFullCloseSauda
                  ? '#10b981'
                  : (excessWeight > 0 ? 'rgba(99, 102, 241, 0.3)' : 'rgba(16, 185, 129, 0.3)'),
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  {formData.settlementMode === 'direct_fine' ? (
                    <ScaleIcon sx={{ color: isBuy ? '#059669' : '#d97706', fontSize: 22 }} />
                  ) : formData.isFullCloseSauda ? (
                    <CheckCircleIcon sx={{ color: '#059669', fontSize: 22 }} />
                  ) : excessWeight > 0 ? (
                    <ScaleIcon sx={{ color: '#4f46e5', fontSize: 22 }} />
                  ) : (
                    <CheckCircleIcon sx={{ color: '#059669', fontSize: 22 }} />
                  )}
                  <Box>
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 700,
                        color: formData.settlementMode === 'direct_fine'
                          ? (isBuy ? '#065f46' : '#9a3412')
                          : formData.isFullCloseSauda
                          ? '#065f46'
                          : (excessWeight > 0 ? '#4338ca' : '#065f46'),
                      }}
                    >
                      {formData.settlementMode === 'direct_fine'
                        ? `Direct Metal ${isBuy ? 'Jama' : 'Leni'}: ${inputWeight.toFixed(3)} g (Pending Sauda will remain untouched)`
                        : formData.isFullCloseSauda
                        ? `Full Delivered: ${inputWeight.toFixed(3)} g (Sauda will be 100% closed with 0g pending)`
                        : excessWeight > 0
                        ? `Metal ${isBuy ? 'Jama' : 'Leni'}: ${excessWeight.toFixed(3)} g (Pending Sauda: ${remainingSaudaQty.toFixed(3)} g)`
                        : `All ${inputWeight.toFixed(3)} g Covered by Sauda`}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        color: formData.settlementMode === 'direct_fine'
                          ? '#475569'
                          : formData.isFullCloseSauda
                          ? '#047857'
                          : (excessWeight > 0 ? '#475569' : '#047857'),
                      }}
                    >
                      {formData.settlementMode === 'direct_fine'
                        ? `Pure ${inputWeight.toFixed(3)}g bina sauda cut kiye Party Ledger me Metal ${isBuy ? 'Jama' : 'Leni'} me add hoga. Is party ka pending sauda untouched rahega.`
                        : formData.isFullCloseSauda
                        ? `यह डिलीवरी (${inputWeight.toFixed(3)}g) चुने हुए सौदा में पूरी एडजस्ट होगी और सौदा क्लोज हो जाएगा। कोई पेंडिंग वज़न नहीं बचेगा।`
                        : excessWeight > 0
                        ? (remainingSaudaQty > 0
                            ? `${remainingSaudaQty.toFixed(3)}g sauda se match hoga, aur baaki ${excessWeight.toFixed(3)}g bina bhav fine ${isBuy ? 'jama' : 'leni'} rahegi (ya save karte samay bhav cut kar sakte hain).`
                            : `Is party ka koi pending sauda nahi hai. Pure ${inputWeight.toFixed(3)}g bina bhav fine ${isBuy ? 'jama' : 'leni'} rahegi (ya bhav cut kar sakte hain).`)
                        : 'Pure sauda delivery se match ho raha hai.'}
                    </Typography>
                  </Box>
                </Box>
                <Chip
                  label={
                    formData.settlementMode === 'direct_fine'
                      ? `Direct Metal ${isBuy ? 'Jama' : 'Leni'}: ${inputWeight.toFixed(3)} g`
                      : formData.isFullCloseSauda
                      ? `Full Delivered & Closed`
                      : excessWeight > 0
                      ? `Metal ${isBuy ? 'Jama' : 'Leni'}: ${excessWeight.toFixed(3)} g`
                      : 'Sauda Covered'
                  }
                  size="small"
                  sx={{
                    fontWeight: 700,
                    bgcolor: formData.settlementMode === 'direct_fine'
                      ? (isBuy ? '#d1fae5' : '#fef3c7')
                      : formData.isFullCloseSauda
                      ? '#d1fae5'
                      : (excessWeight > 0 ? 'rgba(99, 102, 241, 0.15)' : '#d1fae5'),
                    color: formData.settlementMode === 'direct_fine'
                      ? (isBuy ? '#065f46' : '#9a3412')
                      : formData.isFullCloseSauda
                      ? '#065f46'
                      : (excessWeight > 0 ? '#4338ca' : '#065f46'),
                  }}
                />
              </Box>
            </Paper>
          )}

          {/* ── Pending Pakki Saudas Section ── */}
          {formData.partyId && (
            <Box sx={{ mt: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PendingIcon sx={{ color: '#f59e0b', fontSize: 22 }} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1e293b' }}>
                    Party Pending Pakki Saudas
                  </Typography>
                </Box>
                {loadingFormPending && <LinearProgress sx={{ width: 100, borderRadius: 2 }} />}
              </Box>

              {!loadingFormPending && formPendingPakkiGroups.length === 0 && (
                <Alert severity="success" sx={{ borderRadius: 2, fontWeight: 500 }}>
                  🎉 Is party ke saare pakki saudas deliver ho gaye hain! Koi pending sauda nahi hai.
                </Alert>
              )}

              <Grid container spacing={2}>
                {formPendingPakkiGroups.map((group) => {
                  const groupKey = `${group.saudaType}-${group.saudaCategory}`;
                  const isExpanded = expandedFormGroups[groupKey];
                  const deliveredPct =
                    group.totalQuantity > 0
                      ? Math.round((group.totalDelivered / group.totalQuantity) * 100)
                      : 0;
                  const isPurchase = group.saudaType === 'purchase';
                  const categoryLabel = group.saudaCategory === 'bank-9999' ? 'Bank 9999' : 'Chorsa 999';
                  const isMatching =
                    group.saudaType === activeSaudaType && group.saudaCategory === activeCategory;
                  const cardColor = isPurchase
                    ? group.saudaCategory === 'bank-9999'
                      ? '#0ea5e9'
                      : '#6366f1'
                    : group.saudaCategory === 'bank-9999'
                    ? '#14b8a6'
                    : '#ec4899';

                  return (
                    <Grid size={{ xs: 12 }} key={groupKey}>
                      <Paper
                        elevation={0}
                        sx={{
                          borderRadius: 2.5,
                          overflow: 'hidden',
                          border: isMatching ? `2px solid ${cardColor}` : '1px solid #e2e8f0',
                          boxShadow: isMatching ? `0 6px 20px ${cardColor}25` : '0 2px 8px rgba(0,0,0,0.04)',
                          bgcolor: '#fff',
                        }}
                      >
                        {/* Card Header */}
                        <Box
                          sx={{
                            background: isMatching
                              ? `linear-gradient(135deg, ${cardColor}, ${cardColor}dd)`
                              : '#f8fafc',
                            px: 2,
                            py: 1.2,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            borderBottom: '1px solid',
                            borderColor: isMatching ? 'transparent' : '#e2e8f0',
                          }}
                        >
                          <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Typography
                                variant="subtitle2"
                                sx={{
                                  color: isMatching ? '#fff' : '#1e293b',
                                  fontWeight: 700,
                                  fontSize: '0.88rem',
                                }}
                              >
                                {isPurchase ? '🛒 Purchase' : '💰 Sales'} — {categoryLabel}
                              </Typography>
                              {isMatching && (
                                <Chip
                                  label="Active"
                                  size="small"
                                  sx={{
                                    height: 18,
                                    fontSize: '0.65rem',
                                    fontWeight: 800,
                                    bgcolor: '#fff',
                                    color: cardColor,
                                  }}
                                />
                              )}
                            </Box>
                            <Typography
                              variant="caption"
                              sx={{ color: isMatching ? 'rgba(255,255,255,0.85)' : 'text.secondary' }}
                            >
                              {group.saudas.length} sauda{group.saudas.length > 1 ? 's' : ''} pending
                            </Typography>
                          </Box>
                          <Chip
                            label={`${group.totalRemaining} g remaining`}
                            size="small"
                            sx={{
                              background: isMatching ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                              color: isMatching ? '#fff' : '#334155',
                              fontWeight: 700,
                              fontSize: '0.75rem',
                            }}
                          />
                        </Box>

                        {/* Progress Bar */}
                        <Box sx={{ px: 2, pt: 1.5 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                              Total: {group.totalQuantity} g
                            </Typography>
                            <Typography variant="caption" sx={{ color: cardColor, fontWeight: 700 }}>
                              Delivered: {group.totalDelivered} g ({deliveredPct}%)
                            </Typography>
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={deliveredPct}
                            sx={{
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: '#f1f5f9',
                              '& .MuiLinearProgress-bar': {
                                backgroundColor: cardColor,
                                borderRadius: 3,
                              },
                            }}
                          />
                        </Box>

                        {/* Expand/Collapse Toggle */}
                        <Box
                          sx={{
                            px: 2,
                            py: 1,
                            display: 'flex',
                            justifyContent: 'flex-end',
                            cursor: 'pointer',
                            userSelect: 'none',
                          }}
                          onClick={() =>
                            setExpandedFormGroups((prev) => ({
                              ...prev,
                              [groupKey]: !prev[groupKey],
                            }))
                          }
                        >
                          <Typography
                            variant="caption"
                            sx={{
                              color: cardColor,
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 0.5,
                            }}
                          >
                            {isExpanded ? 'Hide details' : 'Show details'}
                            {isExpanded ? <ExpandLessIcon sx={{ fontSize: 16 }} /> : <ExpandMoreIcon sx={{ fontSize: 16 }} />}
                          </Typography>
                        </Box>

                        {/* Sauda Detail Rows */}
                        <Collapse in={isExpanded}>
                          <Divider />
                          <TableContainer sx={{ maxHeight: 200 }}>
                            <Table size="small">
                              <TableHead>
                                <TableRow sx={{ bgcolor: '#f8fafc' }}>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Sauda No</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Date</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Qty (g)</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Delivered</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Remaining</TableCell>
                                  <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Status</TableCell>
                                  {isMatching && <TableCell align="right" sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.72rem', py: 0.5 }}>Full Close</TableCell>}
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {group.saudas.map((s) => (
                                  <TableRow key={s._id} sx={{ '&:hover': { bgcolor: `${cardColor}08` } }}>
                                    <TableCell sx={{ fontSize: '0.78rem', py: 0.75, fontWeight: 700, color: cardColor }}>#{s.saudaNo}</TableCell>
                                    <TableCell sx={{ fontSize: '0.78rem', py: 0.75 }}>{formatDate(s.saudaDate)}</TableCell>
                                    <TableCell sx={{ fontSize: '0.78rem', py: 0.75 }}>{s.quantity}</TableCell>
                                    <TableCell sx={{ fontSize: '0.78rem', py: 0.75, color: '#10b981', fontWeight: 600 }}>{s.delivered}</TableCell>
                                    <TableCell sx={{ fontSize: '0.78rem', py: 0.75, color: '#ef4444', fontWeight: 700 }}>{s.remaining}</TableCell>
                                    <TableCell sx={{ py: 0.75 }}>
                                      <Chip
                                        label={s.status}
                                        size="small"
                                        sx={{
                                          fontSize: '0.68rem',
                                          fontWeight: 700,
                                          backgroundColor: s.status === 'pending' ? '#fef3c7' : '#dbeafe',
                                          color: s.status === 'pending' ? '#92400e' : '#1e40af',
                                        }}
                                      />
                                    </TableCell>
                                    {isMatching && (
                                      <TableCell align="right" sx={{ py: 0.75 }}>
                                        <Button
                                          size="small"
                                          variant={formData.isFullCloseSauda && (formData.closeSaudaId === s._id || (!formData.closeSaudaId && s._id === group.saudas[0]?._id)) ? 'contained' : 'outlined'}
                                          color="success"
                                          onClick={() => setFormData(prev => ({
                                            ...prev,
                                            settlementMode: 'sauda',
                                            isFullCloseSauda: true,
                                            closeSaudaId: s._id,
                                          }))}
                                          sx={{ textTransform: 'none', fontSize: '0.68rem', py: 0.2, px: 0.8, minWidth: 'auto', fontWeight: 700 }}
                                        >
                                          {formData.isFullCloseSauda && (formData.closeSaudaId === s._id || (!formData.closeSaudaId && s._id === group.saudas[0]?._id)) ? '✓ Selected' : 'पूरा क्लोज'}
                                        </Button>
                                      </TableCell>
                                    )}
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </Collapse>
                      </Paper>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>
          )}
        </Stack>
      </DialogContent>

      {/* ── Dialog Actions ── */}
      <DialogActions sx={{ p: { xs: 2, sm: 3 }, px: { xs: 2.5, sm: 3.5 }, borderTop: '1px solid #f1f5f9', bgcolor: '#fafafa' }}>
        <Button
          onClick={handleCloseModal}
          startIcon={<CloseIcon />}
          sx={{
            color: '#64748b',
            fontWeight: 600,
            px: 3,
            py: 1.2,
            borderRadius: 2,
            textTransform: 'none',
            '&:hover': {
              bgcolor: '#f1f5f9',
            },
          }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          startIcon={editingChorsa ? <CheckIcon /> : <AddIcon />}
          onClick={handleSaveChorsa}
          sx={{
            background: isBuy
              ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
              : 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)',
            fontWeight: 700,
            fontSize: '0.95rem',
            px: 4,
            py: 1.2,
            borderRadius: 2,
            textTransform: 'none',
            boxShadow: isBuy ? '0 4px 14px rgba(16, 185, 129, 0.4)' : '0 4px 14px rgba(245, 158, 11, 0.4)',
            '&:hover': {
              background: isBuy
                ? 'linear-gradient(135deg, #047857 0%, #059669 100%)'
                : 'linear-gradient(135deg, #b45309 0%, #d97706 100%)',
            },
          }}
        >
          {editingChorsa ? `Update ${pageTitle}` : `Save ${pageTitle}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PakkiFormModal;
