// middleware/logger.js
const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, '..', 'reports.log');

function logger(req, res, next) {
  const entry = `${new Date().toISOString()} - ${req.method} ${req.originalUrl}\n`;
  fs.appendFile(logFile, entry, (err) => {
    if (err) console.error("Error escribiendo reporte:", err);
  });
  next();
}

module.exports = logger;
