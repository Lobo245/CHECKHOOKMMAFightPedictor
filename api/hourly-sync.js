import { handleHourlySync } from './_lib/handlers.js';

export default function handler(req, res) {
  return handleHourlySync(req, res);
}
