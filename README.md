# project-frontend

Simple static frontend for the Unified IoT Dashboard (prototype).

Run instructions (PowerShell / Windows):

1) Quick open in browser (no server):
```powershell
cd 'C:\frontend_prefinal\project-frontend_prefinal\frontend'
Start-Process .\index.html
```

2) Serve static files with Python (if Python installed):
```powershell
cd 'C:\frontend_prefinal\project-frontend_prefinal\frontend'
py -m http.server 8000
# open http://localhost:8000
```

3) Use Node-based static server and json-server for a mock API (recommended):
```powershell
cd 'C:\frontend_prefinal\project-frontend_prefinal'
npm install
npm run dev
```

The `dev` script starts both a static server on port 8000 and json-server mock API on port 3000.

Notes:
- This project currently uses `app.js` and will try to fetch the API from `http://localhost:3000/api` and fallback to mock DOM data if the API isn't available.
- The mock API is defined in `db.json` and `routes.json`.

Testing (Backend & Frontend)
----------------------------
นี่เป็นขั้นตอนสำหรับการทดสอบทั้งฝั่ง Backend และ Frontend (PowerShell / Windows):

1) เตรียม environment:
```powershell
cd 'C:\frontend_prefinal\project-frontend_prefinal'
npm install
npm --prefix backend install
```

2) รัน backend (สองทางเลือก):
- แบบ dev (nodemon, auto reload เวลาแก้ไฟล์):
```powershell
cd 'C:\frontend_prefinal\project-frontend_prefinal\backend'
npm run dev
```
- หรือรันแบบ production/ไม่ auto-reload:
```powershell
npm run start
```

3) รัน frontend (static files):
```powershell
cd 'C:\frontend_prefinal\project-frontend_prefinal'
npm run start
# หรือ
npx http-server ./frontend -p 8000
```

4) (เลือก) รันทั้ง frontend + backend พร้อมกัน (ใน terminal เดียว):
```powershell
cd 'C:\frontend_prefinal\project-frontend_prefinal'
# ถ้าต้องการใช้ nodemon, เรียก backend-dev แยก แล้ว start frontend
npx concurrently "npm --prefix backend run dev" "npm run start"
```

5) ตรวจสอบว่า backend ทำงานและตอบกลับ:
```powershell
Invoke-RestMethod 'http://localhost:3000/api/overview'
```

6) ติดตาม JWT (Login) และทดสอบ endpoint ที่ต้อง auth:
- Login (รับ token):
```powershell
$loginRes = Invoke-RestMethod -Uri 'http://localhost:3000/api/auth/login' -Method Post -ContentType 'application/json' -Body '{"username":"demo","password":"password"}'
$token = $loginRes.token
Write-Host "JWT=$token"
```
- ใช้ token เรียก API ที่ต้องการ (ตัวอย่าง simulate):
```powershell
Invoke-RestMethod -Uri 'http://localhost:3000/api/sensor/simulate' -Method Post -ContentType 'application/json' -Headers @{ Authorization = "Bearer $token" } -Body '{"mode":"simulation","value":31}'
```
- คำสั่งควบคุมอุปกรณ์ (ตัวอย่าง):
```powershell
Invoke-RestMethod -Uri 'http://localhost:3000/api/device/A/command' -Method Post -ContentType 'application/json' -Headers @{ Authorization = "Bearer $token" } -Body '{"command":"on","user":"user_demo"}'
```

7) ทดสอบ UI (frontend):
- เปิด http://localhost:8000
- ถ้าต้องการทดสอบ UI ที่เรียก API ที่ต้องมี JWT ให้เซ็ต token ใน browser localStorage (DevTools > Console):
```js
localStorage.setItem('token', '<paste-your-jwt-here>')
```
- หรือเปลี่ยน `frontend/app.js` ให้แนบ header Authorization โดยอ่าน token จาก localStorage (ตัวอย่าง):
```js
const token = localStorage.getItem('token');
fetch(`${API_BASE}/sensor/simulate`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify({ mode, value }) })
```

8) ตรวจสอบ logs และข้อมูลอ้างอิง:
- ดู `backend/data.json` เพื่อเช็กค่า overview, devices และ logs ที่เปลี่ยน
- ดู server console (console ที่รัน backend) เพื่อหา error หรือ log

9) ตัวอย่างสคริปท์ทดสอบ (Node/axios):
```js
// test/test-api.js
const axios = require('axios');
async function run() {
	const login = await axios.post('http://localhost:3000/api/auth/login', { username: 'demo', password: 'password' });
	const token = login.data.token;
	console.log('token', token);
	const sim = await axios.post('http://localhost:3000/api/sensor/simulate', { mode: 'simulation', value: 31 }, { headers: { Authorization: `Bearer ${token}` } });
	console.log('simulate res', sim.data);
}
run().catch(e => console.error(e));
```

10) Troubleshooting (ปัญหาทั่วไป):
- ถ้า `Invoke-RestMethod` บอก "Unable to connect to the remote server": ตรวจสอบ port 3000 ว่ากำลังฟังหรือไม่
	- PowerShell: `Get-NetTCPConnection -LocalPort 3000` หรือ `Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess`
- ถ้าเจอ 401 Unauthorized: ตรวจสอบ token (ไม่ถูก/หมดอายุ/ไม่ได้แนบ header) และตรวจสอบว่าเซิร์ฟเวอร์กำลังทำงาน
- ถ้า frontend ไม่ตอบ: ตรวจสอบค่า `API_BASE` ใน `frontend/app.js` ว่าเป็น `http://localhost:3000/api`
- ถ้า data.json ไม่เปลี่ยน: ตรวจสอบ permission การเขียนไฟล์ และ process ที่กำลังแก้ไฟล์พร้อมกัน

หากต้องการ ผมสามารถเพิ่มตัวอย่างการเรียก JWT ใน UI แบบอัตโนมัติ (เช่น login form ไปเก็บ token ใน localStorage) หรือเพิ่ม `Postman` collection สำหรับทดสอบ endpoints ได้ครับ

