// TODO: ให้ backend เขียน API ตามนี้ภายหลัง
// - GET /api/overview
// - GET /api/sensor/latest
// - POST /api/sensor/simulate
// - POST /api/device/:id/command
// - GET /api/logs
// โค้ดนี้เป็น mock เอาไว้ให้เห็นรูปแบบข้อมูลเท่านั้น

function loadMockData() {
  // local DOM-only mock data
  document.getElementById("online-count").innerText = 2;
  document.getElementById("current-mode").innerText = "Simulation";
  document.getElementById("current-mode-th").innerText = "โหมดจำลอง";
  document.getElementById("latest-sensor-value").innerText = "34 °C";

  // Device status
  document.getElementById("status-A").innerText = "ON";
  document.getElementById("status-B").innerText = "OFF";
}

// Try to use a mock API at http://localhost:3000/api. If unavailable, fall back to loadMockData
const API_BASE = (() => {
  // default to localhost:3000 for dev environment
  return 'http://localhost:3000/api';
})();

async function tryFetchOverview() {
  try {
    const res = await fetch(`${API_BASE}/overview`);
    if (!res.ok) throw new Error('Network response not ok');
    const data = await res.json();
    document.getElementById("online-count").innerText = data.onlineCount;
    document.getElementById("current-mode").innerText = data.currentMode;
    document.getElementById("current-mode-th").innerText = data.currentModeTh;
    document.getElementById("latest-sensor-value").innerText = data.latestSensorValue;
    // update devices
    if (Array.isArray(window.devicesData)) {
      window.devicesData.forEach((d) => {
        const el = document.getElementById(`status-${d.id}`);
        if (el) el.innerText = d.status;
      });
    }
    return true;
  } catch (err) {
    console.warn('Using fallback mock data:', err.message);
    return false;
  }
}

document.getElementById("simulate-btn").addEventListener("click", async () => {
  const mode = document.getElementById("sensor-mode").value;
  const temp = document.getElementById("temp-input").value;

  // Try to POST to the mock API; fallback to alert
  const payload = { mode, value: Number(temp) };
  try {
    const res = await fetch(`${API_BASE}/sensor/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      alert('Simulate sent to mock API (status: ' + res.status + ')');
    } else {
      throw new Error(`HTTP ${res.status}`);
    }
  } catch (err) {
    // still useful for dev; the original mock alert
    alert(`Simulate clicked:\nmode = ${mode}\ntemp = ${temp}\n(ตอนนี้ยังเป็น mock, ภายหลังจะส่งค่าไป backend)`);
  }

  // ที่นี่ภายหลังจะเปลี่ยนเป็น fetch POST ไปหา backend
});

// attempt to populate from API, otherwise load mock
(async function init() {
  // pre-fetch devices so we can map statuses after
  try {
    const devicesRes = await fetch(`${API_BASE}/devices`);
    if (devicesRes.ok) {
      window.devicesData = await devicesRes.json();
    }
  } catch (err) {
    window.devicesData = null;
  }

  const ok = await tryFetchOverview();
  if (!ok) loadMockData();
})();

// wire up device command buttons
document.querySelectorAll('[data-action]').forEach((btn) => {
  btn.addEventListener('click', async (e) => {
    const id = btn.dataset.deviceId;
    const action = btn.dataset.action;
    try {
      const res = await fetch(`${API_BASE}/device/${id}/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: action })
      });
      if (res.ok) {
        alert(`Command ${action} sent to device ${id} (mock)`);
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (err) {
      // fallback: update UI locally only
      const el = document.getElementById(`status-${id}`);
      if (el) el.innerText = (action === 'on') ? 'ON' : 'OFF';
    }
  });
});
