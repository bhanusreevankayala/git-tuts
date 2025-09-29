// routes/api.js
const express = require('express');
const router = express.Router();

// We'll depend on in-memory store attached to app.locals for demo
// app.locals.routes, app.locals.vehicles

// GET /api/routes  -> list routes + stops
router.get('/routes', (req, res) => {
  return res.json(req.app.locals.routes || []);
});

// GET /api/vehicles -> list vehicles (with positionIndex)
router.get('/vehicles', (req, res) => {
  return res.json(req.app.locals.vehicles || []);
});

// GET /api/eta?routeId=route-a&fromStop=0&toStop=2
// For demo we estimate ETA as (toIndex - positionIndex) / speed * tickSeconds
router.get('/eta', (req, res) => {
  const { routeId, fromStop, toStop } = req.query;
  const route = (req.app.locals.routes || []).find(r => r.id === routeId);
  if (!route) return res.status(404).json({ error: 'Route not found' });

  // naive: find nearest vehicle on that route
  const vehiclesOnRoute = (req.app.locals.vehicles || []).filter(v => v.routeId === routeId);
  if (vehiclesOnRoute.length === 0) return res.json({ etaMinutes: null, vehicle: null });

  // parse indices
  const toIdx = Number(toStop);
  // choose vehicle with smallest positive distance to toIdx
  let best = null;
  for (const v of vehiclesOnRoute) {
    const distance = toIdx - v.positionIndex;
    if (distance >= -0.5) { // allow slightly behind
      if (!best || distance < (toIdx - best.positionIndex)) best = v;
    }
  }
  // fallback to first vehicle
  if (!best) best = vehiclesOnRoute[0];

  // simple ETA: (toIdx - positionIndex) / (speed) * tickDuration
  const remaining = Math.max(0, toIdx - best.positionIndex);
  // tick is every second in server loop; simulate speed units per tick => estimate seconds
  const estSeconds = best.speed > 0 ? remaining / best.speed : null;
  const etaMinutes = estSeconds !== null ? Math.round(estSeconds / 60) : null;

  return res.json({ etaMinutes, vehicle: best });
});

module.exports = router;
