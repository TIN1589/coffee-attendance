# ☕ CaféShift — Hệ thống Chấm Công & Tính Lương

> MERN Stack · JWT Auth · Role-Based Access · Real-time ready

---

## 📁 Cấu trúc dự án

```
coffee-attendance/
├── server/                         # Node.js + Express API
│   ├── config/
│   │   └── db.js                   # MongoDB Atlas connection
│   ├── controllers/                # Thin layer: request → service → response
│   │   ├── authController.js
│   │   ├── shiftController.js
│   │   ├── payrollController.js
│   │   └── userController.js
│   ├── services/                   ★ Business logic lives HERE
│   │   ├── authService.js          # Login, refresh token, getMe
│   │   ├── shiftService.js         # Shift rules, CRUD, approval workflow
│   │   ├── payrollService.js       # Monthly payroll aggregation
│   │   └── userService.js          # User CRUD + dashboard stats
│   ├── models/
│   │   ├── User.js                 # bcrypt pre-save hook, toSafeObject()
│   │   ├── Shift.js                # Compound unique index (employee+date)
│   │   └── Payroll.js              # Monthly snapshot with upsert
│   ├── routes/
│   │   ├── auth.js
│   │   ├── shifts.js
│   │   ├── payroll.js
│   │   └── users.js
│   ├── middleware/
│   │   ├── auth.js                 # verifyToken + roleCheck factory
│   │   ├── errorHandler.js         # Global error → standard JSON
│   │   └── rateLimiter.js          # Global 200/15min + Auth 10/15min
│   ├── utils/
│   │   ├── salaryCalculator.js     # Single source of truth for rates
│   │   └── generateToken.js        # Access (8h) + Refresh (7d) JWT
│   ├── validations/
│   │   └── validators.js           # express-validator rules
│   ├── .env.example
│   └── server.js
│
└── client/                         # React + Vite frontend
    ├── src/
    │   ├── api/
    │   │   └── axiosConfig.js      # Interceptor: JWT attach + auto-refresh
    │   ├── app/
    │   │   ├── store.js
    │   │   └── slices/
    │   │       ├── authSlice.js    # loginUser, fetchMe, logout
    │   │       └── shiftSlice.js   # Full CRUD + approve/reject thunks
    │   ├── components/
    │   │   ├── common/
    │   │   │   └── Layout.jsx      # Sidebar nav, role-filtered links
    │   │   └── Calendar/
    │   │       └── ShiftModal.jsx  # Radio-card shift picker (no prompt)
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── MySchedule.jsx      # FullCalendar + shift registration
    │   │   ├── TeamSchedule.jsx    # Manager table + inline approve/reject
    │   │   ├── PayrollPage.jsx     # Employee payslip + Manager summary
    │   │   └── AdminDashboard.jsx  # KPI + Recharts bar/pie + activity feed
    │   ├── routes/
    │   │   └── ProtectedRoute.jsx  # Role-guard wrapper
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## ⚙️ Cài đặt & Chạy local

### Bước 1 — Clone / tạo thư mục

```bash
# Nếu dùng git
git clone <your-repo-url> coffee-attendance
cd coffee-attendance

# Hoặc tạo thủ công rồi copy code vào
mkdir coffee-attendance && cd coffee-attendance
```

### Bước 2 — Cài MongoDB Atlas (miễn phí)

1. Truy cập https://cloud.mongodb.com → tạo tài khoản miễn phí
2. Tạo **Cluster M0** (free tier)
3. Tạo **Database User**: username + password
4. Vào **Network Access** → Add IP Address → Allow from anywhere (`0.0.0.0/0`)
5. Vào **Connect** → Drivers → Copy connection string

### Bước 3 — Setup Backend

```bash
cd server
npm install

# Tạo file .env từ example
cp .env.example .env
```

Mở `.env` và điền thông tin:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/coffee-attendance
JWT_SECRET=1f2b23b00f142ec4d95cc0e3a5500cb99f83f35df50f9a1ec3fcbd3d5290491d
JWT_REFRESH_SECRET=357edfb1ede5013856a2804fe5f649020a6ad2305a41b19a4ffb329b717db361
CLIENT_URL=http://localhost:5173
```

```bash
# Chạy server (development với nodemon)
npm run dev

# Output khi thành công:
# 🚀 Server running on port 5000
# ✅ MongoDB connected: cluster0.xxxxx.mongodb.net
```

### Bước 4 — Setup Frontend

```bash
cd ../client
npm install
npm run dev

# Output:
# ➜  Local:   http://localhost:5173/
```

### Bước 5 — Tạo tài khoản Admin đầu tiên

Dùng **Thunder Client** (VSCode extension) hoặc Postman:

```
POST http://localhost:5000/api/users
Authorization: (tạm thời bỏ qua — cần thêm bypass trong dev)
Content-Type: application/json

{
  "name": "Chủ quán",
  "email": "admin@cafe.vn",
  "password": "admin123",
  "role": "admin",
  "position": "phuc_vu"
}
```

