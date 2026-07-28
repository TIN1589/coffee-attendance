/**
 * seedData.js — Script tạo dữ liệu nhân viên & ca làm mẫu để kiểm thử.
 *
 * Cách dùng:
 *   node scripts/seedData.js
 */

'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Shift = require('../models/Shift');
const { calculateShiftPay } = require('../utils/salaryCalculator');

const { MONGODB_URI } = process.env;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI không tìm thấy trong .env');
  process.exit(1);
}

const SAMPLE_USERS = [
  {
    name: 'Admin Hệ Thống',
    email: 'admin@cafe.vn',
    password: 'password123',
    role: 'admin',
    position: 'admin_system',
    isActive: true,
  },
  {
    name: 'Nguyễn Văn Quản Lý',
    email: 'quanly@cafe.vn',
    password: 'password123',
    role: 'manager',
    position: 'quan_ly',
    isActive: true,
  },
  {
    name: 'Trần Thị Pha Chế',
    email: 'phache@cafe.vn',
    password: 'password123',
    role: 'employee',
    position: 'pha_che',
    isActive: true,
  },
  {
    name: 'Lê Văn Thu Ngân',
    email: 'thungan@cafe.vn',
    password: 'password123',
    role: 'employee',
    position: 'thu_ngan',
    isActive: true,
  },
  {
    name: 'Phạm Hoàng Phục Vụ',
    email: 'phucvu@cafe.vn',
    password: 'password123',
    role: 'employee',
    position: 'phuc_vu',
    isActive: true,
  },
  {
    name: 'Hoàng Thị Phục Vụ 2',
    email: 'phucvu2@cafe.vn',
    password: 'password123',
    role: 'employee',
    position: 'phuc_vu',
    isActive: true,
  },
];

async function seedData() {
  console.log('🔌 Kết nối CSDL MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Đã kết nối MongoDB thành công.');

  console.log('👥 Đang kiểm tra & tạo tài khoản mẫu...');
  const createdUsers = [];

  for (const uData of SAMPLE_USERS) {
    let user = await User.findOne({ email: uData.email });
    if (!user) {
      user = await User.create(uData);
      console.log(`  ➕ Tạo mới: ${user.name} (${user.email}) - Role: ${user.role} - Position: ${user.position}`);
    } else {
      user.role = uData.role;
      user.position = uData.position;
      await user.save();
      console.log(`  ℹ️ Đã tồn tại: ${user.name} (${user.email}) - Đã cập nhật role/position.`);
    }
    createdUsers.push(user);
  }

  // Tạo ca làm mẫu cho cả tháng hiện tại và tháng sau cho nhân viên (employee)
  console.log('\n📅 Đang tạo ca làm mẫu cho tháng hiện tại & tháng tiếp theo...');
  const employees = createdUsers.filter((u) => u.role === 'employee');
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed

  const shiftTypes = ['morning', 'afternoon', 'evening'];
  let shiftCount = 0;

  // Lặp qua tháng hiện tại và tháng sau
  for (let mOffset = 0; mOffset <= 1; mOffset++) {
    const targetMonth = month + mOffset;
    for (const emp of employees) {
      for (let day = 1; day <= 12; day += 2) {
        const shiftDate = new Date(Date.UTC(year, targetMonth, day));
        const sType = shiftTypes[(day + emp.name.length) % shiftTypes.length];
        const { hours, hourlyRate, totalPay } = calculateShiftPay(emp.position, sType);

        const existingShift = await Shift.findOne({ employeeId: emp._id, date: shiftDate });
        if (!existingShift) {
          await Shift.create({
            employeeId: emp._id,
            date: shiftDate,
            shiftType: sType,
            hours,
            hourlyRate,
            totalPay,
            status: day % 4 === 0 ? 'pending' : 'approved',
          });
          shiftCount++;
        }
      }
    }
  }

  console.log(`✅ Đã tạo tổng cộng ${shiftCount} ca làm mẫu cho tháng này và tháng sau.`);
  console.log('\n🎉 ĐÃ KHỞI TẠO DỮ LIỆU TEST THÀNH CÔNG!');
}

seedData()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Lỗi seed data:', err);
    process.exit(1);
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
