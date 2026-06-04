const fs = require('fs-extra');
const path = require('path');

const logPath = path.join(__dirname, '../logs/operations.jsonl');

async function logOperation(entry) {
  await fs.ensureDir(path.dirname(logPath));
  const record = {
    timestamp: new Date().toISOString(),
    ...entry
  };

  await fs.appendFile(logPath, `${JSON.stringify(record)}\n`, 'utf8');
}

module.exports = {
  logOperation,
  logPath
};
