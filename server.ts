import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure TypeScript execution works seamlessly when launched via `node server.ts` in production
const isTsxActive = Boolean(
  process.env.__TSX_ACTIVE__ ||
  process.execArgv.some((arg) => arg.includes('tsx')) ||
  process.env.npm_lifecycle_script?.includes('tsx')
);

if (!isTsxActive) {
  const child = spawn(
    process.execPath,
    ['--import', 'tsx', __filename, ...process.argv.slice(2)],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        __TSX_ACTIVE__: 'true',
      },
    }
  );

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
    } else {
      process.exit(code ?? 0);
    }
  });

  // Hold process open while child is running
  await new Promise(() => {});
}

async function startServer() {
  const {
    handleAthletesWeeklySync,
    handleHourlySync,
    handleUfcRankings,
    handleUltimateFightingStatsFighters,
    handleUltimateFightingStatsSync,
  } = await import('./src/server/apiHandlers');

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  app.get('/api/ufc/athletes-weekly-sync', (req, res) => {
    handleAthletesWeeklySync(req, res);
  });

  app.get('/api/ufc/rankings', (req, res) => {
    handleUfcRankings(req, res);
  });

  app.get('/api/ultimatefightingstats/fighters', (req, res) => {
    handleUltimateFightingStatsFighters(req, res);
  });

  app.all('/api/ultimatefightingstats/sync', (req, res) => {
    handleUltimateFightingStatsSync(req, res);
  });

  app.get('/api/hourly-sync', (req, res) => {
    handleHourlySync(req, res);
  });

  app.get('/api/daily-sync', (req, res) => {
    handleHourlySync(req, res);
  });

  app.use(express.static(path.join(__dirname, 'public')));

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API route not found', path: req.path });
      }
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CHECKHOOK server running on http://localhost:${PORT}`);
  });
}

startServer();
