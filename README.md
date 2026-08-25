# KikiLogin Facebook Automation Tool 🚀

Hệ thống tự động hóa tương tác Facebook (Nuôi nick / Warm-up account) kết hợp giữa **Node.js**, **Puppeteer-core**, **KikiLogin Local API (Port 19999)** và **Proxy xoay IP tự động**.

---

## 🌟 Tính năng chính

- **Quản lý danh sách Profile KikiLogin:** Khởi chạy danh sách nhiều Profile Facebook nối tiếp nhau hoàn toàn tự động.
- **Tự động xoay Proxy IP:** Gửi request đổi IP Proxy trước mỗi lượt chạy, kiểm tra phản hồi `status: "success"` để đảm bảo an toàn IP.
- **Xác thực Proxy thông minh:** Tự động bắt và giải quyết lỗi `ERR_INVALID_AUTH_CREDENTIALS` khi Proxy yêu cầu Username/Password.
- **Kịch bản tương tác đa dạng (Human-like):**
  - **Reels:** Tự động lướt Reel (`ArrowDown`), xem từ 10–25s, ngẫu nhiên thả Like (20% xác suất).
  - **Facebook Watch:** Xem video từ 15–30s, cuộn trang tự nhiên.
  - **Newsfeed:** Cuộn trang ngẫu nhiên, tạo khoảng dừng delay giống người thật.
  - Tự động luân chuyển ngẫu nhiên giữa các chế độ.
- **Cơ chế An toàn & Tự động ngắt:**
  - Tự động thử lại (`Retry 3 lần`) nếu KikiLogin mở Profile thất bại hoặc chập chờn Proxy.
  - Phát hiện nếu người dùng đóng trình duyệt thủ công hoặc lỗi mạng Proxy $\rightarrow$ Tự động dừng tiến trình ngay lập tức để bảo vệ dàn nick.
- **Giao diện Web Monitor Real-time:** Theo dõi trạng thái hệ thống và Nhật ký (Logs) chi tiết theo thời gian thực.

---

## 🛠 Yêu cầu hệ thống

- **Node.js:** v18.x trở lên
- **KikiLogin App:** Đã cài đặt, khởi chạy trên máy và bật Local API (Default Port: `19999`).
- **Proxy:** Sử dụng Proxy có hỗ trợ API đổi IP (ví dụ: `proxydancu.com`).

---

## 📁 Cấu trúc dự án

```text
kikilogin-automation-manager/
├── public/
│   ├── index.html          # Giao diện điều khiển Web App
│   └── style.css           # (Nếu có) File giao diện
├── server.js               # Backend chính xử lý Express, API KikiLogin & Puppeteer
├── package.json            # Quản lý thư viện phụ thuộc
└── README.md               # Tài liệu hướng dẫn dự án
```

## 🚀 Hướng dẫn cài đặt & Chạy dự án
1. Clone dự án & Cài đặt thư viện
Bash
Clone repository này
git clone [https://github.com/USERNAME/REPOSITORY_NAME.git](https://github.com/USERNAME/REPOSITORY_NAME.git)

Trỏ vào thư mục dự án
`cd kikilogin-automation-manager`

Cài đặt các gói phụ thuộc (Express, Axios, Puppeteer-core,...)
`npm install`
2. Khởi chạy ứng dụng
Sau khi chạy thành công, mở trình duyệt truy cập: http://localhost:3000

📖 Hướng dẫn sử dụng
Nhập danh sách Profile ID: Dán danh sách các profileId từ ứng dụng KikiLogin vào ô Textarea (mỗi ID một dòng).

Nhập Link API Proxy: Nhập URL API xoay Proxy của bạn (Ví dụ: https://api.proxydancu.com/getip/...).

Bắt đầu: Bấm nút Bắt đầu tiến trình.

Theo dõi Log: Theo dõi các hoạt động mở Profile, đổi IP, lướt Reels/Watch/Newsfeed ở khung log bên phải.

### ⚠️ Lưu ý quan trọng (Troubleshooting)
Cổng Local API: Đảm bảo app KikiLogin đang mở và chạy ở cổng 19999. Nếu app KikiLogin bị tắt, tiến trình sẽ không thể khởi chạy Profile.

Lỗi INVALID_PROXY: Code đã tích hợp cơ chế chờ 10s cho IP cập nhật và tự thử lại 3 lần. Đảm bảo gói Proxy của bạn vẫn còn hạn sử dụng.

Dừng an toàn: Nếu bạn muốn dừng đột ngột cả dàn, chỉ cần bấm đóng cửa sổ Chrome của Profile đang chạy. Ứng dụng sẽ tự phát hiện targetdestroyed / disconnected và hủy các Profile còn lại trong hàng chờ.

📜 License
Dự án phát triển phục vụ mục đích tự động hóa cá nhân / nội bộ.