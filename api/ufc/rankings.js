import { handleUfcRankings } from '../_lib/handlers.js';

export default function handler(req, res) {
  return handleUfcRankings(req, res);
}
