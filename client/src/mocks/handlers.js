import { http, HttpResponse } from 'msw';

// ── Mock data ────────────────────────────────────────────────

const MOCK_USERS = {
  employee: {
    _id: 'user-001',
    name: 'Nguyễn Văn An',
    email: 'an@coffee.vn',
    role: 'employee',
    position: 'barista',
    hourlyRate: 35000,
  },
  manager: {
    _id: 'user-002',
    name: 'Trần Thị Bình',
    email: 'binh@coffee.vn',
    role: 'manager',
    position: 'shift_leader',
    hourlyRate: 50000,
  },
  admin: {
    _id: 'user-003',
    name: 'Admin Coffee',
    email: 'admin@coffee.vn',
    role: 'admin',
    position: 'manager',
    hourlyRate: 70000,
  },
};

// User hiện tại đang giả lập (đổi thành 'manager' hoặc 'admin' để test role)
let CURRENT_ROLE = 'employee';

const today = new Date();
const y = today.getFullYear();
const m = String(today.getMonth() + 1).padStart(2, '0');

const MOCK_SHIFTS = [
  { _id: 's1', date: `${y}-${m}-01T00:00:00.000Z`, shiftType: 'morning',   status: 'approved', totalPay: 280000, hours: 8 },
  { _id: 's2', date: `${y}-${m}-03T00:00:00.000Z`, shiftType: 'afternoon', status: 'approved', totalPay: 280000, hours: 8 },
  { _id: 's3', date: `${y}-${m}-05T00:00:00.000Z`, shiftType: 'evening',   status: 'pending',  totalPay: 280000, hours: 8 },
  { _id: 's4', date: `${y}-${m}-07T00:00:00.000Z`, shiftType: 'morning',   status: 'approved', totalPay: 280000, hours: 8 },
  { _id: 's5', date: `${y}-${m}-10T00:00:00.000Z`, shiftType: 'off',       status: 'approved', totalPay: 0,      hours: 0 },
  { _id: 's6', date: `${y}-${m}-12T00:00:00.000Z`, shiftType: 'afternoon', status: 'rejected', totalPay: 0,      hours: 8 },
];

const MOCK_TEAM_SHIFTS = [
  ...MOCK_SHIFTS,
  { _id: 't1', date: `${y}-${m}-02T00:00:00.000Z`, shiftType: 'morning',   status: 'pending',  totalPay: 400000, hours: 8, employeeId: MOCK_USERS.manager },
  { _id: 't2', date: `${y}-${m}-04T00:00:00.000Z`, shiftType: 'afternoon', status: 'approved', totalPay: 400000, hours: 8, employeeId: MOCK_USERS.manager },
];

const MOCK_PAYROLL = {
  _id: 'pr-001',
  employeeId: MOCK_USERS.employee,
  month: today.getMonth() + 1,
  year: y,
  totalHours: 40,
  totalPay: 1400000,
  status: 'confirmed',
  shifts: [
    { shiftId: 's1', date: `${y}-${m}-01T00:00:00.000Z`, shiftType: 'morning',   hours: 8, pay: 280000 },
    { shiftId: 's2', date: `${y}-${m}-03T00:00:00.000Z`, shiftType: 'afternoon', hours: 8, pay: 280000 },
    { shiftId: 's4', date: `${y}-${m}-07T00:00:00.000Z`, shiftType: 'morning',   hours: 8, pay: 280000 },
    { shiftId: 's7', date: `${y}-${m}-14T00:00:00.000Z`, shiftType: 'evening',   hours: 8, pay: 280000 },
    { shiftId: 's8', date: `${y}-${m}-16T00:00:00.000Z`, shiftType: 'afternoon', hours: 8, pay: 280000 },
  ],
};

const MOCK_TEAM_PAYROLLS = [
  MOCK_PAYROLL,
  {
    _id: 'pr-002',
    employeeId: MOCK_USERS.manager,
    month: today.getMonth() + 1,
    year: y,
    totalHours: 48,
    totalPay: 2400000,
    status: 'paid',
    shifts: [],
  },
  {
    _id: 'pr-003',
    employeeId: { _id: 'user-004', name: 'Lê Văn Cường', position: 'cashier' },
    month: today.getMonth() + 1,
    year: y,
    totalHours: 32,
    totalPay: 960000,
    status: 'draft',
    shifts: [],
  },
];