> **Tip:** Để tạo user đầu tiên dễ hơn, tạm thời comment dòng
> `router.use(verifyToken)` trong `routes/users.js`, tạo xong thì bỏ comment lại.

---

## 🔐 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Response format (tất cả endpoints)
```json
// Success
{ "success": true, "data": ... }

// Error
{ "success": false, "message": "Mô tả lỗi", "errors": [...] }
```

---

### Auth Endpoints

#### `POST /auth/login`
Đăng nhập, trả về access token + refresh token.

**Request:**
```json
{ "email": "nv@cafe.vn", "password": "123456" }
```

**Response:**
```json
{
  "success": true,
  "accessToken": "eyJhbGci...",
  "refreshToken": "eyJhbGci...",
  "user": { "_id": "...", "name": "Nguyễn A", "role": "employee", "position": "phuc_vu" }
}
```

#### `POST /auth/refresh`
Gia hạn access token bằng refresh token.

**Request:** `{ "refreshToken": "eyJ..." }`

**Response:** `{ "success": true, "accessToken": "eyJ..." }`

#### `GET /auth/me` 🔒
Lấy thông tin user đang đăng nhập.

---

### Shift Endpoints

#### `GET /shifts/my?month=6&year=2025` 🔒 (all roles)
Lấy ca làm của bản thân theo tháng.

#### `POST /shifts` 🔒 (employee+)
Đăng ký ca làm mới.

**Request:**
```json
{
  "date": "2025-06-15",
  "shiftType": "morning",
  "note": "Ghi chú tuỳ chọn"
}
```

**Response:**
```json
{
  "success": true,
  "shift": {
    "_id": "...",
    "date": "2025-06-15T00:00:00.000Z",
    "shiftType": "morning",
    "status": "pending",
    "hours": 6,
    "hourlyRate": 25000,
    "totalPay": 150000
  }
}
```

**Lỗi có thể gặp:**
- `400` — Không được đăng ký ngày quá khứ
- `400` — Không được đăng ký quá 7 ngày tới
- `409` — Đã có ca làm ngày này rồi

#### `DELETE /shifts/:id` 🔒 (employee: chỉ xóa ca pending của mình)

#### `GET /shifts/all?month=6&year=2025&status=pending` 🔒 (manager, admin)
Lấy tất cả ca của mọi nhân viên. Có thể filter theo `status`.

#### `PATCH /shifts/:id/approve` 🔒 (manager, admin)
Duyệt ca làm.

#### `PATCH /shifts/:id/reject` 🔒 (manager, admin)
Từ chối ca làm.

**Request:** `{ "note": "Lý do từ chối (tuỳ chọn)" }`

---

### Payroll Endpoints

#### `GET /payroll/month?month=6&year=2025` 🔒
- Employee → trả về payslip cá nhân
- Manager/Admin → trả về tất cả payrolls

#### `POST /payroll/generate` 🔒 (manager, admin)
Tổng hợp lương tháng từ tất cả ca đã duyệt. **Idempotent** — có thể chạy lại nhiều lần.

**Request:** `{ "month": 6, "year": 2025 }`

---

### User Endpoints

#### `GET /users` 🔒 (admin)
Danh sách tất cả nhân viên.

#### `POST /users` 🔒 (admin)
Tạo tài khoản nhân viên mới.

**Request:**
```json
{
  "name": "Trần Thị B",
  "email": "b@cafe.vn",
  "password": "123456",
  "role": "employee",
  "position": "pha_che"
}
```

#### `PATCH /users/:id` 🔒 (admin)
Cập nhật thông tin / role / trạng thái nhân viên.

**Request (chỉ gửi fields cần thay đổi):**
```json
{ "role": "manager", "isActive": true }
```

#### `GET /users/dashboard` 🔒 (manager, admin)
Thống kê tổng hợp cho dashboard.

---

## 💰 Bảng lương tham chiếu

| Vị trí | Ca | Giờ | Đơn giá/h | Thành tiền/ca |
|--------|-----|-----|-----------|---------------|
| Phục vụ / Thu ngân | Sáng (6–12h) | 6h | 25.000₫ | 150.000₫ |
| Phục vụ / Thu ngân | Chiều (12–17h) | 5h | 23.000₫ | 115.000₫ |
| Phục vụ / Thu ngân | Tối (17–22h) | 5h | 23.000₫ | 115.000₫ |
| Pha chế | Sáng (6–12h) | 6h | 30.000₫ | 180.000₫ |
| Pha chế | Chiều (12–17h) | 5h | 28.000₫ | 140.000₫ |
| Pha chế | Tối (17–22h) | 5h | 28.000₫ | 140.000₫ |

> Lương được snapshot tại thời điểm tạo ca — không bị ảnh hưởng nếu đổi bảng giá sau.

---

## 🧪 Test cases (Thunder Client / Postman)

