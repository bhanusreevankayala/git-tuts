// public/js/passenger.js
const socket = io();
let routes = [];
let vehicles = [];

const routeSelect = document.getElementById('routeSelect');
const toStopSelect = document.getElementById('toStopSelect');
const vehiclesList = document.getElementById('vehiclesList');
const liveDiv = document.getElementById('live');
const alertsDiv = document.getElementById('alerts');

function renderRoutes() {
  routeSelect.innerHTML = '';
  routes.forEach(r => {
    const opt = document.createElement('option');
    opt.value = r.id;
    opt.textContent = r.name;
    routeSelect.appendChild(opt);
  });
  populateStops();
}

function populateStops() {
  const rId = routeSelect.value;
  const r = routes.find(x => x.id === rId);
  toStopSelect.innerHTML = '';
  if (!r) return;
  r.stops.forEach((s, idx) => {
    const opt = document.createElement('option');
    opt.value = idx;
    opt.textContent = `${idx} - ${s.name}`;
    toStopSelect.appendChild(opt);
  });
}

async function fetchInitial() {
  const res = await fetch('/api/routes');
  routes = await res.json();
  renderRoutes();

  const res2 = await fetch('/api/vehicles');
  vehicles = await res2.json();
  renderVehicles();
}

function renderVehicles() {
  vehiclesList.innerHTML = '';
  vehicles.forEach(v => {
    const c = document.createElement('div');
    c.className = 'card';
    c.innerHTML = `<strong>${v.label}</strong> <div class="small">Route: ${v.routeId} | Pos: ${v.positionIndex.toFixed(2)} | speed: ${v.speed}</div>`;
    vehiclesList.appendChild(c);
  });
}

function renderLive() {
  liveDiv.innerHTML = '';
  vehicles.forEach(v => {
    const r = routes.find(rr => rr.id === v.routeId);
    const stopIdx = Math.floor(v.positionIndex) % (r ? r.stops.length : 1);
    const nextStop = r ? r.stops[(stopIdx + 1) % r.stops.length] : null;
    const div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = `<strong>${v.label}</strong> <div class="small">Current stop idx: ${v.positionIndex.toFixed(2)} | Next: ${nextStop ? nextStop.name : 'N/A'}</div>`;
    liveDiv.appendChild(div);
  });
}

document.getElementById('getETA').addEventListener('click', async () => {
  const routeId = routeSelect.value;
  const toStop = toStopSelect.value;
  const res = await fetch(`/api/eta?routeId=${routeId}&toStop=${toStop}`);
  const json = await res.json();
  if (!json || json.etaMinutes === null) {
    alert('No ETA available');
  } else {
    alert(`ETA: ~${json.etaMinutes} minutes (vehicle ${json.vehicle.label})`);
  }
});

// socket events
socket.on('snapshot', (data) => {
  routes = data.routes || [];
  vehicles = data.vehicles || [];
  renderRoutes();
  renderVehicles();
  renderLive();
});

socket.on('vehicleUpdate', (v) => {
  const idx = vehicles.findIndex(x => x.id === v.id);
  if (idx >= 0) vehicles[idx] = v;
  else vehicles.push(v);
  renderVehicles();
  renderLive();
});

socket.on('routeAlert', (alertObj) => {
  const el = document.createElement('div');
  el.className = 'alert';
  el.innerText = `ALERT for ${alertObj.routeId}: ${alertObj.message}`;
  alertsDiv.prepend(el);
});

// update selected stops when route changes
routeSelect.addEventListener('change', populateStops);

fetchInitial();