// ── Handlers ─────────────────────────────────────────────────

export const handlers = [

  // POST /api/auth/login
  http.post('/api/auth/login', async ({ request }) => {
    const { email } = await request.json();
    // Chọn role dựa vào email để test nhiều role
    if (email.includes('admin'))        CURRENT_ROLE = 'admin';
    else if (email.includes('manager')) CURRENT_ROLE = 'manager';
    else                                CURRENT_ROLE = 'employee';

    return HttpResponse.json({
      accessToken:  'mock-access-token',
      refreshToken: 'mock-refresh-token',
      user: MOCK_USERS[CURRENT_ROLE],
    });
  }),

  // GET /api/auth/me
  http.get('/api/auth/me', () => {
    return HttpResponse.json({ user: MOCK_USERS[CURRENT_ROLE] });
  }),

  // POST /api/auth/refresh
  http.post('/api/auth/refresh', () => {
    return HttpResponse.json({ accessToken: 'mock-access-token-refreshed' });
  }),

  // POST /api/auth/logout
  http.post('/api/auth/logout', () => {
    return HttpResponse.json({ message: 'Logged out' });
  }),

  // GET /api/shifts/my — lịch cá nhân
  http.get('/api/shifts/my', () => {
    return HttpResponse.json({ shifts: MOCK_SHIFTS });
  }),

  // GET /api/shifts — lịch team (manager/admin)
  http.get('/api/shifts', () => {
    return HttpResponse.json({ shifts: MOCK_TEAM_SHIFTS });
  }),

  // POST /api/shifts — tạo ca mới
  http.post('/api/shifts', async ({ request }) => {
    const body = await request.json();
    const newShift = {
      _id: `s-${Date.now()}`,
      ...body,
      status: 'pending',
      totalPay: 280000,
      hours: 8,
    };
    MOCK_SHIFTS.push(newShift);
    return HttpResponse.json({ shift: newShift }, { status: 201 });
  }),

  // PATCH /api/shifts/:id/approve
  http.patch('/api/shifts/:id/approve', ({ params }) => {
    const shift = MOCK_TEAM_SHIFTS.find((s) => s._id === params.id);
    if (shift) shift.status = 'approved';
    return HttpResponse.json({ shift });
  }),

  // PATCH /api/shifts/:id/reject
  http.patch('/api/shifts/:id/reject', ({ params }) => {
    const shift = MOCK_TEAM_SHIFTS.find((s) => s._id === params.id);
    if (shift) shift.status = 'rejected';
    return HttpResponse.json({ shift });
  }),

  // DELETE /api/shifts/:id
  http.delete('/api/shifts/:id', () => {
    return HttpResponse.json({ message: 'Deleted' });
  }),

  // GET /api/payroll/month — lương tháng
  http.get('/api/payroll/month', ({ request }) => {
    const url = new URL(request.url);
    const role = CURRENT_ROLE;
    if (role === 'manager' || role === 'admin') {
      return HttpResponse.json({ payrolls: MOCK_TEAM_PAYROLLS });
    }
    return HttpResponse.json({ payroll: MOCK_PAYROLL });
  }),

  // POST /api/payroll/generate
  http.post('/api/payroll/generate', () => {
    return HttpResponse.json({ message: 'Payroll generated', count: 3 });
  }),

  // GET /api/admin/stats — dashboard stats
  http.get('/api/admin/stats', () => {
    return HttpResponse.json({
      totalEmployees: 12,
      totalShiftsThisMonth: 48,
      pendingApprovals: 5,
      totalPayrollThisMonth: 18500000,
    });
  }),

  // GET /api/employees
  http.get('/api/employees', () => {
    return HttpResponse.json({
      employees: Object.values(MOCK_USERS),
    });
  }),
];