### TC-01: Login thành công
```
POST /api/auth/login
Body: { "email": "admin@cafe.vn", "password": "admin123" }
Expected: 200 · success: true · accessToken có trong response
```

### TC-02: Login sai mật khẩu
```
POST /api/auth/login
Body: { "email": "admin@cafe.vn", "password": "saimk" }
Expected: 401 · success: false · message: "Invalid credentials"
```

### TC-03: Truy cập route có bảo vệ không có token
```
GET /api/shifts/my
Headers: (không có Authorization)
Expected: 401 · message: "No token provided"
```

### TC-04: Nhân viên đăng ký ca hợp lệ
```
POST /api/shifts
Authorization: Bearer <employee_token>
Body: { "date": "<ngày mai>", "shiftType": "morning" }
Expected: 201 · shift.status = "pending" · shift.totalPay = 150000
```

### TC-05: Đăng ký ca ngày quá khứ (phải fail)
```
POST /api/shifts
Body: { "date": "2020-01-01", "shiftType": "morning" }
Expected: 400 · message: "Cannot register shift for a past date"
```

### TC-06: Đăng ký trùng ca cùng ngày (phải fail)
```
POST /api/shifts 2 lần với cùng date
Expected lần 2: 409 · message chứa "Duplicate value for field: employeeId"
```

### TC-07: Đăng ký ca quá 7 ngày (phải fail)
```
POST /api/shifts
Body: { "date": "<10 ngày sau>", "shiftType": "morning" }
Expected: 400 · message: "Cannot register shifts more than 7 days ahead"
```

### TC-08: Employee cố truy cập /shifts/all (phải fail)
```
GET /api/shifts/all
Authorization: Bearer <employee_token>
Expected: 403 · message chứa "Access denied"
```

### TC-09: Manager duyệt ca
```
PATCH /api/shifts/:id/approve
Authorization: Bearer <manager_token>
Expected: 200 · shift.status = "approved"
```

### TC-10: Tổng hợp lương tháng
```
POST /api/payroll/generate
Authorization: Bearer <manager_token>
Body: { "month": 6, "year": 2025 }
Expected: 200 · count > 0 · mỗi payroll có totalPay > 0
```

### TC-11: Rate limit brute force login
```
POST /api/auth/login (gửi 11 lần liên tiếp với sai password)
Expected lần 11: 429 · message: "Too many login attempts"
```

### TC-12: Refresh token hết hạn / sai
```
POST /api/auth/refresh
Body: { "refreshToken": "token_sai" }
Expected: 401 · message: "Invalid refresh token"
```

---

## 🚀 Deploy lên production

### Backend → Render.com

1. Push code lên GitHub (chỉ thư mục `server/`)
2. Tạo **Web Service** mới trên render.com
3. Build command: `npm install`
4. Start command: `node server.js`
5. Thêm **Environment Variables** (giống `.env` nhưng với giá trị production):
   - `MONGODB_URI` = connection string MongoDB Atlas
   - `JWT_SECRET` = chuỗi random dài 64 ký tự
   - `JWT_REFRESH_SECRET` = chuỗi random dài 64 ký tự khác
   - `CLIENT_URL` = https://your-app.vercel.app
   - `NODE_ENV` = production

### Frontend → Vercel

1. Push code lên GitHub (thư mục `client/`)
2. Import project trên vercel.com
3. Framework: **Vite**
4. Thêm **Environment Variable**:
   - `VITE_API_URL` = https://your-server.onrender.com/api
5. Sửa `axiosConfig.js`:
   ```js
   baseURL: import.meta.env.VITE_API_URL || '/api'
   ```

### Database → MongoDB Atlas

- Free tier M0 cluster đủ dùng cho production nhỏ (~512MB)
- Bật **MongoDB Atlas Backup** nếu dữ liệu quan trọng
- Tạo **Database User** riêng cho production, không dùng chung với dev

---

## 🔧 VSCode Extensions khuyến nghị

| Extension | Mục đích |
|-----------|----------|
| Thunder Client | Test API ngay trong VSCode |
| MongoDB for VS Code | Xem/query database |
| ESLint | Lint JS/JSX |
| Prettier | Format code tự động |
| GitLens | Git history visualization |
| Auto Rename Tag | Đổi tên JSX tags |
| Tailwind CSS IntelliSense | Autocomplete class names |

---

## 🗺️ Roadmap phát triển

- [ ] **v1.1** — Xuất PDF phiếu lương (react-pdf)
- [ ] **v1.2** — Thông báo real-time khi ca được duyệt (Socket.io)
- [ ] **v1.3** — GPS check-in/check-out tại quán
- [ ] **v1.4** — Shift swap: nhân viên đề xuất đổi ca
- [ ] **v2.0** — Multi-branch: quản lý nhiều cơ sở
- [ ] **v2.1** — Mobile PWA
- [ ] **v2.2** — Auto-email phiếu lương cuối tháng (Nodemailer)
