const { createLogger, format, transports } = require('winston');
const { combine, timestamp, printf, colorize, errors } = format;

const isDev = process.env.NODE_ENV !== 'production';

const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp, stack, ...meta }) => {
    let line = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(meta).length) line += ` ${JSON.stringify(meta)}`;
    if (stack) line += `\n${stack}`;
    return line;
  })
);

const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  format.json()
);

const logger = createLogger({
  level: process.env.LOG_LEVEL || (isDev ? 'debug' : 'info'),
  format: isDev ? devFormat : prodFormat,
  transports: [new transports.Console()],
  // Don't crash on unhandled promise rejections inside winston
  exitOnError: false,
});

// Convenience method for HTTP request logs
logger.http = (msg) => logger.log('http', msg);

module.exports = logger;
