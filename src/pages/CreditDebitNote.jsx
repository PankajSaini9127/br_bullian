import React, { useState, useEffect } from 'react';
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
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Chip,
  Autocomplete,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Print as PrintIcon,
  Save as SaveIcon,
} from '@mui/icons-material';
import partyService from '../services/partyService';
import noteService from '../services/noteService';
import { gradients } from '../theme';

const CreditDebitNote = () => {
  const [noteType, setNoteType] = useState('credit'); // 'credit' or 'debit'
  const [notes, setNotes] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [parties, setParties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    partyName: '',
    partyId: '',
    noteDate: new Date().toISOString().split('T')[0],
    amount: '',
    fine: '',
    reason: '',
  });

  useEffect(() => {
    fetchParties();
  }, []);

  useEffect(() => {
    fetchNotes();
  }, [noteType]);

  const fetchParties = async () => {
    try {
      setLoading(true);
      const response = await partyService.getParties();
      const data = response?.data || response;
      setParties(data?.parties || []);
    } catch (error) {
      console.error('Error fetching parties:', error);
      toast.error('Failed to fetch parties');
    } finally {
      setLoading(false);
    }
  };

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const response = await noteService.getNotes({ noteType });
      const resData = response?.data || response;
      const notesList = resData?.data?.notes || resData?.notes || resData?.data || resData;
      setNotes(Array.isArray(notesList) ? notesList : []);
    } catch (error) {
      console.error('Error fetching notes:', error);
      toast.error('Failed to fetch notes');
      setNotes([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleOpenModal = () => {
    setModalOpen(true);
    setEditingNote(null);
    setFormData({
      partyName: '',
      partyId: '',
      noteDate: new Date().toISOString().split('T')[0],
      amount: '',
      fine: '',
      reason: '',
    });
  };

  const handleEditNote = (note) => {
    setEditingNote(note);
    const party = note.partyId || note.party;
    setFormData({
      partyName: party?.partyName || note.partyName || '',
      partyId: party?._id || note.partyId || '',
      noteDate: note.date ? note.date.split('T')[0] : note.noteDate || new Date().toISOString().split('T')[0],
      amount: note.amount !== undefined ? String(note.amount) : '',
      fine: note.fine !== undefined ? String(note.fine) : '',
      reason: note.reason || '',
    });
    setModalOpen(true);
  };

  const handlePartyChange = (event, newValue) => {
    setFormData({
      ...formData,
      partyName: newValue?.partyName || '',
      partyId: newValue?._id || '',
    });
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingNote(null);
    setFormData({
      partyName: '',
      partyId: '',
      noteDate: new Date().toISOString().split('T')[0],
      amount: '',
      fine: '',
      reason: '',
    });
  };

  const handleSaveNote = async () => {
    if (!formData.partyId) {
      toast.error('Please select a party');
      return;
    }

    if (!formData.amount && !formData.fine) {
      toast.error('Please fill either Amount or Fine');
      return;
    }

    const noteData = {
      noteType,
      date: formData.noteDate,
      partyId: formData.partyId,
      reason: formData.reason,
      amount: formData.amount ? parseFloat(formData.amount) : 0,
      fine: formData.fine ? parseFloat(formData.fine) : 0,
    };

    try {
      setSaving(true);
      if (editingNote) {
        await noteService.updateNote(editingNote._id || editingNote.id, noteData);
        toast.success('Note updated successfully');
      } else {
        await noteService.createNote(noteData);
        toast.success('Note added successfully');
      }
      handleCloseModal();
      fetchNotes();
    } catch (error) {
      console.error('Error saving note:', error);
      toast.error(error?.response?.data?.message || 'Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async (id) => {
    if (window.confirm('Are you sure you want to delete this note?')) {
      try {
        await noteService.deleteNote(id);
        toast.success('Note deleted successfully');
        fetchNotes();
      } catch (error) {
        console.error('Error deleting note:', error);
        toast.error('Failed to delete note');
      }
    }
  };

  const handlePrint = (note) => {
    const isCredit = noteType === 'credit';
    const saudaText = note.revertedSaudas && note.revertedSaudas.length > 0
      ? note.revertedSaudas.map(s => `${s.saudaNo || 'Sauda'} (${s.fine}g)`).join(', ')
      : '';

    let htmlContent = `
      <html>
        <head>
          <title>${isCredit ? 'Credit' : 'Debit'} Note - ${note.noteNo || '-'}</title>
          <style>
            body { font-family: Arial, sans-serif; font-size: 12px; padding: 20px; color: #111; }
            .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; }
            .header h1 { margin: 0 0 5px 0; font-size: 20px; letter-spacing: 1px; }
            .header h2 { margin: 0; font-size: 14px; color: ${isCredit ? '#047857' : '#b91c1c'}; }
            .info-table { width: 100%; margin-bottom: 20px; }
            .info-table td { padding: 4px 0; vertical-align: top; }
            .info-table td.label { width: 120px; font-weight: bold; color: #555; }
            table.data-table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            table.data-table th, table.data-table td { border: 1px solid #ccc; padding: 8px 10px; text-align: left; }
            table.data-table th { background: #f3f4f6; font-weight: bold; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .footer { margin-top: 30px; display: flex; justify-content: space-between; align-items: flex-end; }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>BR JEWELLERS</h1>
            <h2>${isCredit ? 'CREDIT NOTE' : 'DEBIT NOTE'}</h2>
          </div>

          <table class="info-table">
            <tr>
              <td class="label">Note No:</td>
              <td><strong>${note.noteNo || '-'}</strong></td>
              <td class="label">Date:</td>
              <td><strong>${note.date ? new Date(note.date).toLocaleDateString('en-GB') : (note.noteDate || '-')}</strong></td>
            </tr>
            <tr>
              <td class="label">Party Name:</td>
              <td colspan="3"><strong>${note.partyId?.partyName || note.partyName || note.party?.partyName || '-'}</strong></td>
            </tr>
            ${note.reason ? `
            <tr>
              <td class="label">Reason / Remark:</td>
              <td colspan="3">${note.reason}</td>
            </tr>` : ''}
            ${note.revertedInvoiceNo ? `
            <tr>
              <td class="label">Reverted Invoice:</td>
              <td colspan="3">${note.revertedInvoiceNo} ${saudaText ? `(${saudaText})` : ''}</td>
            </tr>` : ''}
          </table>

          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 40px;" class="text-center">Sr</th>
                <th>Description</th>
                <th class="text-right">Amount (₹)</th>
                <th class="text-right">Fine Weight (g)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="text-center">1</td>
                <td>
                  ${note.reason || (isCredit ? 'Credit Note Adjustment' : 'Debit Note Adjustment')}
                  ${note.revertedInvoiceNo ? `<br/><small style="color: #666;">Reverted from Inv: ${note.revertedInvoiceNo}</small>` : ''}
                </td>
                <td class="text-right">
                  ${note.amount ? `₹${parseFloat(note.amount).toLocaleString('en-IN')}` : '-'}
                  ${note.amount ? `<br/><small style="color: #666;">(${isCredit ? 'Credit' : 'Debit'} Payment)</small>` : ''}
                </td>
                <td class="text-right">
                  ${note.fine ? `${parseFloat(note.fine).toFixed(2)} g` : '-'}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr style="font-weight: bold; background: #f9fafb;">
                <td colspan="2" class="text-right">Total:</td>
                <td class="text-right">${note.amount ? `₹${parseFloat(note.amount).toLocaleString('en-IN')}` : '-'}</td>
                <td class="text-right">${note.fine ? `${parseFloat(note.fine).toFixed(2)} g` : '-'}</td>
              </tr>
            </tfoot>
          </table>

          <div class="footer">
            <div style="font-size: 10px; color: #777;">
              Printed on ${new Date().toLocaleString('en-GB')}
            </div>
            <div style="text-align: right;">
              <br/><br/>
              _______________________<br/>
              Authorized Signature
            </div>
          </div>
        </body>
      </html>
    `;

    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'absolute';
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
    }, 1000);
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          {noteType === 'credit' ? 'Credit Notes' : 'Debit Notes'}
        </Typography>
        <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
          <Button
            variant={noteType === 'credit' ? 'contained' : 'outlined'}
            onClick={() => setNoteType('credit')}
            sx={{
              flexGrow: 1,
              ...(noteType === 'credit' && {
                background: gradients.success,
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                '&:hover': { background: gradients.successHover },
              }),
            }}
          >
            Credit Notes
          </Button>
          <Button
            variant={noteType === 'debit' ? 'contained' : 'outlined'}
            onClick={() => setNoteType('debit')}
            sx={{
              flexGrow: 1,
              ...(noteType === 'debit' && {
                background: gradients.danger,
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.4)',
                '&:hover': { background: gradients.dangerHover },
              }),
            }}
          >
            Debit Notes
          </Button>
        </Stack>
      </Box>

      <Card>
        <CardContent>
          <Box sx={{ mb: 2, display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleOpenModal}
              sx={{
                background: noteType === 'credit' ? gradients.success : gradients.danger,
                boxShadow: noteType === 'credit' ? '0 4px 12px rgba(16, 185, 129, 0.4)' : '0 4px 12px rgba(239, 68, 68, 0.4)',
                '&:hover': { background: noteType === 'credit' ? gradients.successHover : gradients.dangerHover },
              }}
            >
              Add {noteType === 'credit' ? 'Credit' : 'Debit'} Note
            </Button>
          </Box>

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow sx={{ background: noteType === 'credit' ? gradients.success : gradients.danger }}>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Note No</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Date</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Party Name</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Reason</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Amount (&#8377;)</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Fine (g)</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Reverted Sauda / Invoice</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 600 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {notes
                  .map((note) => (
                    <TableRow key={note._id || note.id} hover>
                      <TableCell><strong>{note.noteNo || note._id?.slice(-6) || note.id}</strong></TableCell>
                      <TableCell>{note.date ? new Date(note.date).toLocaleDateString('en-GB') : note.noteDate}</TableCell>
                      <TableCell>{note.partyId?.partyName || note.partyName || note.party?.partyName || '-'}</TableCell>
                      <TableCell>{note.reason || '-'}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {note.amount ? (
                          <Box>
                            <div>&#8377;{parseFloat(note.amount).toLocaleString('en-IN')}</div>
                            <Chip
                              label={noteType === 'debit' ? 'Debit' : 'Credit'}
                              size="small"
                              color={noteType === 'debit' ? 'error' : 'success'}
                              sx={{ fontSize: '10px', height: '18px', mt: 0.5 }}
                            />
                          </Box>
                        ) : '-'}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {note.fine ? `${parseFloat(note.fine).toFixed(2)} g` : '-'}
                      </TableCell>
                      <TableCell>
                        {note.revertedInvoiceNo || (note.revertedSaudas && note.revertedSaudas.length > 0) ? (
                          <Box sx={{ fontSize: '12px' }}>
                            {note.revertedInvoiceNo && (
                              <div style={{ fontWeight: 600, color: '#374151' }}>
                                Inv: {note.revertedInvoiceNo}
                              </div>
                            )}
                            {note.revertedSaudas && note.revertedSaudas.length > 0 && (
                              <div style={{ color: '#6b7280' }}>
                                {note.revertedSaudas.map(s => `${s.saudaNo || 'Sauda'} (${s.fine}g)`).join(', ')}
                              </div>
                            )}
                          </Box>
                        ) : (
                          <Typography variant="caption" color="text.secondary">-</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1}>
                          <IconButton
                            size="small"
                            onClick={() => handleEditNote(note)}
                            color="primary"
                          >
                            <EditIcon />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() => handlePrint(note)}
                            color="secondary"
                          >
                            <PrintIcon />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() => handleDeleteNote(note._id || note.id)}
                            color="error"
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                {notes.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">
                        No {noteType === 'credit' ? 'credit' : 'debit'} notes found
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Dialog open={modalOpen} onClose={handleCloseModal} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingNote ? 'Edit' : 'Add'} {noteType === 'credit' ? 'Credit' : 'Debit'} Note
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <Box sx={{ width: { xs: '100%', md: '50%' } }}>
                <Autocomplete
                  loading={loading}
                  fullWidth
                  options={parties}
                  getOptionLabel={(option) => option.partyName || ''}
                  isOptionEqualToValue={(option, value) => option?._id === value?._id}
                  value={parties.find((p) => p._id === formData.partyId) || null}
                  onChange={handlePartyChange}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Party Name"
                      required
                    />
                  )}
                />
              </Box>
              <Box sx={{ width: { xs: '100%', md: '50%' } }}>
                <TextField
                  fullWidth
                  label="Date"
                  type="date"
                  name="noteDate"
                  value={formData.noteDate}
                  onChange={handleInputChange}
                  InputLabelProps={{ shrink: true }}
                  required
                />
              </Box>
            </Stack>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <TextField
                fullWidth
                label="Amount (₹)"
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleInputChange}
                helperText={formData.amount ? `Party account me ${noteType === 'debit' ? 'Debit (Incoming)' : 'Credit (Outgoing)'} payment record hoga` : 'Rupee amount / payment'}
                onInput={(e) => {
                  e.target.value = e.target.value.replace(/[^0-9.]/g, '');
                }}
              />
              <TextField
                fullWidth
                label="Fine (g)"
                type="number"
                name="fine"
                value={formData.fine}
                onChange={handleInputChange}
                helperText={formData.fine ? 'Party ke latest invoice ke saude se revert ho jayega' : 'Pure metal fine (g)'}
                onInput={(e) => {
                  e.target.value = e.target.value.replace(/[^0-9.]/g, '');
                }}
              />
            </Stack>
            <TextField
              fullWidth
              label="Reason / Remark"
              name="reason"
              value={formData.reason}
              onChange={handleInputChange}
              multiline
              rows={3}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseModal}>Cancel</Button>
          <Button onClick={handleSaveNote} variant="contained" startIcon={<SaveIcon />} disabled={saving}
            sx={{
              background: noteType === 'credit' ? gradients.success : gradients.danger,
              '&:hover': { background: noteType === 'credit' ? gradients.successHover : gradients.dangerHover },
            }}
          >
            {saving ? 'Saving...' : editingNote ? 'Update' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default CreditDebitNote;
