<div align="center">

<img src="https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/coffee.svg" width="80" height="80" alt="CaféShift Logo" />

# ☕ CaféShift

### Hệ thống Chấm Công & Tính Lương cho Quán Cà Phê

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://mongodb.com)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-MIT-F97316?style=for-the-badge)](LICENSE)

**[📖 Tài liệu API](#-api-documentation) · [🚀 Hướng dẫn cài đặt](#️-cài-đặt--chạy-local) · [🗺️ Roadmap](#️-roadmap)**

</div>

---

## 📌 Giới thiệu

**CaféShift** là ứng dụng quản lý chấm công và tính lương dành riêng cho quán cà phê, được xây dựng trên kiến trúc **MERN Stack** với hệ thống phân quyền 3 cấp (Employee / Manager / Admin).

Nhân viên tự đăng ký ca làm trên lịch, quản lý duyệt/từ chối, hệ thống tự động tổng hợp lương cuối tháng.

---

## ✨ Tính năng chính

| Phân hệ | Chức năng |
|---------|-----------|
| 🔐 **Xác thực** | Đăng nhập JWT · Auto-refresh token · Rate limiting chống brute-force |
| 📅 **Lịch làm việc** | Đăng ký ca bằng FullCalendar · Giới hạn 7 ngày tới · Chống trùng ca |
| ✅ **Duyệt ca** | Manager duyệt / từ chối inline với lý do · Realtime UI update |
| 💰 **Bảng lương** | Tự động tính từ ca đã duyệt · Snapshot lương tại thời điểm tạo · Xuất theo tháng |
| 📊 **Dashboard** | KPI cards · Biểu đồ Recharts (Bar + Pie) · Activity feed |
| 👥 **Quản lý NV** | Admin tạo / cập nhật tài khoản · Phân quyền · Kích hoạt/vô hiệu hoá |

---

## 🛠️ Tech Stack

<table>
<tr>
<td valign="top" width="50%">

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express 4
- **Database**: MongoDB Atlas + Mongoose 8
- **Auth**: JWT (access 8h · refresh 7d)
- **Security**: Helmet · CORS · express-rate-limit
- **Validation**: express-validator
- **Hashing**: bcryptjs (12 rounds)

</td>
<td valign="top" width="50%">

### Frontend
- **Framework**: React 18 + Vite 5
- **State**: Redux Toolkit · react-redux
- **Routing**: React Router v6
- **HTTP**: Axios (interceptor auto-refresh)
- **UI**: Tailwind CSS · Lucide Icons
- **Calendar**: FullCalendar 6
- **Charts**: Recharts
- **Notifications**: react-hot-toast

</td>
</tr>
</table>

---

## 🏗️ Kiến trúc dự án

```
coffee-attendance/
├── 📁 server/                     # Express API
│   ├── config/db.js               # MongoDB connection
│   ├── controllers/               # Request → Service → Response (thin layer)
│   ├── services/              ★   # Business logic (core layer)
│   │   ├── authService.js         # Login, refresh token, getMe
│   │   ├── shiftService.js        # Shift rules, CRUD, approval workflow
│   │   ├── payrollService.js      # Monthly payroll aggregation (upsert)
│   │   └── userService.js         # User CRUD + dashboard stats
│   ├── models/                    # Mongoose schemas
│   │   ├── User.js                # bcrypt pre-save · toSafeObject()
│   │   ├── Shift.js               # Compound unique index (employee+date)
│   │   └── Payroll.js             # Monthly snapshot
│   ├── routes/                    # Express routers
│   ├── middleware/
│   │   ├── auth.js                # verifyToken + roleCheck factory
│   │   ├── errorHandler.js        # Global error → standard JSON
│   │   └── rateLimiter.js         # Global 200/15min · Auth 10/15min
│   ├── utils/
│   │   ├── salaryCalculator.js    # Single source of truth for rates
│   │   └── generateToken.js       # JWT access + refresh
│   ├── validations/validators.js  # Input validation rules
│   └── server.js
│
└── 📁 client/                     # React + Vite SPA
    └── src/
        ├── api/axiosConfig.js     # JWT attach · auto-refresh interceptor
        ├── app/
        │   ├── store.js
        │   └── slices/            # authSlice · shiftSlice
        ├── components/
        │   ├── common/Layout.jsx  # Sidebar · role-filtered nav
        │   └── Calendar/
        │       └── ShiftModal.jsx # Radio-card shift picker
        └── pages/
            ├── LoginPage.jsx
            ├── MySchedule.jsx     # FullCalendar + shift registration
            ├── TeamSchedule.jsx   # Manager approval table
            ├── PayrollPage.jsx    # Employee payslip + Manager summary
            └── AdminDashboard.jsx # KPI + Charts + Activity feed
```

---

## ⚙️ Cài đặt & Chạy local

### Yêu cầu
- Node.js `≥ 18`
- npm `≥ 9`
- MongoDB Atlas account (miễn phí) hoặc MongoDB local

### Bước 1 — Clone repo

```bash
git clone https://github.com/<your-username>/coffee-attendance.git
cd coffee-attendance
```

### Bước 2 — Cấu hình Backend

```bash
cd server
npm install

# Tạo file .env từ template
cp .env.example .env
```

Mở `server/.env` và điền thông tin:

```env
PORT=5000
NODE_ENV=development

# MongoDB Atlas connection string
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/coffee-attendance

# JWT secrets — generate bằng: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=your_64_char_secret_here
JWT_REFRESH_SECRET=your_other_64_char_secret_here

CLIENT_URL=http://localhost:5173
```

```bash
npm run dev
# ✅ Output: 🚀 Server running on port 5000
#           ✅ MongoDB connected: cluster0.xxxxx.mongodb.net
```

### Bước 3 — Cấu hình Frontend

```bash
cd ../client
npm install
npm run dev
# ✅ Output: ➜  Local: http://localhost:5173/
```

### Bước 4 — Tạo tài khoản Admin đầu tiên

> **Lưu ý:** Tạm thời comment dòng `router.use(verifyToken)` trong `server/routes/users.js`, gọi API tạo admin, rồi bỏ comment lại.

```bash
curl -X POST http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Chủ quán",
    "email": "admin@cafe.vn",
    "password": "admin123",
    "role": "admin",
    "position": "phuc_vu"
  }'
```

---

## 🔐 Hệ thống phân quyền

| Quyền | Employee | Manager | Admin |
|-------|:--------:|:-------:|:-----:|
| Xem lịch của mình | ✅ | ✅ | ✅ |
| Đăng ký / xóa ca | ✅ | ✅ | ✅ |
| Xem lịch tất cả NV | ❌ | ✅ | ✅ |
| Duyệt / từ chối ca | ❌ | ✅ | ✅ |
| Xem Dashboard | ❌ | ✅ | ✅ |
| Tổng hợp lương | ❌ | ✅ | ✅ |
| Quản lý tài khoản | ❌ | ❌ | ✅ |

---

## 📖 API Documentation

**Base URL:** `http://localhost:5000/api`

**Response format:**
```json
// ✅ Success
{ "success": true, "data": "..." }

// ❌ Error
{ "success": false, "message": "Mô tả lỗi", "errors": [] }
```

<details>
<summary><b>🔐 Auth Endpoints</b></summary>

#### `POST /auth/login`
```json
// Request
{ "email": "nv@cafe.vn", "password": "123456" }

// Response 200
{
  "success": true,
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...",
  "user": { "_id": "...", "name": "Nguyễn A", "role": "employee", "position": "phuc_vu" }
}
```

#### `POST /auth/refresh`
```json
// Request
{ "refreshToken": "eyJ..." }

// Response 200
{ "success": true, "accessToken": "eyJ..." }
```

#### `GET /auth/me` 🔒
Trả về thông tin user đang đăng nhập.

</details>

<details>
<summary><b>📅 Shift Endpoints</b></summary>

#### `GET /shifts/my?month=7&year=2026` 🔒 *(all roles)*
Lấy ca làm của bản thân theo tháng.

#### `POST /shifts` 🔒 *(all roles)*
```json
// Request
{ "date": "2026-07-25", "shiftType": "morning", "note": "Ghi chú" }

// Response 201
{
  "success": true,
  "shift": {
    "date": "2026-07-25T00:00:00.000Z",
    "shiftType": "morning",
    "status": "pending",
    "hours": 6,
    "hourlyRate": 25000,
    "totalPay": 150000
  }
}
```

**Lỗi có thể gặp:**
- `400` — Ngày quá khứ / Quá 7 ngày tới
- `409` — Đã có ca làm ngày này

#### `DELETE /shifts/:id` 🔒 *(employee: chỉ ca pending của mình)*

#### `GET /shifts/all?month=7&year=2026&status=pending` 🔒 *(manager, admin)*

#### `PATCH /shifts/:id/approve` 🔒 *(manager, admin)*

#### `PATCH /shifts/:id/reject` 🔒 *(manager, admin)*
```json
{ "note": "Lý do từ chối" }
```

</details>

<details>
<summary><b>💰 Payroll Endpoints</b></summary>

#### `GET /payroll/month?month=7&year=2026` 🔒
- **Employee** → payslip cá nhân
- **Manager/Admin** → tất cả payrolls

#### `POST /payroll/generate` 🔒 *(manager, admin)*
**Idempotent** — an toàn khi chạy lại nhiều lần (upsert).
```json
{ "month": 7, "year": 2026 }
```

</details>

<details>
<summary><b>👥 User Endpoints</b></summary>

#### `GET /users` 🔒 *(admin)*

#### `POST /users` 🔒 *(admin)*
```json
{
  "name": "Trần Thị B",
  "email": "b@cafe.vn",
  "password": "123456",
  "role": "employee",
  "position": "pha_che"
}
```

#### `PATCH /users/:id` 🔒 *(admin)*
```json
{ "role": "manager", "isActive": true }
```

#### `GET /users/dashboard` 🔒 *(manager, admin)*

</details>

---

## 💰 Bảng lương tham chiếu

| Vị trí | Ca sáng (6–12h) | Ca chiều (12–17h) | Ca tối (17–22h) |
|--------|:-----------:|:------------:|:-----------:|
| Phục vụ | 6h × 25.000₫ = **150.000₫** | 5h × 23.000₫ = **115.000₫** | 5h × 24.000₫ = **120.000₫** |
| Thu ngân | 6h × 25.000₫ = **150.000₫** | 5h × 23.000₫ = **115.000₫** | 5h × 24.000₫ = **120.000₫** |
| Pha chế | 6h × 30.000₫ = **180.000₫** | 5h × 28.000₫ = **140.000₫** | 5h × 29.000₫ = **145.000₫** |

> 💡 Lương được **snapshot tại thời điểm tạo ca** — thay đổi bảng giá sau không ảnh hưởng ca cũ.

---

## 🧪 Test Cases

<details>
<summary>Xem danh sách test cases</summary>

| TC | Endpoint | Input | Expected |
|----|----------|-------|----------|
| TC-01 | `POST /auth/login` | Email + pass đúng | `200` · accessToken có mặt |
| TC-02 | `POST /auth/login` | Pass sai | `401` · "Invalid credentials" |
| TC-03 | `GET /shifts/my` | Không có token | `401` · "No token provided" |
| TC-04 | `POST /shifts` | Ngày hợp lệ | `201` · status="pending" |
| TC-05 | `POST /shifts` | Ngày quá khứ | `400` · "Cannot register shift for a past date" |
| TC-06 | `POST /shifts` | Trùng ngày | `409` · "Đã đăng ký ca làm cho ngày này" |
| TC-07 | `POST /shifts` | Quá 7 ngày tới | `400` · "Cannot register shifts more than 7 days ahead" |
| TC-08 | `GET /shifts/all` | Employee token | `403` · "Access denied" |
| TC-09 | `PATCH /shifts/:id/approve` | Manager token | `200` · status="approved" |
| TC-10 | `POST /payroll/generate` | Manager token | `200` · count > 0 |
| TC-11 | `POST /auth/login` | 11 lần sai liên tiếp | `429` · "Too many login attempts" |
| TC-12 | `POST /auth/refresh` | Token sai | `401` · "Invalid refresh token" |

</details>

---

## 🚀 Deploy lên Production

<details>
<summary><b>Backend → Render.com</b></summary>

1. Tạo **Web Service** mới, chọn repo GitHub
2. **Root directory**: `server`
3. **Build command**: `npm install`
4. **Start command**: `node server.js`
5. Thêm **Environment Variables**:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Connection string MongoDB Atlas |
| `JWT_SECRET` | 64-char random string |
| `JWT_REFRESH_SECRET` | 64-char random string (khác JWT_SECRET) |
| `CLIENT_URL` | `https://your-app.vercel.app` |

</details>

<details>
<summary><b>Frontend → Vercel</b></summary>

1. Import repo trên **vercel.com**
2. **Root directory**: `client`
3. **Framework**: Vite
4. Thêm Environment Variable:

| Key | Value |
|-----|-------|
| `VITE_API_URL` | `https://your-server.onrender.com/api` |

5. Cập nhật `client/src/api/axiosConfig.js`:
```js
baseURL: import.meta.env.VITE_API_URL || '/api'
```

</details>

---

## 🗺️ Roadmap

- [ ] **v1.1** — Xuất PDF phiếu lương (`@react-pdf/renderer`)
- [ ] **v1.2** — Thông báo real-time khi ca được duyệt (Socket.io)
- [ ] **v1.3** — Đăng ký ca hàng loạt (bulk shift registration)
- [ ] **v1.4** — Shift swap: nhân viên đề xuất đổi ca
- [ ] **v2.0** — Multi-branch: quản lý nhiều cơ sở
- [ ] **v2.1** — Mobile PWA
- [ ] **v2.2** — Auto-email phiếu lương (Nodemailer)

---

## 🔧 VSCode Extensions khuyến nghị

| Extension | Mục đích |
|-----------|----------|
| [Thunder Client](https://marketplace.visualstudio.com/items?itemName=rangav.vscode-thunder-client) | Test API ngay trong VSCode |
| [MongoDB for VS Code](https://marketplace.visualstudio.com/items?itemName=mongodb.mongodb-vscode) | Xem/query database |
| [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) | Lint JS/JSX |
| [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode) | Format code tự động |
| [GitLens](https://marketplace.visualstudio.com/items?itemName=eamodio.gitlens) | Git history |
| [Tailwind CSS IntelliSense](https://marketplace.visualstudio.com/items?itemName=bradlc.vscode-tailwindcss) | Autocomplete classes |

---

## 🤝 Đóng góp

Mọi contribution đều được hoan nghênh! Vui lòng đọc [CONTRIBUTING.md](CONTRIBUTING.md) trước khi mở Pull Request.

---

## 📄 License

Dự án được cấp phép theo [MIT License](LICENSE).

---

<div align="center">

Made with ❤️ for Vietnamese coffee shop owners

**[⬆ Về đầu trang](#-caféshift)**

</div>
