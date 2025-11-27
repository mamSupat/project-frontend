// TODO: ให้ backend เขียน API ตามนี้ภายหลัง
// - GET /api/overview
// - GET /api/sensor/latest
// - POST /api/sensor/simulate
// - POST /api/device/:id/command
// - GET /api/logs
// โค้ดนี้เป็น mock เอาไว้ให้เห็นรูปแบบข้อมูลเท่านั้น

function loadMockData() {
  // System overview
  document.getElementById("online-count").innerText = 2;
  document.getElementById("current-mode").innerText = "Simulation";
  document.getElementById("current-mode-th").innerText = "โหมดจำลอง";
  document.getElementById("latest-sensor-value").innerText = "34 °C";

  // Device status
  document.getElementById("status-A").innerText = "ON";
  document.getElementById("status-B").innerText = "OFF";
}

document.getElementById("simulate-btn").addEventListener("click", () => {
  const mode = document.getElementById("sensor-mode").value;
  const temp = document.getElementById("temp-input").value;

  alert(
    `Simulate clicked:\nmode = ${mode}\ntemp = ${temp}\n(ตอนนี้ยังเป็น mock, ภายหลังจะส่งค่าไป backend)`
  );

  // ที่นี่ภายหลังจะเปลี่ยนเป็น fetch POST ไปหา backend
});

loadMockData();
