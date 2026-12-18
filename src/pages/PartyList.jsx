import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Typography,
  Box,
  TextField,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Pagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import partyService from '../services/partyService';
import { gradients } from '../theme';

const PartyList = () => {
  const [parties, setParties] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingParty, setEditingParty] = useState(null);
  const [formData, setFormData] = useState({
    partyName: '',
    contactNo: '',
    email: '',
    type: 'Customer',
    openingBalance: '',
    openingBalanceType: 'lena',
  });
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [partyToDelete, setPartyToDelete] = useState(null);
  const [formError, setFormError] = useState({});
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  const fetchParties = async () => {
    try {
      const params = { page, limit };
      if (searchTerm) {
        params.search = searchTerm;
      }
      const response = await partyService.getParties(params);

      if(response && response.parties) {
        setParties(response.parties || []);
        setTotalPages(response.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching parties:', error);
    }
  };

  useEffect(() => {
    fetchParties();
  }, [page, limit, searchTerm]);

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };

  const handlePageChange = (event, value) => {
    setPage(value);
  };

  const handleAddParty = () => {
    setEditingParty(null);
    setFormData({ 
      partyName: '', 
      contactNo: '', 
      email: '', 
      type: 'Customer', 
      openingBalance: '', 
      openingBalanceType: 'lena' 
    });
    setFormError({});
    setOpenDialog(true);
  };

  const handleEditParty = (party) => {
    setEditingParty(party);
    const rawBal = party.openingBalance !== undefined && party.openingBalance !== null && party.openingBalance !== ''
      ? Math.abs(Number(party.openingBalance))
      : '';
    const balType = party.openingBalanceType || (Number(party.openingBalance) < 0 ? 'dena' : 'lena');
    setFormData({
      ...party,
      openingBalance: rawBal ? rawBal.toString() : '',
      openingBalanceType: balType,
    });
    setFormError({});
    setOpenDialog(true);
  };

  const handleDeleteParty = (party) => {
    setPartyToDelete(party);
    setDeleteConfirmOpen(true);
  };

  const confirmDeleteParty = async () => {
    const toastId = toast.loading('Deleting party...');
    try {
      await partyService.deletePartyDetails(partyToDelete._id);
      setDeleteConfirmOpen(false);
      setPartyToDelete(null);
      fetchParties();
      toast.dismiss(toastId);
      toast.success('Party deleted successfully');
    } catch (error) {
      console.error('Delete Party Error:', error);
      toast.dismiss(toastId);
      toast.error('Failed to delete party');
    }
  };

  const cancelDeleteParty = () => {
    setDeleteConfirmOpen(false);
    setPartyToDelete(null);
  };

  const handleSaveParty = async () => {
    const errors = {};
    if (!formData.partyName.trim()) {
      errors.partyName = 'Party name is required';
    }
    if (!formData.contactNo.trim()) {
      errors.contactNo = 'Contact number is required';
    }
    
    if (Object.keys(errors).length > 0) {
      setFormError(errors);
      return;
    }
    
    setFormError({});
    
    const toastId = toast.loading(editingParty ? 'Updating party...' : 'Creating party...');
    
    try {
      const partyPayload = {
        ...formData,
        openingBalance: formData.openingBalance ? Math.abs(Number(formData.openingBalance)) : 0,
        openingBalanceType: formData.openingBalanceType || 'lena',
      };

      if (editingParty) {
        // Update Party API Call
        const updatedParty = {
          ...partyPayload,
          _id: editingParty._id
        };
        await partyService.updatePartyDetails(editingParty._id, updatedParty);
      } else {
        // Save Party API Call
        await partyService.addPartyDetails(partyPayload);
      }

      setOpenDialog(false);
      fetchParties();
      toast.dismiss(toastId);
      toast.success(editingParty ? 'Party updated successfully' : 'Party created successfully');

    } catch (error) {
      console.error('Save Party Error:', error);
      toast.dismiss(toastId);
      toast.error('Failed to save party');
    }
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingParty(null);
  };

  return (
    <Container maxWidth="xl" sx={{ px: { xs: 1, sm: 2, md: 3 } }}>
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="h4"
          sx={{
            mb: 2,
            fontWeight: 700,
            fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' },
            background: gradients.primary,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          Party List
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: { xs: 1, sm: 2 }, mb: 3 }}>
          <TextField
            placeholder="Search parties..."
            variant="outlined"
            size="small"
            value={searchTerm}
            onChange={handleSearch}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: '#6366f1' }} />,
            }}
            sx={{
              flexGrow: 1,
              minWidth: 0,
              maxWidth: { xs: '100%', sm: 400 },
              '& .MuiOutlinedInput-root': {
                '&:hover fieldset': {
                  borderColor: '#818cf8',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#6366f1',
                  borderWidth: 2,
                },
              },
            }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAddParty}
            sx={{
              whiteSpace: 'nowrap',
              flexShrink: 0,
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
              px: { xs: 1.25, sm: 2 },
              background: gradients.primary,
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)',
              '&:hover': {
                background: gradients.primaryHover,
                boxShadow: '0 6px 16px rgba(99, 102, 241, 0.5)',
              },
            }}
          >
            Add Party
          </Button>
        </Box>
      </Box>

      <Paper
        elevation={3}
        sx={{
          borderRadius: 2,
          boxShadow: '0 8px 32px rgba(99, 102, 241, 0.15)',
          border: '1px solid', borderColor: 'divider',
        }}
      >
        {/* Mobile: card list */}
        <Box sx={{ display: { xs: 'flex', sm: 'none' }, flexDirection: 'column', gap: 1, p: 1 }}>
          {parties.length === 0 && (
            <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary', py: 3 }}>
              No parties found
            </Typography>
          )}
          {parties.map((party, index) => {
            const isDena = party.openingBalanceType === 'dena' || Number(party.openingBalance) < 0;
            const hasBal = party.openingBalance && Number(party.openingBalance) !== 0;
            return (
              <Box
                key={party._id || party.id}
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 1.5 }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', wordBreak: 'break-word' }}>
                      {index + 1}. {party.partyName}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', flexShrink: 0 }}>
                    <IconButton size="small" onClick={() => handleEditParty(party)} sx={{ color: '#6366f1' }}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => handleDeleteParty(party)} sx={{ color: '#ec4899' }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </Box>
                <Box sx={{ mt: 1, display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 1.5, rowGap: 0.3, fontSize: '0.8rem' }}>
                  <Typography variant="caption" color="text.secondary">Contact</Typography>
                  <Typography variant="caption" sx={{ wordBreak: 'break-all' }}>{party.contactNo || '-'}</Typography>
                  <Typography variant="caption" color="text.secondary">Email</Typography>
                  <Typography variant="caption" sx={{ wordBreak: 'break-all' }}>{party.email || '-'}</Typography>
                  <Typography variant="caption" color="text.secondary">Opening</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Typography variant="caption" sx={{ fontWeight: 600 }}>
                      ₹{hasBal ? Math.abs(Number(party.openingBalance)).toLocaleString('en-IN') : '0'}
                    </Typography>
                    {hasBal && (
                      <Chip
                        label={isDena ? 'Dena' : 'Lena'}
                        size="small"
                        sx={{
                          height: 18,
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          bgcolor: isDena ? 'rgba(236, 72, 153, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                          color: isDena ? '#be185d' : '#047857',
                        }}
                      />
                    )}
                  </Box>
                </Box>
              </Box>
            );
          })}
        </Box>

        <TableContainer sx={{ display: { xs: 'none', sm: 'block' } }}>
          <Table>
            <TableHead>
              <TableRow sx={{ background: gradients.primary }}>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sr No</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Party Name</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Contact No</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Email</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Opening Balance</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {parties.map((party, index) => (
                <TableRow
                  key={party._id || party.id}
                >
                  <TableCell sx={{ fontWeight: 600 }}>{index + 1}</TableCell>
                  <TableCell sx={{ fontWeight: 500 }}>{party.partyName}</TableCell>
                  <TableCell>{party.contactNo}</TableCell>
                  <TableCell>{party.email}</TableCell>
                  <TableCell sx={{ fontWeight: 500 }}>
                    {party.openingBalance && Number(party.openingBalance) !== 0 ? (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <span>₹{Math.abs(Number(party.openingBalance)).toLocaleString('en-IN')}</span>
                        <Chip
                          label={party.openingBalanceType === 'dena' || Number(party.openingBalance) < 0 ? 'Dena' : 'Lena'}
                          size="small"
                          sx={{
                            bgcolor: (party.openingBalanceType === 'dena' || Number(party.openingBalance) < 0)
                              ? 'rgba(236, 72, 153, 0.15)'
                              : 'rgba(16, 185, 129, 0.15)',
                            color: (party.openingBalanceType === 'dena' || Number(party.openingBalance) < 0)
                              ? '#be185d'
                              : '#047857',
                            fontWeight: 700,
                            fontSize: '0.72rem',
                            height: 22,
                          }}
                        />
                      </Box>
                    ) : (
                      '₹0'
                    )}
                  </TableCell>
                  <TableCell>
                    <IconButton
                      size="small"
                      onClick={() => handleEditParty(party)}
                      sx={{ color: '#6366f1', '&:hover': { background: 'rgba(99, 102, 241, 0.1)' } }}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDeleteParty(party)}
                      sx={{ color: '#ec4899', '&:hover': { background: 'rgba(236, 72, 153, 0.1)' } }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={handlePageChange}
            color="primary"
            sx={{
              '& .MuiPaginationItem-root': {
                fontWeight: 600,
              },
            }}
          />
        </Box>
      </Paper>

      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { m: { xs: 1, sm: 2 }, width: { xs: 'calc(100% - 16px)', sm: undefined } } }}>
        <DialogTitle>
          {editingParty ? 'Edit Party' : 'Add New Party'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              fullWidth
              label="Party Name"
              size="small"
              value={formData.partyName}
              onChange={(e) => setFormData({ ...formData, partyName: e.target.value })}
              error={!!formError.partyName}
              helperText={formError.partyName}
              required
            />
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <TextField
                fullWidth
                label="Contact No"
                size="small"
                value={formData.contactNo}
                onChange={(e) => setFormData({ ...formData, contactNo: e.target.value })}
                error={!!formError.contactNo}
                helperText={formError.contactNo}
                required
              />
              <TextField
                fullWidth
                label="Email"
                size="small"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
              <TextField
                fullWidth
                label="Opening Balance Cash (₹)"
                size="small"
                value={formData.openingBalance ? Number(formData.openingBalance).toLocaleString('en-IN') : ''}
                onChange={(e) => {
                  const raw = e.target.value.replace(/,/g, '');
                  if (raw === '' || /^\d*$/.test(raw)) {
                    setFormData({ ...formData, openingBalance: raw });
                  }
                }}
                placeholder="0"
                InputProps={{
                  startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                }}
              />
              <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 170 } }}>
                <InputLabel id="opening-balance-type-label">Cash Type</InputLabel>
                <Select
                  labelId="opening-balance-type-label"
                  label="Cash Type"
                  value={formData.openingBalanceType || 'lena'}
                  onChange={(e) => setFormData({ ...formData, openingBalanceType: e.target.value })}
                  sx={{
                    fontWeight: 600,
                    color: formData.openingBalanceType === 'dena' ? '#ec4899' : '#10b981',
                  }}
                >
                  <MenuItem value="lena" sx={{ fontWeight: 600, color: '#10b981' }}>
                    Lena (लेना)
                  </MenuItem>
                  <MenuItem value="dena" sx={{ fontWeight: 600, color: '#ec4899' }}>
                    Dena (देना)
                  </MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={handleCloseDialog} sx={{ color: '#6366f1' }}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveParty}
            variant="contained"
            sx={{
              background: gradients.primary,
              '&:hover': {
                background: gradients.primaryHover,
              },
            }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteConfirmOpen} onClose={cancelDeleteParty}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Are you sure you want to delete <strong>{partyToDelete?.partyName}</strong>?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={cancelDeleteParty} sx={{ color: '#6366f1' }}>
            Cancel
          </Button>
          <Button
            onClick={confirmDeleteParty}
            variant="contained"
            sx={{
              background: gradients.danger,
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default PartyList;
