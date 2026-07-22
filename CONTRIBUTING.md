# Hướng dẫn Đóng góp — CaféShift

Cảm ơn bạn đã quan tâm đến việc đóng góp cho **CaféShift**! 🎉

---

## 📋 Mục lục

- [Báo cáo lỗi](#-báo-cáo-lỗi)
- [Đề xuất tính năng](#-đề-xuất-tính-năng)
- [Quy trình Pull Request](#-quy-trình-pull-request)
- [Quy tắc code](#-quy-tắc-code)
- [Commit convention](#-commit-convention)

---

## 🐛 Báo cáo lỗi

Trước khi tạo issue, hãy kiểm tra xem lỗi đó đã được báo cáo chưa bằng cách tìm trong [Issues](../../issues).

Khi tạo bug report, vui lòng bao gồm:

- **Mô tả ngắn gọn**: Lỗi là gì?
- **Các bước tái hiện**: Làm thế nào để reproduce?
- **Kết quả mong đợi**: Đáng lẽ phải xảy ra điều gì?
- **Kết quả thực tế**: Điều gì đang xảy ra?
- **Môi trường**: OS, Node.js version, browser

---

## 💡 Đề xuất tính năng

Tạo issue mới với label `enhancement` và mô tả:

- **Vấn đề bạn muốn giải quyết**
- **Giải pháp đề xuất**
- **Phương án thay thế** (nếu có)

---

## 🔄 Quy trình Pull Request

1. **Fork** repository về tài khoản của bạn
2. **Clone** fork về máy local
3. Tạo **branch mới** từ `main`:
   ```bash
   git checkout -b feat/ten-tinh-nang
   # hoặc
   git checkout -b fix/ten-loi
   ```
4. **Thực hiện thay đổi** và commit theo convention bên dưới
5. **Push** branch lên fork của bạn
6. Mở **Pull Request** vào `main` branch của repo gốc

---

## 🎯 Quy tắc code

### Backend (Node.js / Express)
- Sử dụng `async/await`, không dùng callback
- Business logic chỉ được đặt trong `services/`, **không** trong controller
- Luôn `throw` error với `statusCode` property để error handler xử lý
- Validate input bằng `express-validator` trong `validations/`

### Frontend (React)
- Functional components + hooks
- State quản lý qua Redux Toolkit (không dùng local state cho global data)
- API calls chỉ thông qua `api/axiosConfig.js` instance
- Không hardcode URL API — dùng `/api/...` (proxy qua Vite)

### Chung
- Không commit file `.env`
- Không commit `node_modules`
- Thêm comment cho logic phức tạp

---

## 📝 Commit Convention

Dự án sử dụng [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]
```

### Types

| Type | Khi nào dùng |
|------|-------------|
| `feat` | Thêm tính năng mới |
| `fix` | Sửa lỗi |
| `docs` | Chỉ thay đổi documentation |
| `style` | Format code (không ảnh hưởng logic) |
| `refactor` | Refactor code (không thêm feature, không fix bug) |
| `test` | Thêm/sửa test |
| `chore` | Cập nhật dependencies, config |

### Ví dụ

```bash
feat(shifts): add bulk shift registration for managers
fix(auth): prevent modal close on API error
docs(readme): update deployment guide for Vercel
refactor(payroll): extract salary calculation to pure function
```

---

Nếu có câu hỏi, hãy mở issue với label `question`. Chúng tôi sẽ phản hồi sớm nhất có thể! 😊
