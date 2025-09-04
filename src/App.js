import React, { useState, useEffect } from 'react';
import { 
  Container, 
  CssBaseline, 
  ThemeProvider, 
  createTheme, 
  Box, 
  Typography,
  Snackbar,
  Alert,
  CircularProgress
} from '@mui/material';
import { teal, deepPurple } from '@mui/material/colors';
import { logger } from './middleware/loggingMiddleware';
import UrlForm from './components/UrlForm';
import UrlList from './components/UrlList';

// Create a theme instance
const theme = createTheme({
  palette: {
    primary: {
      main: teal[500],
      light: teal[300],
      dark: teal[700],
    },
    secondary: {
      main: deepPurple[500],
      light: deepPurple[300],
      dark: deepPurple[700],
    },
    background: {
      default: '#f5f5f5',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 500,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          padding: '8px 16px',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 4px 20px 0 rgba(0,0,0,0.05)',
        },
      },
    },
  },
});

// Generate a random short code
const generateShortCode = (length = 6) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Check if a short code is unique
const isShortCodeUnique = (code, existingUrls) => {
  return !existingUrls.some(url => url.shortCode === code);
};

function App() {
  const [urls, setUrls] = useState([]);
  const [expandedUrls, setExpandedUrls] = useState({});
  const [copiedUrlId, setCopiedUrlId] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success',
  });
  const [isLoading, setIsLoading] = useState(false);

  // Load saved URLs from localStorage on initial render
  useEffect(() => {
    try {
      const savedUrls = localStorage.getItem('shortenedUrls');
      if (savedUrls) {
        setUrls(JSON.parse(savedUrls));
      }
      logger.info('Loaded saved URLs from localStorage');
    } catch (error) {
      logger.error('Failed to load URLs from localStorage', error);
    }
  }, []);

  // Save URLs to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('shortenedUrls', JSON.stringify(urls));
      logger.debug('Saved URLs to localStorage', { count: urls.length });
    } catch (error) {
      logger.error('Failed to save URLs to localStorage', error);
    }
  }, [urls]);

  // Handle URL form submission
  const handleUrlSubmit = async (submittedUrls) => {
    setIsLoading(true);
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newUrls = submittedUrls.map(urlData => {
        // Generate a unique short code
        let shortCode = urlData.shortCode || generateShortCode();
        let attempts = 0;
        const MAX_ATTEMPTS = 5;
        
        // Ensure short code is unique
        while (!isShortCodeUnique(shortCode, urls) && attempts < MAX_ATTEMPTS) {
          shortCode = generateShortCode();
          attempts++;
        }
        
        if (attempts >= MAX_ATTEMPTS) {
          throw new Error('Failed to generate a unique short code after multiple attempts');
        }
        
        const baseUrl = window.location.origin;
        const shortUrl = `${baseUrl}/${shortCode}`;
        const now = new Date();
        const expiresAt = new Date(now.getTime() + (urlData.validity * 60 * 1000));
        
        return {
          id: `url-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          longUrl: urlData.longUrl,
          shortUrl,
          shortCode,
          createdAt: now.toISOString(),
          expiresAt: expiresAt.toISOString(),
          clicks: 0,
          analytics: [],
        };
      });
      
      // Add new URLs to the beginning of the list
      setUrls(prevUrls => [...newUrls, ...prevUrls]);
      
      // Show success message
      setSnackbar({
        open: true,
        message: `Successfully shortened ${newUrls.length} URL${newUrls.length > 1 ? 's' : ''}`,
        severity: 'success',
      });
      
      logger.info('URLs shortened successfully', { count: newUrls.length });
      
    } catch (error) {
      logger.error('Error shortening URLs', error);
      setSnackbar({
        open: true,
        message: 'Failed to shorten URLs. Please try again.',
        severity: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle URL click (simulated)
  const handleUrlClick = (url) => {
    // In a real app, this would be handled by the server when the short URL is accessed
    const updatedUrls = urls.map(u => {
      if (u.id === url.id) {
        const clickData = {
          timestamp: new Date().toISOString(),
          referrer: document.referrer || 'direct',
          location: 'Unknown', // In a real app, this would come from a geolocation service
          device: navigator.userAgent,
        };
        
        logger.urlAccessed(url.shortUrl, document.referrer, { clickData });
        
        return {
          ...u,
          clicks: (u.clicks || 0) + 1,
          analytics: [...(u.analytics || []), clickData],
        };
      }
      return u;
    });
    
    setUrls(updatedUrls);
  };

  // Handle copying URL to clipboard
  const handleCopyUrl = (urlId) => {
    setCopiedUrlId(urlId);
    setTimeout(() => setCopiedUrlId(null), 2000);
    
    setSnackbar({
      open: true,
      message: 'URL copied to clipboard!',
      severity: 'info',
    });
  };

  // Toggle expanded state for URL details
  const handleToggleExpand = (urlId) => {
    setExpandedUrls(prev => ({
      ...prev,
      [urlId]: !prev[urlId]
    }));
  };

  // Close snackbar
  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          minHeight: '100vh',
          bgcolor: 'background.default',
          py: 4,
        }}
      >
        <Container maxWidth="lg">
          <Box sx={{ mb: 4, textAlign: 'center' }}>
            <Typography 
              variant="h3" 
              component="h1" 
              sx={{ 
                fontWeight: 700, 
                mb: 1,
                background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              URL Shortener
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              Shorten, share, and track your links
            </Typography>
          </Box>

          <Box sx={{ mb: 4 }}>
            <UrlForm onUrlSubmit={handleUrlSubmit} />
          </Box>

          {isLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
              <CircularProgress />
            </Box>
          )}

          <Box sx={{ mb: 4 }}>
            <Typography variant="h5" component="h2" sx={{ mb: 2, fontWeight: 600 }}>
              Your Shortened URLs
            </Typography>
            <UrlList 
              urls={urls} 
              onCopy={handleCopyUrl} 
              onExpand={handleToggleExpand}
              expandedUrls={expandedUrls}
            />
          </Box>
        </Container>

        <Snackbar
          open={snackbar.open}
          autoHideDuration={4000}
          onClose={handleCloseSnackbar}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert 
            onClose={handleCloseSnackbar} 
            severity={snackbar.severity}
            variant="filled"
            sx={{ width: '100%' }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </ThemeProvider>
  );
}

export default App;
