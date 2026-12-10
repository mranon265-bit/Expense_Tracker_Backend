const fs = require('fs');
const path = require('path');
const pino = require('pino');

const logDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Configure pino to write JSON logs to logs/app.log
const logger = pino(
  { level: 'info' },
  pino.destination(path.join(logDir, 'app.log'))
);

module.exports = logger;