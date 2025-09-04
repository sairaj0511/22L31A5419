/**
 * Logging Middleware for URL Shortener Application
 * 
 * This middleware handles all logging throughout the application.
 * It should be used instead of console.log() for consistency and future extensibility.
 */

const logLevels = {
  DEBUG: 'debug',
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error'
};

const log = (level, message, data = {}) => {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    level,
    message,
    ...data
  };
  
  // In a production environment, you would typically send this to a logging service
  // For now, we'll log to the console with appropriate methods
  switch(level) {
    case logLevels.ERROR:
      console.error(`[${timestamp}] ${level.toUpperCase()}: ${message}`, data);
      break;
    case logLevels.WARN:
      console.warn(`[${timestamp}] ${level.toUpperCase()}: ${message}`, data);
      break;
    case logLevels.INFO:
      console.info(`[${timestamp}] ${level.toUpperCase()}: ${message}`, data);
      break;
    default:
      console.debug(`[${timestamp}] ${level.toUpperCase()}: ${message}`, data);
  }

  return logEntry;
};

// Create specific log level methods
export const logger = {
  debug: (message, data) => log(logLevels.DEBUG, message, data),
  info: (message, data) => log(logLevels.INFO, message, data),
  warn: (message, data) => log(logLevels.WARN, message, data),
  error: (message, error, data = {}) => {
    const errorData = {
      ...data,
      error: {
        message: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        ...(error.response && { response: error.response.data })
      }
    };
    return log(logLevels.ERROR, message, errorData);
  },
  // For tracking URL shortening events
  urlShortened: (originalUrl, shortUrl, data = {}) => {
    return log(logLevels.INFO, 'URL shortened', {
      event: 'url_shortened',
      originalUrl,
      shortUrl,
      ...data
    });
  },
  // For tracking URL access
  urlAccessed: (shortUrl, referrer, data = {}) => {
    return log(logLevels.INFO, 'URL accessed', {
      event: 'url_accessed',
      shortUrl,
      referrer: referrer || 'direct',
      ...data
    });
  }
};

export default logger;
