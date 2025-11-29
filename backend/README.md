# Backend — Unified IoT Platform (Prototype)

สรุป: นี่เป็น backend แบบ prototype ที่ใช้ Node.js + Express ให้ API mock สำหรับ frontend เพื่อพัฒนาและทดสอบ feature ต่าง ๆ โดยข้อมูลถูกเก็บไว้ใน `data.json` (ไฟล์ JSON แบบง่าย — file-based persistence)

คุณสมบัติหลัก:
- Node.js + Express
- CORS เปิดใช้งานแล้วเพื่อให้ frontend ที่รันบน port อื่นเรียกใช้ได้
- Endpoints สำหรับข้อมูล overview, sensor, devices, logs และการสั่งอุปกรณ์
- Automation rules แบบง่าย: เมื่อ `sensor.value` > 30 → เปิด Device A; ถ้า < 25 → ปิด Device A & B
- Persist ข้อมูลโดยเขียน/อ่านจาก `backend/data.json`

ไฟล์สำคัญ:
- `server.js` — kod Express server ที่มี API routing และ business logic (อ่าน/เขียน data.json)
- `data.json` — datastore (overview, sensor.latest, devices, logs)
- `package.json` — สคริปต์สำหรับรัน backend (`start` และ `dev`)

วิธีติดตั้งและรัน (PowerShell / Windows):
```powershell
cd 'C:\frontend_prefinal\project-frontend_prefinal\backend'
npm install
# รันแบบ production
npm start

# หรือรันแบบ dev (nodemon จะ restart โดยอัตโนมัติเมื่อไฟล์เปลี่ยน)
npm run dev
```

โดย default server จะฟังที่ `http://localhost:3000` (PORT = 3000 ถ้าไม่ได้ตั้งเป็นตัวแปรแวดล้อม)

Authentication / JWT (added):
- Endpoint สำหรับ login: `POST /api/auth/login` (username/password) — คืนค่า JWT token
- ตัว demo user: `username: demo`, `password: password`
- วิธีใช้ token: เพิ่ม header `Authorization: Bearer <token>` ใน request ที่ล็อกไว้ (เช่น POST /api/device/:id/command และ POST /api/sensor/simulate)

ตัวอย่างเรียกใช้งาน (PowerShell) - Login และเรียก endpoint ที่ต้องมี token:
```powershell
# Login (รับ token กลับมา)
$token = (Invoke-RestMethod -Uri 'http://localhost:3000/api/auth/login' -Method Post -ContentType 'application/json' -Body '{"username":"demo","password":"password"}').token

# ใช้ token เรียก API ที่ต้อง auth
Invoke-RestMethod -Uri 'http://localhost:3000/api/device/A/command' -Method Post -ContentType 'application/json' -Headers @{ Authorization = "Bearer $token" } -Body '{"command":"on","user":"user_demo"}'

# Simulate sensor (protected)
Invoke-RestMethod -Uri 'http://localhost:3000/api/sensor/simulate' -Method Post -ContentType 'application/json' -Headers @{ Authorization = "Bearer $token" } -Body '{"mode":"simulation","value":31}'
```

API Endpoints (ตัวอย่าง & การใช้งาน)
1. GET /api/overview
   - รับข้อมูล overview เช่น onlineCount, currentMode, latestSensorValue
   - ตัวอย่าง:
     ```json
     { "onlineCount": 2, "currentMode": "Simulation", "currentModeTh": "โหมดจำลอง", "latestSensorValue": "34 °C" }
     ```

2. GET /api/sensor/latest
   - คืนค่า object `{ value: number }`

3. POST /api/sensor/simulate
   - ส่งค่าจำลอง (โหมด + ค่า) เพื่อให้ backend อัพเดต overview และรัน automation rules
   - body:
     ```json
     { "mode": "simulation", "value": 31 }
     ```
   - Response: `{ ok: true, overview: { ... }, devices: [...] }`

4. POST /api/device/:id/command
   - ส่งคำสั่ง `on` / `off` ให้ device โดยระบุ `id` ของอุปกรณ์
   - body:
     ```json
     { "command": "on", "user": "user_demo" }
     ```
   - จะอัพเดตสถานะอุปกรณ์ใน `devices` และเพิ่ม `logs`

5. GET /api/logs
   - คืน array ของ records ประวัติการสั่งงาน

6. GET /api/devices
   - คืน array ของ devices และสถานะปัจจุบัน

ตัวอย่างเรียกใช้งาน (PowerShell):
```powershell
# เช็ก overview
Invoke-RestMethod 'http://localhost:3000/api/overview'

# ส่ง simulate
Invoke-RestMethod -Uri 'http://localhost:3000/api/sensor/simulate' -Method Post -ContentType 'application/json' -Body '{"mode":"simulation","value":31}'

# สั่ง device A เปิด
Invoke-RestMethod -Uri 'http://localhost:3000/api/device/A/command' -Method Post -ContentType 'application/json' -Body '{"command":"on","user":"user_demo"}'
```

ข้อจำกัดและข้อควรระวัง:
- Persistence แบบไฟล์: `data.json` เหมาะสำหรับ prototyping เท่านั้น — ไม่เหมาะสำหรับการใช้งานจริง (concurrency problem และ scaling)
- ไม่มี validation อย่างเข้มงวดสำหรับ request payloads
- ไม่มี auth / rate limiting / security hardening
- ไม่มี database transaction / concurrency handling — ถ้ามีหลาย request พร้อมกันอาจเกิด race condition ขึ้นได้

แนะนำการปรับปรุง (next steps):
- เปลี่ยนเป็น DB จริง (SQLite / PostgreSQL / MongoDB) เพื่อจัดการ concurrency และ persistence
- เพิ่ม validation (เช่น Joi) และ error handling สำหรับ payloads
- เพิ่ม authentication / authorization สำหรับ endpoints ที่ต้องการ
- เพิ่ม logging (winston / morgan) และ health-check endpoint
- เพิ่ม unit tests (jest + supertest) สำหรับ API endpoints

ถ้าต้องการ ผมสามารถช่วย:
- ย้าย persistence เป็น SQLite หรือ MongoDB
- สร้าง docker-compose เพื่อรัน frontend + backend พร้อมกันได้โดยง่าย
- เพิ่ม unit tests และ API documentation (OpenAPI/Swagger)

---
Author: jamelswift (project contributor)
Date: 2025-11-27
