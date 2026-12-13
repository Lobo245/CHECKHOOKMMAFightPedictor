import { handleUltimateFightingStatsSync } from '../_lib/handlers.js';

export default function handler(req, res) {
  return handleUltimateFightingStatsSync(req, res);
}
