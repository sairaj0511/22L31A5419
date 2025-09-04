import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Box,
  IconButton,
  Tooltip,
  Collapse,
  Link,
  Chip,
  useTheme
} from '@mui/material';
import {
  Link as LinkIcon,
  ContentCopy as CopyIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  BarChart as AnalyticsIcon,
  AccessTime as TimeIcon
} from '@mui/icons-material';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { logger } from '../middleware/loggingMiddleware';

const UrlList = ({ urls, onCopy, onExpand, expandedUrls }) => {
  const theme = useTheme();

  const handleCopy = (url, shortUrl) => {
    navigator.clipboard.writeText(shortUrl)
      .then(() => {
        onCopy(url.id);
        logger.info('URL copied to clipboard', { urlId: url.id });
      })
      .catch(err => {
        logger.error('Failed to copy URL', err, { urlId: url.id });
      });
  };

  const toggleExpand = (urlId) => {
    onExpand(urlId);
    logger.info('Toggled URL details', { urlId, isExpanded: !expandedUrls[urlId] });
  };

  if (urls.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
        <Typography variant="subtitle1">
          No URLs have been shortened yet. Add a URL above to get started!
        </Typography>
      </Box>
    );
  }

  return (
    <TableContainer component={Paper} elevation={3}>
      <Table sx={{ minWidth: 650 }} aria-label="shortened urls table">
        <TableHead>
          <TableRow>
            <TableCell>Short URL</TableCell>
            <TableCell>Original URL</TableCell>
            <TableCell align="right">Clicks</TableCell>
            <TableCell>Created</TableCell>
            <TableCell>Expires</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {urls.map((url) => (
            <React.Fragment key={url.id}>
              <TableRow 
                sx={{ 
                  '&:hover': { 
                    backgroundColor: theme.palette.action.hover,
                    cursor: 'pointer' 
                  },
                  '&:last-child td, &:last-child th': { border: 0 }
                }}
                onClick={() => toggleExpand(url.id)}
              >
                <TableCell component="th" scope="row">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <LinkIcon color="primary" />
                    <Link 
                      href={url.shortUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {url.shortUrl.replace(/^https?:\/\//, '')}
                    </Link>
                  </Box>
                </TableCell>
                <TableCell>
                  <Tooltip title={url.longUrl} arrow>
                    <Typography noWrap sx={{ maxWidth: 300 }}>
                      {url.longUrl.length > 40 
                        ? `${url.longUrl.substring(0, 37)}...` 
                        : url.longUrl}
                    </Typography>
                  </Tooltip>
                </TableCell>
                <TableCell align="right">
                  <Chip 
                    icon={<AnalyticsIcon fontSize="small" />} 
                    label={url.clicks || 0}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <TimeIcon color="action" fontSize="small" />
                    <Typography variant="body2">
                      {formatDistanceToNow(parseISO(url.createdAt), { addSuffix: true })}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Chip 
                    label={url.expiresAt ? 
                      formatDistanceToNow(parseISO(url.expiresAt), { addSuffix: true }) : 
                      'Never'}
                    size="small"
                    color={url.expiresAt && new Date(url.expiresAt) < new Date() ? 'error' : 'default'}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Tooltip title="Copy to clipboard">
                      <IconButton 
                        size="small" 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(url, url.shortUrl);
                        }}
                        color="primary"
                      >
                        <CopyIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <IconButton 
                      size="small" 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpand(url.id);
                      }}
                    >
                      {expandedUrls[url.id] ? 
                        <ExpandLessIcon /> : 
                        <ExpandMoreIcon />}
                    </IconButton>
                  </Box>
                </TableCell>
              </TableRow>
              
              {/* Expanded row with analytics */}
              <TableRow>
                <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={6}>
                  <Collapse in={expandedUrls[url.id]} timeout="auto" unmountOnExit>
                    <Box sx={{ margin: 2 }}>
                      <Typography variant="h6" gutterBottom>
                        Analytics for {url.shortUrl.replace(/^https?:\/\//, '')}
                      </Typography>
                      
                      {url.analytics && url.analytics.length > 0 ? (
                        <Table size="small" aria-label="analytics">
                          <TableHead>
                            <TableRow>
                              <TableCell>Time</TableCell>
                              <TableCell>Source</TableCell>
                              <TableCell>Location</TableCell>
                              <TableCell>Device</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {url.analytics.map((hit, idx) => (
                              <TableRow key={idx}>
                                <TableCell>
                                  {new Date(hit.timestamp).toLocaleString()}
                                </TableCell>
                                <TableCell>
                                  {hit.referrer || 'Direct'}
                                </TableCell>
                                <TableCell>
                                  {hit.location || 'Unknown'}
                                </TableCell>
                                <TableCell>
                                  {hit.device || 'Unknown'}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      ) : (
                        <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                          No analytics data available yet. This URL hasn't been clicked yet.
                        </Typography>
                      )}
                    </Box>
                  </Collapse>
                </TableCell>
              </TableRow>
            </React.Fragment>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default UrlList;
