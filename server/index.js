/**
 * CrossSkill Server
 *
 * Usage:
 *   node server/index.js                    # defaults
 *   node server/index.js --port 8080        # custom port
 *   node server/index.js --config ./myconfig.json
 *   node server/index.js --no-ui            # API only, no frontend serve
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const configModule = require('./config');

// ── Parse CLI args ─────────────────────────────────────────────────────────
const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const arg = process.argv[i];
  if (arg.startsWith('--')) {
    const key = arg.slice(2);
    const next = process.argv[i + 1];
    if (key.startsWith('no-')) {
      args[key.slice(3)] = false;
    } else if (next && !next.startsWith('--')) {
      args[key] = next;
      i++;
    } else {
      args[key] = true;
    }
  }
}

// ── Load config ────────────────────────────────────────────────────────────
let config;
let configPath;

(async () => {
  try {
    const loaded = await configModule.load(args.config);
    config = loaded.config;
    configPath = loaded.configPath;
    console.log(`Config: ${configPath}`);
  } catch (err) {
    console.error('Failed to load config:', err.message);
    process.exit(1);
  }

  // ── Build Express app ──────────────────────────────────────────────────
  const app = express();
  const PORT = parseInt(args.port, 10) || process.env.PORT || 3001;
  const HOST = '127.0.0.1';

  app.use(cors());
  app.use(express.json());

  // Make config available to routes without require('../config')
  app.locals.config = config;

  // API routes
  const skillsRouter = require('./routes/skills');
  const agentsRouter = require('./routes/agents');
  const applyRouter = require('./routes/apply');

  app.use('/api/skills', skillsRouter);
  app.use('/api/agents', agentsRouter);
  app.use('/api/apply', applyRouter);

  // Serve built frontend in production mode
  const distPath = path.join(__dirname, '..', 'client', 'dist');
  const hasFrontend = require('fs-extra').existsSync(distPath);

  if (args['no-ui'] === false || args['no-ui'] === undefined) {
    if (hasFrontend) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        if (!req.path.startsWith('/api')) {
          res.sendFile(path.join(distPath, 'index.html'));
        }
      });
      console.log(`Frontend: ${distPath}`);
    } else {
      console.log('Frontend: not built (run "cd client && npm run build")');
      console.log(`          API only at http://${HOST}:${PORT}/api`);
    }
  } else {
    console.log('Frontend: disabled (--no-ui)');
  }

  app.listen(PORT, HOST, () => {
    const url = `http://${HOST}:${PORT}`;
    console.log('');
    console.log(`  CrossSkill server running on ${url}`);
    if (hasFrontend && args['no-ui'] !== false) {
      console.log(`  🌐  Open Web UI: ${url}`);
    }
    console.log(`  📡  API:         ${url}/api`);
    console.log('');
  });
})();
