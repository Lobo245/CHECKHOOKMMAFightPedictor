import { handleAthletesWeeklySync } from '../_lib/handlers.js';

export default function handler(req, res) {
  return handleAthletesWeeklySync(req, res);
}
