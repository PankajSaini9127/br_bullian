import React, { useState, useEffect } from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  AppBar,
  Toolbar,
  Typography,
  Box,
  IconButton,
  useMediaQuery,
  useTheme,
  Collapse,
  Select,
  MenuItem,
  FormControl,
} from '@mui/material';
import {
  Menu as MenuIcon,
  People as PeopleIcon,
  TrendingUp as TrendingUpIcon,
  Dashboard as DashboardIcon,
  Settings as SettingsIcon,
  Receipt as ReceiptIcon,
  Logout as LogoutIcon,
  ShoppingCart as ShoppingCartIcon,
  Inventory as InventoryIcon,
  Assessment as ReportsIcon,
  ExpandLess as ExpandLessIcon,
  ExpandMore as ExpandMoreIcon,
  Book as BookIcon,
  AccountBalance as AccountBalanceIcon,
  Work as WorkIcon,
  NoteAdd as NoteAddIcon,
  LocalShipping as LocalShippingIcon,
  DarkMode as DarkModeIcon,
  LightMode as LightModeIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  FactCheck as FactCheckIcon,
  SwapHoriz as SwapHorizIcon,
  SyncAlt as SyncAltIcon,
  AccountBalanceWallet as WalletIcon,
  Summarize as SummarizeIcon,
  WorkspacePremium as GoldIcon,
  Bluetooth as BluetoothIcon,
  BluetoothConnected as BluetoothConnectedIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import companyService from '../services/companyService';
import BluetoothPrinterDialog from './BluetoothPrinterDialog';
import { subscribeBluetoothStatus } from '../utils/bluetoothPrinter';
import { gradients } from '../theme';

const drawerWidth = 240;

const menuItems = [
  { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
  { text: 'Party List', icon: <PeopleIcon />, path: '/party-list' },
  { text: 'Outstanding', icon: <WalletIcon />, path: '/outstanding' },
  { text: 'Sauda', icon: <TrendingUpIcon />, path: '/sauda' },
  { text: 'Pagga List', icon: <InventoryIcon />, path: '/pagga-list' },
  { text: 'Case Book', icon: <AccountBalanceIcon />, path: '/case-book' },
  { text: 'Case', icon: <WorkIcon />, path: '/case' },
  { text: 'Credit/Debit Note', icon: <NoteAddIcon />, path: '/credit-debit-note' },
  { text: 'Stock Verification', icon: <FactCheckIcon />, path: '/stock-verification' },
  { text: 'Metal Palta', icon: <SwapHorizIcon />, path: '/metal-palta' },
];

const goldMenuItems = [
  { text: 'Gold Sauda', icon: <TrendingUpIcon />, path: '/gold/sauda' },
  { text: 'Gold Purchase (आवक)', icon: <ReceiptIcon />, path: '/gold/purchase' },
  { text: 'Gold Sale (जावक)', icon: <ShoppingCartIcon />, path: '/gold/sale' },
  { text: 'Gold Palta (पल्टाई)', icon: <SwapHorizIcon />, path: '/gold/palta' },
  { text: 'Gold Stock (स्टॉक)', icon: <InventoryIcon />, path: '/gold/stock' },
];

const kachiDeliveryMenuItems = [
  { text: 'Purchase Invoice', icon: <ReceiptIcon />, path: '/invoice' },
  { text: 'Sales Invoice', icon: <ShoppingCartIcon />, path: '/sales-invoice' },
];

const pakkiDeliveryMenuItems = [
  { text: 'Chorsa 999 Delivery', icon: <SyncAltIcon />, path: '/pakki-999/chorsa' },
  { text: 'Bank 9999 Delivery', icon: <SyncAltIcon />, path: '/pakki-999/bank' },
];

const deliveryMenuItems = [
  { text: 'Purchase Invoice', icon: <ReceiptIcon />, path: '/invoice' },
  { text: 'Sales Invoice', icon: <ShoppingCartIcon />, path: '/sales-invoice' },
];

const reportsMenuItems = [
  { text: 'Party Wise Report', icon: <SummarizeIcon />, path: '/party-wise-report' },
  { text: 'Party Ledger', icon: <BookIcon />, path: '/party-ledger' },
  { text: 'Kachi/Exchange Reports', icon: <ReportsIcon />, path: '/reports' },
];

const NavBar = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [kachiDeliveryOpen, setKachiDeliveryOpen] = useState(false);
  const [pakkiDeliveryOpen, setPakkiDeliveryOpen] = useState(false);
  const [goldOpen, setGoldOpen] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, user, activeCompanyId, activeCompanyName, switchCompany } = useAuth();
  const { mode, toggleMode, modeColors: mc } = useThemeMode();
  const isSuperAdmin = user?.role === 'super_admin';
  const [companies, setCompanies] = useState([]);
  const [btDialogOpen, setBtDialogOpen] = useState(false);
  const [btConnected, setBtConnected] = useState(false);

  useEffect(() => {
    return subscribeBluetoothStatus((s) => setBtConnected(Boolean(s.connected || s.mode === 'rawbt')));
  }, []);

  useEffect(() => {
    if (!isSuperAdmin) return;
    const loadCompanies = async () => {
      try {
        const res = await companyService.getCompanies({ limit: 100 });
        const list = res?.data?.data?.companies || [];
        setCompanies(list);
        if (!activeCompanyId && list.length > 0) {
          switchCompany(list[0]._id, list[0].companyName);
        }
      } catch (err) {
        console.error('Failed to fetch companies for switcher:', err);
      }
    };
    loadCompanies();
    window.addEventListener('companies:updated', loadCompanies);
    return () => window.removeEventListener('companies:updated', loadCompanies);
  }, [isSuperAdmin, activeCompanyId, switchCompany]);

  const displayCompanyName = activeCompanyName || user?.companyName || 'BR Jewellers';

  const handleCompanyChange = (event) => {
    const newId = event.target.value;
    const found = companies.find((c) => String(c._id) === String(newId));
    if (found) {
      switchCompany(found._id, found.companyName);
      window.location.reload();
    }
  };

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleNavigation = (path) => {
    navigate(path);
    if (isMobile) {
      setMobileOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleProfile = () => {
    navigate('/profile');
  };

  const drawer = (
    <div>
      <Toolbar sx={{ background: mode === 'dark' ? 'rgba(255, 255, 255, 0.03)' : gradients.primary, borderBottom: mode === 'dark' ? '1px solid rgba(255, 255, 255, 0.06)' : 'none' }}>
        <Typography variant="h6" noWrap component="div" sx={{ color: '#fff', fontWeight: 700 }}>
          {displayCompanyName}
        </Typography>
      </Toolbar>
      <List sx={{ mt: 2 }}>
        {isSuperAdmin && (
          <ListItem disablePadding>
            <ListItemButton
              onClick={() => handleNavigation('/companies')}
              selected={location.pathname === '/companies'}
              sx={{
                '&.Mui-selected': {
                  background: mode === 'dark' ? 'rgba(99, 102, 241, 0.15)' : gradients.primary,
                  backdropFilter: mode === 'dark' ? 'blur(8px)' : 'none',
                  '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                    color: mode === 'dark' ? '#818cf8' : '#fff',
                  },
                },
                '&:hover': {
                  background: mode === 'dark' ? 'rgba(99, 102, 241, 0.08)' : gradients.primaryLight,
                  '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                    color: mode === 'dark' ? '#818cf8' : '#fff',
                  },
                },
                mx: 1,
                borderRadius: 2,
                mb: 1,
              }}
            >
              <ListItemIcon sx={{ color: mc.iconColor }}><BusinessIcon /></ListItemIcon>
              <ListItemText primary="Companies" sx={{ color: mc.text.listItem, fontWeight: 600 }} />
            </ListItemButton>
          </ListItem>
        )}
        {menuItems.slice(0, 2).map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              onClick={() => handleNavigation(item.path)}
              selected={location.pathname === item.path}
              sx={{
                '&.Mui-selected': {
                  background: mode === 'dark' ? 'rgba(99, 102, 241, 0.15)' : gradients.primary,
                  backdropFilter: mode === 'dark' ? 'blur(8px)' : 'none',
                  '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                    color: mode === 'dark' ? '#818cf8' : '#fff',
                  },
                },
                '&:hover': {
                  background: mode === 'dark' ? 'rgba(99, 102, 241, 0.08)' : gradients.primaryLight,
                  '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                    color: mode === 'dark' ? '#818cf8' : '#fff',
                  },
                },
                mx: 1,
                borderRadius: 2,
                mb: 1,
              }}
            >
              <ListItemIcon sx={{ color: mc.iconColor }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} sx={{ color: mc.text.listItem, fontWeight: 500 }} />
            </ListItemButton>
          </ListItem>
        ))}
        {/* Kachi Delivery Dropdown */}
        <ListItem disablePadding>
          <ListItemButton
            onClick={() => setKachiDeliveryOpen(!kachiDeliveryOpen)}
            sx={{
              '&:hover': {
                background: mode === 'dark' ? 'rgba(99, 102, 241, 0.08)' : gradients.primaryLight,
                '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                  color: mode === 'dark' ? '#818cf8' : '#fff',
                },
              },
              mx: 1,
              borderRadius: 2,
              mb: 1,
            }}
          >
            <ListItemIcon sx={{ color: mc.iconColor }}>
              <LocalShippingIcon />
            </ListItemIcon>
            <ListItemText primary="Kachi Delivery" sx={{ color: mc.text.listItem, fontWeight: 500 }} />
            {kachiDeliveryOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </ListItemButton>
        </ListItem>
        <Collapse in={kachiDeliveryOpen} timeout="auto" unmountOnExit>
          <List component="div" disablePadding>
            {kachiDeliveryMenuItems.map((item) => (
              <ListItem key={item.text} disablePadding>
                <ListItemButton
                  onClick={() => handleNavigation(item.path)}
                  selected={location.pathname === item.path}
                  sx={{
                    '&.Mui-selected': {
                      background: mode === 'dark' ? 'rgba(99, 102, 241, 0.15)' : gradients.primary,
                      backdropFilter: mode === 'dark' ? 'blur(8px)' : 'none',
                      '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                        color: mode === 'dark' ? '#818cf8' : '#fff',
                      },
                    },
                    '&:hover': {
                      background: mode === 'dark' ? 'rgba(99, 102, 241, 0.08)' : gradients.primaryLight,
                      '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                        color: mode === 'dark' ? '#818cf8' : '#fff',
                      },
                    },
                    pl: 4,
                    mx: 1,
                    borderRadius: 2,
                    mb: 1,
                  }}
                >
                  <ListItemIcon sx={{ color: mc.iconColor }}>{item.icon}</ListItemIcon>
                  <ListItemText primary={item.text} sx={{ color: mc.text.listItem, fontWeight: 500 }} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Collapse>

        {/* Pakki Delivery Dropdown */}
        <ListItem disablePadding>
          <ListItemButton
            onClick={() => setPakkiDeliveryOpen(!pakkiDeliveryOpen)}
            sx={{
              '&:hover': {
                background: mode === 'dark' ? 'rgba(99, 102, 241, 0.08)' : gradients.primaryLight,
                '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                  color: mode === 'dark' ? '#818cf8' : '#fff',
                },
              },
              mx: 1,
              borderRadius: 2,
              mb: 1,
            }}
          >
            <ListItemIcon sx={{ color: mc.iconColor }}>
              <LocalShippingIcon />
            </ListItemIcon>
            <ListItemText primary="Pakki Delivery" sx={{ color: mc.text.listItem, fontWeight: 500 }} />
            {pakkiDeliveryOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </ListItemButton>
        </ListItem>
        <Collapse in={pakkiDeliveryOpen} timeout="auto" unmountOnExit>
          <List component="div" disablePadding>
            {pakkiDeliveryMenuItems.map((item) => (
              <ListItem key={item.text} disablePadding>
                <ListItemButton
                  onClick={() => handleNavigation(item.path)}
                  selected={location.pathname === item.path}
                  sx={{
                    '&.Mui-selected': {
                      background: mode === 'dark' ? 'rgba(99, 102, 241, 0.15)' : gradients.primary,
                      backdropFilter: mode === 'dark' ? 'blur(8px)' : 'none',
                      '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                        color: mode === 'dark' ? '#818cf8' : '#fff',
                      },
                    },
                    '&:hover': {
                      background: mode === 'dark' ? 'rgba(99, 102, 241, 0.08)' : gradients.primaryLight,
                      '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                        color: mode === 'dark' ? '#818cf8' : '#fff',
                      },
                    },
                    pl: 4,
                    mx: 1,
                    borderRadius: 2,
                    mb: 1,
                  }}
                >
                  <ListItemIcon sx={{ color: mc.iconColor }}>{item.icon}</ListItemIcon>
                  <ListItemText primary={item.text} sx={{ color: mc.text.listItem, fontWeight: 500 }} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Collapse>

        {/* Gold Management Dropdown */}
        <ListItem disablePadding>
          <ListItemButton
            onClick={() => setGoldOpen(!goldOpen)}
            sx={{
              background: location.pathname.startsWith('/gold')
                ? (mode === 'dark' ? 'rgba(217, 119, 6, 0.18)' : 'rgba(217, 119, 6, 0.1)')
                : 'transparent',
              '&:hover': {
                background: mode === 'dark' ? 'rgba(217, 119, 6, 0.22)' : 'rgba(217, 119, 6, 0.14)',
              },
              mx: 1,
              borderRadius: 2,
              mb: 1,
            }}
          >
            <ListItemIcon sx={{ color: '#d97706' }}>
              <GoldIcon />
            </ListItemIcon>
            <ListItemText
              primary="Gold (गोल्ड हिसाब)"
              sx={{
                color: location.pathname.startsWith('/gold') ? '#d97706' : mc.text.listItem,
                fontWeight: 600
              }}
            />
            {goldOpen ? <ExpandLessIcon sx={{ color: '#d97706' }} /> : <ExpandMoreIcon sx={{ color: '#d97706' }} />}
          </ListItemButton>
        </ListItem>
        <Collapse in={goldOpen} timeout="auto" unmountOnExit>
          <List component="div" disablePadding>
            {goldMenuItems.map((item) => (
              <ListItem key={item.text} disablePadding>
                <ListItemButton
                  onClick={() => handleNavigation(item.path)}
                  selected={location.pathname === item.path}
                  sx={{
                    '&.Mui-selected': {
                      background: mode === 'dark' ? 'rgba(217, 119, 6, 0.3)' : 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                      backdropFilter: mode === 'dark' ? 'blur(8px)' : 'none',
                      '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                        color: mode === 'dark' ? '#fbbf24' : '#fff',
                      },
                    },
                    '&:hover': {
                      background: mode === 'dark' ? 'rgba(217, 119, 6, 0.15)' : 'rgba(217, 119, 6, 0.08)',
                      '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                        color: mode === 'dark' ? '#fbbf24' : '#d97706',
                      },
                    },
                    pl: 4,
                    mx: 1,
                    borderRadius: 2,
                    mb: 1,
                  }}
                >
                  <ListItemIcon sx={{ color: location.pathname === item.path ? (mode === 'dark' ? '#fbbf24' : '#fff') : '#d97706' }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText primary={item.text} sx={{ color: mc.text.listItem, fontWeight: 500 }} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Collapse>

        {menuItems.slice(2).map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              onClick={() => handleNavigation(item.path)}
              selected={location.pathname === item.path}
              sx={{
                '&.Mui-selected': {
                  background: mode === 'dark' ? 'rgba(99, 102, 241, 0.15)' : gradients.primary,
                  backdropFilter: mode === 'dark' ? 'blur(8px)' : 'none',
                  '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                    color: mode === 'dark' ? '#818cf8' : '#fff',
                  },
                },
                '&:hover': {
                  background: mode === 'dark' ? 'rgba(99, 102, 241, 0.08)' : gradients.primaryLight,
                  '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                    color: mode === 'dark' ? '#818cf8' : '#fff',
                  },
                },
                mx: 1,
                borderRadius: 2,
                mb: 1,
              }}
            >
              <ListItemIcon sx={{ color: mc.iconColor }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} sx={{ color: mc.text.listItem, fontWeight: 500 }} />
            </ListItemButton>
          </ListItem>
        ))}
        <ListItem disablePadding>
          <ListItemButton
            onClick={() => setReportsOpen(!reportsOpen)}
            sx={{
              '&:hover': {
                background: mode === 'dark' ? 'rgba(99, 102, 241, 0.08)' : gradients.primaryLight,
                '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                  color: mode === 'dark' ? '#818cf8' : '#fff',
                },
              },
              mx: 1,
              borderRadius: 2,
              mb: 1,
            }}
          >
            <ListItemIcon sx={{ color: mc.iconColor }}>
              <ReportsIcon />
            </ListItemIcon>
            <ListItemText primary="Reports" sx={{ color: mc.text.listItem, fontWeight: 500 }} />
            {reportsOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </ListItemButton>
        </ListItem>
        <Collapse in={reportsOpen} timeout="auto" unmountOnExit>
          <List component="div" disablePadding>
            {reportsMenuItems.map((item) => (
              <ListItem key={item.text} disablePadding>
                <ListItemButton
                  onClick={() => handleNavigation(item.path)}
                  selected={location.pathname === item.path}
                  sx={{
                    '&.Mui-selected': {
                      background: mode === 'dark' ? 'rgba(99, 102, 241, 0.15)' : gradients.primary,
                      backdropFilter: mode === 'dark' ? 'blur(8px)' : 'none',
                      '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                    color: mode === 'dark' ? '#818cf8' : '#fff',
                  },
                },
                '&:hover': {
                  background: mode === 'dark' ? 'rgba(99, 102, 241, 0.08)' : gradients.primaryLight,
                  '& .MuiListItemIcon-root, & .MuiListItemText-root': {
                    color: mode === 'dark' ? '#818cf8' : '#fff',
                  },
                },
                pl: 4,
                mx: 1,
                borderRadius: 2,
                mb: 1,
              }}
                >
                  <ListItemIcon sx={{ color: mc.iconColor }}>{item.icon}</ListItemIcon>
                  <ListItemText primary={item.text} sx={{ color: mc.text.listItem, fontWeight: 500 }} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Collapse>
      </List>
    </div>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          background: mode === 'dark' ? 'rgba(15, 15, 26, 0.8)' : gradients.primary,
          backdropFilter: mode === 'dark' ? 'blur(12px)' : 'none',
          borderBottom: mode === 'dark' ? '1px solid rgba(255, 255, 255, 0.06)' : 'none',
          boxShadow: mode === 'dark' ? 'none' : '0 4px 20px rgba(99, 102, 241, 0.3)',
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, fontWeight: 600, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{displayCompanyName} Management</Box>
            <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>{displayCompanyName}</Box>
          </Typography>
          {isSuperAdmin && companies.length > 0 && (
            <FormControl size="small" sx={{ mr: 1, minWidth: { xs: 110, sm: 170 }, maxWidth: { xs: 140, sm: 220 } }}>
              <Select
                value={companies.some((c) => String(c._id) === String(activeCompanyId)) ? String(activeCompanyId) : ''}
                onChange={handleCompanyChange}
                displayEmpty
                sx={{
                  color: '#fff',
                  fontSize: { xs: '0.78rem', sm: '0.85rem' },
                  fontWeight: 600,
                  bgcolor: 'rgba(255,255,255,0.14)',
                  borderRadius: 1.5,
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' },
                  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.6)' },
                  '& .MuiSvgIcon-root': { color: '#fff' },
                  '& .MuiSelect-select': { py: 0.6, px: 1.25 },
                }}
              >
                {companies.map((c) => (
                  <MenuItem key={c._id} value={String(c._id)}>
                    {c.companyName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
          <IconButton
            color="inherit"
            onClick={() => setBtDialogOpen(true)}
            title="Xprinter Bluetooth Setup"
            sx={{
              color: btConnected ? '#86efac' : 'inherit',
              '&:hover': {
                background: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            {btConnected ? <BluetoothConnectedIcon /> : <BluetoothIcon />}
          </IconButton>
          <IconButton
            color="inherit"
            onClick={toggleMode}
            title={mode === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            sx={{
              '&:hover': {
                background: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
          </IconButton>
          <IconButton
            color="inherit"
            onClick={handleProfile}
            title="User Profile"
            sx={{
              '&:hover': {
                background: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            <PersonIcon />
          </IconButton>
          <IconButton
            color="inherit"
            onClick={handleLogout}
            title="Logout"
            sx={{
              '&:hover': {
                background: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            <LogoutIcon />
          </IconButton>
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: drawerWidth,
              background: mc.background.sidebar,
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          p: { xs: 0.75, sm: 1.5, md: 3 },
          width: { xs: '100%', md: `calc(100% - ${drawerWidth}px)` },
          mt: { xs: 7, sm: 8 },
          overflowX: 'hidden',
        }}
      >
        {children}
      </Box>
      <BluetoothPrinterDialog open={btDialogOpen} onClose={() => setBtDialogOpen(false)} />
    </Box>
  );
};

export default NavBar;
