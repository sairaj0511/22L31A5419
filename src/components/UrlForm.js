import React, { useState } from 'react';
import { 
  Box, 
  Button, 
  TextField, 
  Typography, 
  Paper, 
  Grid, 
  IconButton, 
  Tooltip,
  Collapse,
  Alert
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { logger } from '../middleware/loggingMiddleware';

const MAX_URLS = 5;
const DEFAULT_VALIDITY_MINUTES = 30;

const UrlForm = ({ onUrlSubmit }) => {
  const [urls, setUrls] = useState([{ longUrl: '', shortCode: '', validity: '' }]);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const validateUrl = (url) => {
    try {
      new URL(url);
      return true;
    } catch (e) {
      return false;
    }
  };

  const validateShortCode = (code) => {
    if (!code) return true; // Empty is valid, we'll generate one
    return /^[a-zA-Z0-9_-]+$/.test(code);
  };

  const validateForm = () => {
    const newErrors = {};
    let isValid = true;

    urls.forEach((url, index) => {
      if (!url.longUrl.trim()) {
        newErrors[`url-${index}`] = 'URL is required';
        isValid = false;
      } else if (!validateUrl(url.longUrl)) {
        newErrors[`url-${index}`] = 'Please enter a valid URL';
        isValid = false;
      }

      if (url.shortCode && !validateShortCode(url.shortCode)) {
        newErrors[`code-${index}`] = 'Only alphanumeric, hyphen, and underscore characters allowed';
        isValid = false;
      }

      if (url.validity && isNaN(parseInt(url.validity, 10))) {
        newErrors[`validity-${index}`] = 'Validity must be a number';
        isValid = false;
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  const handleInputChange = (index, field, value) => {
    const newUrls = [...urls];
    newUrls[index] = { ...newUrls[index], [field]: value };
    setUrls(newUrls);
    
    // Clear error for this field when user types
    if (errors[`${field}-${index}`]) {
      const newErrors = { ...errors };
      delete newErrors[`${field}-${index}`];
      setErrors(newErrors);
    }
  };

  const addUrlField = () => {
    if (urls.length < MAX_URLS) {
      setUrls([...urls, { longUrl: '', shortCode: '', validity: '' }]);
    }
  };

  const removeUrlField = (index) => {
    if (urls.length > 1) {
      const newUrls = urls.filter((_, i) => i !== index);
      setUrls(newUrls);
      
      // Clean up related errors
      const newErrors = { ...errors };
      Object.keys(newErrors).forEach(key => {
        if (key.endsWith(`-${index}`)) {
          delete newErrors[key];
        }
      });
      setErrors(newErrors);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitError('');
    
    if (!validateForm()) {
      logger.warn('Form validation failed', { errors });
      setSubmitError('Please fix the errors in the form');
      return;
    }

    try {
      // Process each URL
      const processedUrls = urls.map(url => ({
        longUrl: url.longUrl.trim(),
        shortCode: url.shortCode.trim() || undefined,
        validity: url.validity ? parseInt(url.validity, 10) : DEFAULT_VALIDITY_MINUTES
      }));

      // Log the submission
      logger.info('URLs submitted for shortening', { count: processedUrls.length });
      
      // Call the parent handler with processed URLs
      onUrlSubmit(processedUrls);
      
      // Reset the form
      setUrls([{ longUrl: '', shortCode: '', validity: '' }]);
      
    } catch (error) {
      logger.error('Error processing URLs', error, { urls });
      setSubmitError('An error occurred while processing your request');
    }
  };

  return (
    <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
      <Typography variant="h6" gutterBottom>
        Shorten URLs
      </Typography>
      
      <form onSubmit={handleSubmit}>
        {urls.map((url, index) => (
          <Box key={index} sx={{ mb: 3, p: 2, border: '1px solid #e0e0e0', borderRadius: 1, position: 'relative' }}>
            {urls.length > 1 && (
              <IconButton 
                size="small" 
                onClick={() => removeUrlField(index)}
                sx={{ position: 'absolute', right: 0, top: 0, color: 'error.main' }}
                aria-label="remove URL"
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            )}
            
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Long URL"
                  variant="outlined"
                  value={url.longUrl}
                  onChange={(e) => handleInputChange(index, 'longUrl', e.target.value)}
                  error={!!errors[`url-${index}`]}
                  helperText={errors[`url-${index}`] || ' '}
                  required
                />
              </Grid>
              
              <Grid item xs={12} sm={6} md={2}>
                <TextField
                  fullWidth
                  label="Custom Short Code (Optional)"
                  variant="outlined"
                  value={url.shortCode}
                  onChange={(e) => handleInputChange(index, 'shortCode', e.target.value)}
                  error={!!errors[`code-${index}`]}
                  helperText={errors[`code-${index}`] || ' '}
                />
              </Grid>
              
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  label={`Validity (minutes)`}
                  type="number"
                  variant="outlined"
                  value={url.validity}
                  onChange={(e) => handleInputChange(index, 'validity', e.target.value)}
                  placeholder={`Default: ${DEFAULT_VALIDITY_MINUTES} min`}
                  error={!!errors[`validity-${index}`]}
                  helperText={errors[`validity-${index}`] || ' '}
                  inputProps={{ min: 1 }}
                />
              </Grid>
            </Grid>
          </Box>
        ))}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={addUrlField}
            disabled={urls.length >= MAX_URLS}
            sx={{ textTransform: 'none' }}
          >
            {urls.length < MAX_URLS ? 'Add Another URL' : 'Maximum URLs reached'}
          </Button>
          
          <Button 
            type="submit" 
            variant="contained" 
            color="primary"
            size="large"
            disabled={!urls.some(url => url.longUrl.trim() !== '')}
          >
            Shorten URLs
          </Button>
        </Box>

        <Collapse in={!!submitError} sx={{ mt: 2 }}>
          <Alert severity="error">{submitError}</Alert>
        </Collapse>
      </form>
    </Paper>
  );
};

export default UrlForm;
