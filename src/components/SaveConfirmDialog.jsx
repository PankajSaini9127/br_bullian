import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Divider,
  CircularProgress,
} from '@mui/material';
import { Check as CheckIcon, Close as CloseIcon } from '@mui/icons-material';
import { gradients } from '../theme';

const SaveConfirmDialog = ({
  open,
  title = 'Confirm Save',
  subtitle = 'Save karne se pehle details check kar lein:',
  rows = [],
  confirmText = 'Confirm & Save',
  cancelText = 'Cancel',
  loading = false,
  onClose,
  onConfirm,
}) => {
  const visibleRows = (rows || []).filter(
    (r) => r && r.value !== undefined && r.value !== null && r.value !== ''
  );

  return (
    <Dialog
      open={Boolean(open)}
      onClose={loading ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2.5,
          overflow: 'hidden',
        },
      }}
    >
      <DialogTitle
        sx={{
          background: gradients.primary,
          color: '#fff',
          py: 1.75,
          px: 2.5,
          fontWeight: 700,
          fontSize: '1.05rem',
        }}
      >
        {title}
      </DialogTitle>
      <DialogContent sx={{ pt: 2, pb: 1.5, px: 2.5 }}>
        {subtitle && (
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
            {subtitle}
          </Typography>
        )}
        <Box
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 1.5,
            overflow: 'hidden',
          }}
        >
          {visibleRows.map((row, idx) => (
            <React.Fragment key={row.label || idx}>
              {idx > 0 && <Divider />}
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 2,
                  px: 1.5,
                  py: 1,
                  bgcolor: row.highlight ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
                }}
              >
                <Typography
                  variant="body2"
                  sx={{ color: 'text.secondary', fontWeight: 500, flexShrink: 0 }}
                >
                  {row.label}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: row.highlight ? 700 : 600,
                    color: row.highlight ? 'primary.main' : 'text.primary',
                    textAlign: 'right',
                    wordBreak: 'break-word',
                  }}
                >
                  {row.value}
                </Typography>
              </Box>
            </React.Fragment>
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2, pt: 1, gap: 1 }}>
        <Button
          onClick={onClose}
          disabled={loading}
          startIcon={<CloseIcon />}
          sx={{ color: 'text.secondary', fontWeight: 600 }}
        >
          {cancelText}
        </Button>
        <Button
          variant="contained"
          onClick={onConfirm}
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <CheckIcon />}
          sx={{
            background: gradients.primary,
            fontWeight: 600,
            px: 2.5,
            '&:hover': { background: gradients.primaryHover },
          }}
        >
          {loading ? 'Saving...' : confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SaveConfirmDialog;
