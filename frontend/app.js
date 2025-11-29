// TODO: ให้ backend เขียน API ตามนี้ภายหลัง
// - GET /api/overview
// - GET /api/sensor/latest
// - POST /api/sensor/simulate
// - POST /api/device/:id/command
// - GET /api/logs
// โค้ดนี้จะใช้ mock API เมื่อมี หากไม่มี จะ fallback เป็น local DOM mock data

// ----------------------
// 1) mock data fallback
// ----------------------
function loadMockData() {
  // local DOM-only mock data
  document.getElementById("online-count").innerText = 2;
  document.getElementById("current-mode").innerText = "Simulation";
  document.getElementById("current-mode-th").innerText = "โหมดจำลอง";
  document.getElementById("latest-sensor-value").innerText = "34 °C";

  // Device status (ใช้ helper setDeviceStatus เพื่อใส่สี)
  setDeviceStatus("A", "ON");
  setDeviceStatus("B", "OFF");
}

// ----------------------
// 1.1) แสดงข้อความสถานะบน System Overview
// ----------------------
function setOverviewStatus(msg) {
  const el = document.getElementById("overview-status");
  if (el) el.innerText = msg;
}

// ----------------------
// 1.2) helper ตั้งค่าสถานะ Device + สี
// ----------------------
function setDeviceStatus(id, statusText) {
  const el = document.getElementById(`status-${id}`);
  if (!el) return;

  el.innerText = statusText;

  // ลบ class สีเก่า
  el.classList.remove("device-on", "device-off");

  // ใส่ class ตามสถานะ
  if (statusText === "ON") {
    el.classList.add("device-on");
  } else {
    el.classList.add("device-off");
  }
}

// ----------------------
// 2) base URL ของ API
// ----------------------
const API_BASE = (() => "http://localhost:3000/api")();

// ----------------------
// 3) ดึง overview จาก backend ถ้ามี
// ----------------------
async function tryFetchOverview() {
  try {
    const res = await fetch(`${API_BASE}/overview`);
    if (!res.ok) throw new Error("Network response not ok");
    const data = await res.json();

    document.getElementById("online-count").innerText = data.onlineCount;
    document.getElementById("current-mode").innerText = data.currentMode;
    document.getElementById("current-mode-th").innerText = data.currentModeTh;
    document.getElementById("latest-sensor-value").innerText = data.latestSensorValue;

    // update devices จาก devicesData ถ้ามี
    if (Array.isArray(window.devicesData)) {
      window.devicesData.forEach((d) => {
        setDeviceStatus(d.id, d.status);
      });
    }

    // มาถึงตรงนี้แปลว่าเชื่อม backend ได้
    setOverviewStatus("เชื่อมต่อ Backend สำเร็จ (กำลังแสดงข้อมูลจริง)");
    return true;
  } catch (err) {
    console.warn("Using fallback mock data:", err.message);
    // ใช้ mock data แทน
    setOverviewStatus("เชื่อมต่อ Backend ไม่ได้ ใช้ข้อมูลจำลอง (Mock Data)");
    return false;
  }
}

