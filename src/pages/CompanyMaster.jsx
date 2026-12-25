import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Stack,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Switch,
  Pagination,
  Chip,
  Divider,
  Grid,
  InputAdornment,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Business as BusinessIcon,
  AdminPanelSettings as AdminIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Login as SwitchIcon,
} from '@mui/icons-material';
import companyService from '../services/companyService';
import { useAuth } from '../context/AuthContext';
import { gradients } from '../theme';

const emptyForm = {
  companyName: '',
  phone: '',
  gstNumber: '',
  address: '',
  openingBalance: '',
  openingFine: '',
  openingFine9999: '',
  isActive: true,
  adminUsername: '',
  adminEmail: '',
  adminPassword: '',
  adminMobile: '',
};

const CompanyMaster = () => {
  const { user, activeCompanyId, switchCompany } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTabletOrBelow = useMediaQuery(theme.breakpoints.down('md'));

  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [openModal, setOpenModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState(emptyForm);

  const limit = 10;
  const isSuperAdmin = user?.role === 'super_admin';

  useEffect(() => {
    if (isSuperAdmin) {
      fetchCompanies();
    }
  }, [page, isSuperAdmin]);

  if (!isSuperAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const response = await companyService.getCompanies({ page, limit });
      const data = response?.data?.data || response?.data || {};
      setCompanies(data?.companies || []);
      setTotalPages(data?.pagination?.totalPages || 1);
    } catch (error) {
      console.error('Error fetching companies:', error);
      toast.error(error?.response?.data?.message || 'Failed to load companies');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = () => {
    setIsEdit(false);
    setEditingId(null);
    setShowPassword(false);
    setFormData(emptyForm);
    setOpenModal(true);
  };

  const handleEdit = (company) => {
    setIsEdit(true);
    setEditingId(company._id);
    setShowPassword(false);
    setFormData({
      companyName: company.companyName || '',
      phone: company.phone || '',
      gstNumber: company.gstNumber || '',
      address: company.address || '',
      openingBalance: company.openingBalance?.toString() || '',
      openingFine: company.openingFine?.toString() || '',
      openingFine9999: company.openingFine9999?.toString() || '',
      isActive: company.isActive !== false,
      adminUsername: company.adminUserId?.username || '',
      adminEmail: company.adminUserId?.email || company.email || '',
      adminPassword: '',
      adminMobile: company.adminUserId?.mobileNumber || company.phone || '',
    });
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
    setIsEdit(false);
    setEditingId(null);
    setShowPassword(false);
    setFormData(emptyForm);
  };

  const handleSave = async () => {
    if (!formData.companyName.trim()) {
      toast.error('Company name is required');
      return;
    }
    if (!isEdit) {
      if (!formData.adminUsername.trim() || !formData.adminEmail.trim() || !formData.adminPassword.trim()) {
        toast.error('Admin username, email, and password are required');
        return;
      }
      if (formData.adminPassword.trim().length < 4) {
        toast.error('Admin password must be at least 4 characters');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        companyName: formData.companyName.trim(),
        phone: formData.phone.trim(),
        gstNumber: formData.gstNumber.trim(),
        address: formData.address.trim(),
        openingBalance: parseFloat(formData.openingBalance) || 0,
        openingFine: parseFloat(formData.openingFine) || 0,
        openingFine9999: parseFloat(formData.openingFine9999) || 0,
        isActive: formData.isActive,
        adminUsername: formData.adminUsername.trim(),
        adminEmail: formData.adminEmail.trim().toLowerCase(),
        adminMobile: formData.adminMobile.trim(),
      };
      if (formData.adminPassword.trim()) {
        payload.adminPassword = formData.adminPassword.trim();
      }

      if (isEdit) {
        await companyService.updateCompany(editingId, payload);
        toast.success('Company updated successfully');
      } else {
        await companyService.createCompany(payload);
        toast.success('Company & Admin created successfully');
      }
      handleCloseModal();
      fetchCompanies();
      window.dispatchEvent(new CustomEvent('companies:updated'));
    } catch (error) {
      console.error('Error saving company:', error);
      toast.error(error?.response?.data?.message || 'Failed to save company');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id) => {
    setDeletingId(id);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    try {
      await companyService.deleteCompany(deletingId);
      toast.success('Company deleted successfully');
      setDeleteConfirmOpen(false);
      setDeletingId(null);
      fetchCompanies();
      window.dispatchEvent(new CustomEvent('companies:updated'));
    } catch (error) {
      console.error('Error deleting company:', error);
      toast.error(error?.response?.data?.message || 'Failed to delete company');
    }
  };

  const handleSwitchCompany = (company) => {
    switchCompany(company._id, company.companyName);
    toast.success(`Switched to ${company.companyName}`);
    navigate('/dashboard');
    window.location.reload();
  };

  return (
    <Container maxWidth="xl" sx={{ mt: { xs: 1, md: 2 }, mb: 2, px: { xs: 1, sm: 2, md: 3 } }}>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 1.5, mb: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, fontSize: { xs: '1.35rem', sm: '1.85rem', md: '2rem' }, color: 'text.primary' }}>
            Company Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Super Admin — Create & manage separate companies with isolated data and admin logins
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenModal}
          sx={{ background: gradients.primary, fontWeight: 600, whiteSpace: 'nowrap', width: { xs: '100%', sm: 'auto' } }}
        >
          Create Company
        </Button>
      </Box>

      <Card sx={{ borderRadius: 2, boxShadow: 3 }}>
        <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
          {isTabletOrBelow ? (
            <Stack spacing={1.5}>
              {loading ? (
                <Box sx={{ py: 4, textAlign: 'center' }}>Loading...</Box>
              ) : companies.length === 0 ? (
                <Box sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}>No companies found</Box>
              ) : (
                companies.map((company, index) => {
                  const isCurrent = String(activeCompanyId) === String(company._id);
                  return (
                    <Card key={company._id} variant="outlined" sx={{ borderRadius: 2, borderColor: isCurrent ? 'primary.main' : 'divider' }}>
                      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                          <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
                              <BusinessIcon sx={{ fontSize: 18, color: '#6366f1' }} />
                              <Typography variant="subtitle1" fontWeight={700} sx={{ wordBreak: 'break-word' }}>
                                #{(page - 1) * limit + index + 1} · {company.companyName}
                              </Typography>
                              {isCurrent && <Chip label="Active" size="small" color="primary" sx={{ height: 20 }} />}
                            </Stack>
                            {company.phone && (
                              <Typography variant="caption" color="text.secondary" display="block">
                                Phone: {company.phone}
                              </Typography>
                            )}
                          </Box>
                          <Chip
                            label={company.isActive !== false ? 'Active' : 'Inactive'}
                            size="small"
                            color={company.isActive !== false ? 'success' : 'default'}
                          />
                        </Box>

                        <Divider sx={{ my: 1 }} />

                        <Grid container spacing={1}>
                          <Grid size={{ xs: 12 }}>
                            <Typography variant="caption" color="text.secondary" display="block">Admin Account</Typography>
                            <Typography variant="body2" fontWeight={600}>
                              {company.adminUserId?.username || '-'} ({company.adminUserId?.email || company.email || '-'})
                            </Typography>
                          </Grid>
                          <Grid size={{ xs: 6 }}>
                            <Typography variant="caption" color="text.secondary" display="block">Opening Balance</Typography>
                            <Typography variant="body2" fontWeight={600}>
                              ₹{Math.trunc(company.openingBalance || 0).toLocaleString('en-IN')}
                            </Typography>
                          </Grid>
                          <Grid size={{ xs: 6 }}>
                            <Typography variant="caption" color="text.secondary" display="block">Opening Fine</Typography>
                            <Typography variant="body2" fontWeight={600}>
                              {Math.trunc(company.openingFine || 0).toLocaleString('en-IN')}g
                            </Typography>
                          </Grid>
                        </Grid>

                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1.25, pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}>
                          <Button
                            size="small"
                            variant={isCurrent ? 'outlined' : 'contained'}
                            startIcon={<SwitchIcon />}
                            onClick={() => handleSwitchCompany(company)}
                            disabled={isCurrent}
                          >
                            {isCurrent ? 'Selected' : 'Open Company'}
                          </Button>
                          <Box>
                            <IconButton size="small" onClick={() => handleEdit(company)} sx={{ color: '#6366f1' }}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton size="small" onClick={() => handleDelete(company._id)} sx={{ color: '#ef4444' }}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </Stack>
          ) : (
            <TableContainer component={Paper} elevation={0} sx={{ overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 820 }}>
                <TableHead>
                  <TableRow sx={{ background: gradients.primary }}>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Sr No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Company Name</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Admin Username</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Admin Email</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, textAlign: 'right' }}>Opening Balance</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, textAlign: 'right' }}>Opening Fine</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Status</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 600, textAlign: 'center' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} sx={{ textAlign: 'center', py: 4 }}>Loading...</TableCell>
                    </TableRow>
                  ) : companies.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                        No companies found
                      </TableCell>
                    </TableRow>
                  ) : (
                    companies.map((company, index) => {
                      const isCurrent = String(activeCompanyId) === String(company._id);
                      return (
                        <TableRow key={company._id} hover sx={{ '&:nth-of-type(odd)': { background: 'rgba(0, 0, 0, 0.02)' } }}>
                          <TableCell sx={{ fontWeight: 600 }}>{(page - 1) * limit + index + 1}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <BusinessIcon sx={{ fontSize: 16, color: '#6366f1' }} />
                              <Box>
                                <Stack direction="row" spacing={0.75} alignItems="center">
                                  <span>{company.companyName}</span>
                                  {isCurrent && <Chip label="Active" size="small" color="primary" sx={{ height: 18, fontSize: '0.68rem' }} />}
                                </Stack>
                                {company.phone && (
                                  <Typography variant="caption" color="text.secondary" display="block">
                                    {company.phone}
                                  </Typography>
                                )}
                              </Box>
                            </Stack>
                          </TableCell>
                          <TableCell sx={{ fontWeight: 500 }}>{company.adminUserId?.username || '-'}</TableCell>
                          <TableCell>{company.adminUserId?.email || company.email || '-'}</TableCell>
                          <TableCell sx={{ textAlign: 'right', fontWeight: 600 }}>
                            ₹{Math.trunc(company.openingBalance || 0).toLocaleString('en-IN')}
                          </TableCell>
                          <TableCell sx={{ textAlign: 'right', fontWeight: 600 }}>
                            {Math.trunc(company.openingFine || 0).toLocaleString('en-IN')}g
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={company.isActive !== false ? 'Active' : 'Inactive'}
                              size="small"
                              color={company.isActive !== false ? 'success' : 'default'}
                            />
                          </TableCell>
                          <TableCell sx={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <Tooltip title={isCurrent ? 'Currently Selected' : 'Switch to this company'}>
                              <span>
                                <IconButton
                                  size="small"
                                  onClick={() => handleSwitchCompany(company)}
                                  disabled={isCurrent}
                                  sx={{ color: '#10b981' }}
                                >
                                  <SwitchIcon fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                            <Tooltip title="Edit Company & Admin">
                              <IconButton size="small" onClick={() => handleEdit(company)} sx={{ color: '#6366f1' }}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete Company">
                              <IconButton size="small" onClick={() => handleDelete(company._id)} sx={{ color: '#ef4444' }}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
          {totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={(e, v) => setPage(v)}
                color="primary"
                size={isMobile ? 'small' : 'medium'}
              />
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Company + Admin Dialog */}
      <Dialog open={openModal} onClose={handleCloseModal} maxWidth="sm" fullWidth fullScreen={isMobile}>
        <DialogTitle sx={{ background: gradients.primary, color: '#fff', fontWeight: 700 }}>
          {isEdit ? 'Edit Company & Admin' : 'Create New Company'}
        </DialogTitle>
        <DialogContent sx={{ pt: '16px !important', pb: 1 }}>
          <Stack spacing={1.75}>
            <Stack direction="row" spacing={1} alignItems="center">
              <BusinessIcon fontSize="small" color="primary" />
              <Typography variant="subtitle2" fontWeight={700} color="primary">
                Company Details
              </Typography>
            </Stack>

            <TextField
              label="Company Name"
              value={formData.companyName}
              onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
              required
              fullWidth
              size="small"
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                label="Company Phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                fullWidth
                size="small"
              />
              <TextField
                label="GST Number (Optional)"
                value={formData.gstNumber}
                onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                fullWidth
                size="small"
              />
            </Stack>
            <TextField
              label="Address (Optional)"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              fullWidth
              size="small"
              multiline
              rows={2}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                label="Opening Balance (₹)"
                type="number"
                value={formData.openingBalance}
                onChange={(e) => setFormData({ ...formData, openingBalance: e.target.value })}
                fullWidth
                size="small"
              />
              <TextField
                label="Opening Fine 999 (g)"
                type="number"
                value={formData.openingFine}
                onChange={(e) => setFormData({ ...formData, openingFine: e.target.value })}
                fullWidth
                size="small"
              />
              <TextField
                label="Opening Fine 9999 (g)"
                type="number"
                value={formData.openingFine9999}
                onChange={(e) => setFormData({ ...formData, openingFine9999: e.target.value })}
                fullWidth
                size="small"
              />
            </Stack>

            <Divider sx={{ my: 0.5 }} />

            <Stack direction="row" spacing={1} alignItems="center">
              <AdminIcon fontSize="small" color="primary" />
              <Typography variant="subtitle2" fontWeight={700} color="primary">
                Company Admin Login Credentials
              </Typography>
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                label="Admin Username"
                value={formData.adminUsername}
                onChange={(e) => setFormData({ ...formData, adminUsername: e.target.value })}
                required={!isEdit}
                fullWidth
                size="small"
              />
              <TextField
                label="Admin Mobile (Optional)"
                value={formData.adminMobile}
                onChange={(e) => setFormData({ ...formData, adminMobile: e.target.value })}
                fullWidth
                size="small"
              />
            </Stack>

            <TextField
              label="Admin Email"
              type="email"
              value={formData.adminEmail}
              onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
              required={!isEdit}
              fullWidth
              size="small"
            />

            <TextField
              label={isEdit ? 'New Admin Password (leave blank to keep unchanged)' : 'Admin Password'}
              type={showPassword ? 'text' : 'password'}
              value={formData.adminPassword}
              onChange={(e) => setFormData({ ...formData, adminPassword: e.target.value })}
              required={!isEdit}
              fullWidth
              size="small"
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setShowPassword(!showPassword)} edge="end">
                      {showPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Stack direction="row" spacing={1} alignItems="center">
              <Switch
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                size="small"
              />
              <Typography variant="body2">Company Active</Typography>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, pt: 1.5 }}>
          <Button onClick={handleCloseModal} sx={{ color: '#6366f1' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving} sx={{ background: gradients.primary, fontWeight: 600 }}>
            {saving ? 'Saving...' : (isEdit ? 'Update Company' : 'Create Company')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle sx={{ pb: 1 }}>Confirm Delete</DialogTitle>
        <DialogContent sx={{ pb: 1 }}>
          Are you sure you want to deactivate and delete this company? Its users will no longer be able to log in.
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, pt: 1 }}>
          <Button onClick={() => setDeleteConfirmOpen(false)} sx={{ color: '#6366f1' }}>Cancel</Button>
          <Button variant="contained" onClick={handleConfirmDelete} sx={{ background: gradients.danger, fontWeight: 600 }}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default CompanyMaster;