// ----------------------
// 4) ฟังก์ชันเพิ่มแถวใน Activity Log
// ----------------------
function addLogRow({ time, device, command, by }) {
  const body = document.getElementById("log-body");
  if (!body) return;

  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td>${time}</td>
    <td>${device}</td>
    <td>${command}</td>
    <td>${by}</td>
  `;
  // ใส่บรรทัดใหม่ด้านบนสุด
  body.prepend(tr);
}

// ----------------------
// 5) จัดการ behavior ของ Sensor Mode (Simulation / Real)
// ----------------------
function setupSensorModeBehavior() {
  const modeSelect = document.getElementById("sensor-mode");
  const tempInput = document.getElementById("temp-input");

  if (!modeSelect || !tempInput) return;

  function updateTempInputState() {
    if (modeSelect.value === "simulation") {
      tempInput.disabled = false;
      tempInput.placeholder = "เช่น 32.5";
    } else {
      tempInput.disabled = true;
      tempInput.value = "";
      tempInput.placeholder = "ค่าจากเซ็นเซอร์จริง (แก้ไม่ได้)";
    }
  }

  modeSelect.addEventListener("change", updateTempInputState);
  // เรียกครั้งแรกตอนโหลด
  updateTempInputState();
}

// ----------------------
// 6) Role Switch: User / Admin
// ----------------------
function setupRoleSwitch() {
  const roleSelect = document.getElementById("role-switch");
  const adminSections = document.querySelectorAll(".admin-only");
  const userSections = document.querySelectorAll(".user-only");

  if (!roleSelect) return;

  function applyRole() {
    const role = roleSelect.value;

    if (role === "admin") {
      adminSections.forEach((sec) => (sec.style.display = "block"));
      userSections.forEach((sec) => (sec.style.display = "none"));
      document.getElementById("user-name").innerText = "Admin";
    } else {
      adminSections.forEach((sec) => (sec.style.display = "none"));
      userSections.forEach((sec) => (sec.style.display = "block"));
      document.getElementById("user-name").innerText = "User";
    }
  }

  roleSelect.addEventListener("change", applyRole);
  applyRole(); // เรียกตอนเริ่ม
}

// ----------------------
// 7) init() ตอนโหลดหน้าเว็บ
// ----------------------
async function init() {
  // ตอนเริ่ม ให้ขึ้นข้อความว่ากำลังดึงจาก backend
  setOverviewStatus("กำลังดึงข้อมูลจาก Backend...");

  // setup role switch (ซ่อน/โชว์ส่วน User/Admin)
  setupRoleSwitch();

  // setup behavior ของ sensor mode
  setupSensorModeBehavior();

  // pre-fetch devices
  try {
    const devicesRes = await fetch(`${API_BASE}/devices`);
    if (devicesRes.ok) {
      window.devicesData = await devicesRes.json();
    }
  } catch (err) {
    window.devicesData = null;
  }

  const ok = await tryFetchOverview();
  if (!ok) {
    loadMockData();
    // ข้อความสถานะถูกตั้งแล้วใน tryFetchOverview()
  }
}

// ----------------------
// 8) ปุ่ม Simulate
// ----------------------
document
  .getElementById("simulate-btn")
  .addEventListener("click", async () => {
    const mode = document.getElementById("sensor-mode").value;
    const temp = document.getElementById("temp-input").value;

    const payload = { mode, value: Number(temp) };

    try {
      const res = await fetch(`${API_BASE}/sensor/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        alert("Simulate sent to mock API (status: " + res.status + ")");
        addLogRow({
          time: new Date().toLocaleString(),
          device: "-",
          command: `SIMULATE ${temp} (${mode})`,
          by: "user_demo",
        });
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (err) {
      alert(
        `Simulate clicked:\nmode = ${mode}\ntemp = ${temp}\n(ตอนนี้ยังเป็น mock, ภายหลังจะส่งค่าไป backend)`
      );
      addLogRow({
        time: new Date().toLocaleString(),
        device: "-",
        command: `SIMULATE ${temp} (${mode}) [fallback]`,
        by: "user_demo",
      });
    }
  });

// ----------------------
// 9) ปุ่ม Device A/B ON/OFF
// ----------------------
document.querySelectorAll("[data-action]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const id = btn.dataset.deviceId; // A หรือ B
    const action = btn.dataset.action; // on หรือ off
    const deviceName = `Device ${id}`;
    const commandText = action.toUpperCase();

    try {
      const res = await fetch(`${API_BASE}/device/${id}/command`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: action }),
      });
      if (res.ok) {
        alert(`Command ${action} sent to device ${id} (mock)`);
        setDeviceStatus(id, commandText);

        addLogRow({
          time: new Date().toLocaleString(),
          device: deviceName,
          command: commandText,
          by: "user_demo",
        });
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (err) {
      // fallback: เปลี่ยนสถานะบนหน้าเว็บ และ log ว่าเป็น fallback
      setDeviceStatus(id, commandText);

      addLogRow({
        time: new Date().toLocaleString(),
        device: deviceName,
        command: commandText + " [fallback]",
        by: "user_demo",
      });
    }
  });
});

// ----------------------
// 10) เรียก init() ตอนจบไฟล์
// ----------------------
init();
