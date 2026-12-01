Note: Dưới đây là phần phân công note chung chung (tất nhiên là có dùng AI vì thời gian không còn nhiều) nhưng tôi cx sẽ note thêm ở dưới, chịu khó lướt tí nhé v:

# Hệ thống Web Quản lý Khách sạn (`QLHTKS-CNPM`)

**Sinh viên:** Phạm Thu Hằng

## Tệp bàn giao

- `UseCase.png` và `UseCase.drawio`: sơ đồ tổng quan hệ thống.
- `UseCase-Don-phong.png` và `UseCase-Don-phong.drawio`: sơ đồ Use Case dọn phòng.
- `UseCase-Specification.md`: đặc tả Use Case dọn phòng.
- `Test-Cases.md`: kế hoạch kiểm thử API.
- `postman/QLKS-API-Test.postman_collection.json`: collection Postman tổng hợp.
- `../frontend/`: giao diện dọn phòng và hồ sơ cá nhân (`css/`, `js/`).

## Chạy API test

1. Dùng backend tích hợp trên nhánh `dev-do-van-dan`.
2. Tạo database **test** trong PostgreSQL, nạp `database/schema.sql` và `database/seed.sql`; cấu hình `backend/.env` trỏ đến database test.
3. Trong thư mục `backend/`, chạy `npm install`, sau đó `npm start`.
4. Mở Postman → **Import** → chọn `postman/QLKS-API-Test.postman_collection.json`.
5. Giữ `baseUrl` là `http://localhost:3000/api`. Chạy folder **0. Kết nối API**, tiếp theo **1. Đăng nhập & hồ sơ**, rồi chạy các folder API cần kiểm tra.

Tài khoản mẫu dùng mật khẩu `123456`. Các request POST/PUT/PATCH/DELETE có thể thay đổi dữ liệu; chỉ chạy trên database test.

1. **Khách hàng (`CUSTOMER`):** Đăng ký/đăng nhập, tìm kiếm phòng trống theo ngày & sức chứa, xem chi tiết/giá phòng, đặt phòng trực tuyến, xem lịch sử & hủy đơn đặt phòng.
2. **Lễ tân (`RECEPTIONIST`):** Xem sơ đồ phòng theo tầng & trạng thái thời gian thực, tạo đơn tại quầy, thực hiện Check-in (gán phòng thực tế) / Check-out, thêm dịch vụ phát sinh, lập hóa đơn & xác nhận thanh toán.
3. **Nhân viên dọn phòng (`HOUSEKEEPING`):** Xem danh sách phòng đang chờ dọn (`CLEANING`) và cập nhật trạng thái hoàn tất (`AVAILABLE`) hoặc báo bảo trì (`MAINTENANCE`).
4. **Quản trị viên (`ADMIN`):** Duyệt/từ chối yêu cầu cấp quyền tài khoản nhân viên (`PENDING` → `ACTIVE`), quản lý danh mục loại phòng/phòng/giá/dịch vụ, xem thống kê báo cáo doanh thu.

---

## 3. Công nghệ sử dụng (Tech Stack)

- **Frontend:** HTML5, CSS3 (Bootstrap 5 / Tailwind CDN), JavaScript (`fetch` API)
- **Backend:** Node.js + Express.js (`pg`, `cors`, `dotenv`, `bcryptjs`, `jsonwebtoken`)
- **Database:** PostgreSQL (quản lý trực tiếp qua **pgAdmin 4**)
- **Mô hình hóa & Tài liệu:** Draw.io (UML), GitHub / Trello

---

## 4. Cấu trúc thư mục dự án

```text
QLHTKS-CNPM/
├── database/
│   ├── schema.sql          # Script tạo 7 bảng PostgreSQL
│   └── seed.sql            # Dữ liệu mẫu (tài khoản 4 role, phòng, dịch vụ)
├── backend/
│   ├── src/
│   │   ├── config/         # Kết nối PostgreSQL (pg)
│   │   ├── middleware/     # Xác thực JWT & phân quyền theo role
│   │   ├── routes/         # Định tuyến API
│   │   └── controllers/    # Xử lý nghiệp vụ
│   ├── tests/              # Unit Test
│   ├── server.js           # Entry point Backend
│   ├── package.json
│   └── .env.example        # Mẫu biến môi trường (copy thành .env khi chạy)
├── frontend/
│   ├── css/                # Style dùng chung
│   ├── js/                 # Helper gọi API & xử lý giao diện
│   └── *.html              # Các màn hình cho 4 vai trò
├── docs/                   # SRS, Báo cáo, Sơ đồ UML (.drawio), Test Plan & Test Case
├── .gitignore
└── README.md
```

---

## 5. Hướng dẫn cài đặt & chạy chương trình (Local)

> **Yêu cầu cài sẵn:** [Node.js](https://nodejs.org/) (v18 trở lên) và PostgreSQL + **pgAdmin 4**.

### Bước 1: Khởi tạo Cơ sở dữ liệu (trên pgAdmin 4)
1. Mở **pgAdmin 4**, tạo một database mới tên `hotel_db`.
2. Mở **Query Tool** trên `hotel_db`, chạy lần lượt 2 file:
   - `database/schema.sql` (tạo các bảng và ràng buộc)
   - `database/seed.sql` (nạp dữ liệu mẫu)

### Bước 2: Chạy Backend (Node.js + Express)
```bash
cd backend
npm install
```
Tạo file `.env` từ `.env.example` và điền thông tin PostgreSQL của máy bạn:
```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=mat_khau_pgadmin_cua_ban
DB_NAME=hotel_db
JWT_SECRET=chuoi_bi_mat_bat_ky
```
Khởi chạy server:
```bash
npm start
```
*(Backend mặc định chạy tại `http://localhost:3000`)*

### Bước 3: Chạy Frontend
Mở thư mục `frontend/` bằng **Live Server** (extension trên VS Code) tại file `index.html` để tránh lỗi CORS khi gọi API.

---

## 6. Quy trình làm việc trên GitHub (Bắt buộc cho cả 6 thành viên)

1. **Không push trực tiếp lên nhánh `master`** (`master` chỉ dùng cho bản ổn định cuối Sprint / Demo).
2. **Nhánh `dev`** là nhánh tích hợp chung của cả nhóm.
3. Khi bắt đầu 1 công việc mới, luôn kéo code mới nhất từ `dev` và tách nhánh riêng:
   ```bash
   git checkout dev
   git pull origin dev
   git checkout -b feat/ten-thanh-vien-ten-viec
   ```
   *(Ví dụ: `feat/bao-schema`, `feat/dan-auth-api`, `docs/cuong-srs`)*
4. Sau khi hoàn thành, commit rõ ràng và tạo **Pull Request (PR)** vào nhánh `dev` trên GitHub để thành viên khác review trước khi merge:
   ```bash
   git add .
   git commit -m "feat: mô tả ngắn gọn việc đã làm"
   git push origin feat/ten-thanh-vien-ten-viec
   ```


# Dev note:
1. Mỗi người làm 1 nhánh commit riêng, cứ làm cái branch kiểu dev-tên-đầy-đủ là đc, k nên có dấu cách (hình như dễ bị nhầm sang --- à?)
Có 2 cách để commit lên github:
   a. Ném thẳng file lên github (tôi k khuyến nghị cách này lắm do nó chậm vlin)
   b. Tải git về -> set như github hdẫn -> sử dụng GCM (git-credential-manager)
      Nếu commit qua bước này thì sẽ cồng kềnh ở mặt commit/push nếu chưa quen, mn có thể commit thông qua git GUI thay vì git bash (tất nhiên là phải set username và global email cho sau này trước đã: https://docs.github.com/en/get-started/git-basics/set-up-git)

      Nếu bật "Keep my email addresses private" và "Block command line pushes that expose my email" thì global email cần phải là email dạng đuôi @users.noreply.github.com ms push lên đc, nếu thấy cồng kềnh thì tắt cái "Block command line pushes that expose my email" đi, chỉ là bước bảo mật th

      Bấm code (nút màu xanh) ở branch dev, clone https, nhét vào git (vd như git GUI thì "Clone Existing Repository" -> dán https vào "Source Location")
      Tạo Branch mới: Ctrl + N hoặc Branch -> Create, branch name như trên và Revision từ branch dev, sau khi mọi người viết xong 1 cái gì đấy và bấm Rescan thì nó sẽ hiện ra 1 cái gì đấy trên "Unstaged Changes" thì mn chỉ cần bấm "Stage Changed", viết commit message, "Commit" và "Push" (nếu ms tạo nhánh riêng, viết r commit vào nhánh riêng thì nó cx sẽ tạo nhánh riêng trên github luôn) (Thấy bảo khi push còn phải xác nhận cả collaborator à? V: ai đấy cứ thử đi r xem ntn)

      Nó có cồng kềnh k? Cồng kềnh vl nhưng dùng nó thành flow cx thú vị phết

2. 
   - Đừng ngại việc sd AI, thứ nhất là mình k còn tgian và thứ 2 là AI h nó cx k tệ đến thế, QUAN TRỌNG là mn check lại kĩ càng trước khi push là đc (ng khác có thể sửa nhưng ý tôi là why nó mất tgian ấy, chi bằng tự check v:)
   - Chính vì có AI nên mấy thứ phân việc ở dưới trông nó hơi VL về mặt mô tả và cviec, mn thông cảm nhé
   - Phân trên bề mặt, nếu mn có gì khó khăn cứ hỏi hỗ trợ nhau, vì tôi nghĩ mn cx không mong vs số lượng cviec ntn để 1 ng làm hết phần của mình mà k check xem đúng flow k v:
   - Ai có cả antigravity/codex/claudecode thì càng tốt nhé, dùng theo kiểu vừa học vừa nhờ làm ấy cho hiệu quả

3. Sure là SRS là 1 ng làm chính, nhma nếu mn muốn cx có thể làm chung cái đấy để bớt công sức thêm (k hẳn là làm mà kiểu góp thêm ý ấy? ngoài cái use case có sẵn mà mn đã đc phân công ra)

4. Về tổng quan công việc:
   * Slide mn làm chung, ai cảm giác idea lên tốt hơn thì cứ làm th v:
   * Nguyễn Việt Cường:
      - Quan sát 1 vài trang web qlks thực tế, ghi lại cách so sánh họ làm ntn
      - Làm file SRS (về mẫu ntn thì mọi người có thể nhìn qua link này: https://docs.google.com/document/d/1P5fSd4FLUQL7IT8lXS7Xi_XU9HNr5C9ROWfMyXb9qug/edit?usp=sharing)
         (Yes tôi tự lấy chính mình ra làm vật ví dụ); Đặc tả 2 Use Case: Đặt phòng trực tuyến & Hủy đặt phòng
      - Tổng hợp, duyệt, merge, check repo github
      - Code giao diện khách hàng (index.html - Trang chủ + Tìm phòng trống), Lịch sử và hủy hóa đơn (room-detail.html, my-bookings.html)
   * Phạm Thu Hằng:
      - Tổng thể Use Case diagram cho 4 actor khác nhau: Khách hàng, lễ tân, nhân viên dọn phòng, quản trị viên
      - Đặc tả 1 Use Case: Dọn phòng/ cập nhật trạng thái
      - Hỗ trợ làm báo cáo kiểm thử các test case
      - Code giao diện cho việc dọn phòng (housekeeping.html), cx có thể làm luôn trang hồ sơ cá nhân, test API bằng Postman (cái này khả năng tôi cx phải học th v:)
   * Nguyễn Chí Bảo:
      - Làm sơ đồ CSDL và Class Diagram
      - Viết phần thiết kế CSDL trong srs
      - Tạo và test trong pgAdmin4 database/schema.sql 7 mục sau: 'user'; 'room_type'; 'rooms'; 'bookings'; 'services'; 'booking_services'; 'invoices' + dữ liệu mẫu
         + Ví dụ:
            1.  users: id, full_name, email (unique), phone, password_hash, role (CUSTOMER | RECEPTIONIST | HOUSEKEEPING | ADMIN), status (ACTIVE | PENDING | REJECTED), created_at
            (Ghi chú: Khách hàng đăng ký mặc định ACTIVE; Nhân viên đăng ký mặc định PENDING để Admin duyệt)
            2. room_types: id, name, base_price, capacity, description, image_url         
            3. rooms: id, room_number (unique), floor, room_type_id (FK), status (AVAILABLE | OCCUPIED | CLEANING | MAINTENANCE)            
            4. bookings: id, customer_id (FK → users), room_type_id (FK), room_id (FK → rooms, NULL lúc mới đặt online, được gán phòng cụ thể khi Check-in), check_in_date, check_out_date, guest_count, status (PENDING | CONFIRMED | CHECKED_IN | CHECKED_OUT | CANCELLED), created_at            
            5. services: id, name, price, unit, is_active            
            6. booking_services: id, booking_id (FK), service_id (FK), quantity, total_price, created_at            
            7. invoices: id, booking_id (FK, unique), room_charge, service_charge, total_amount, payment_method (CASH | TRANSFER), payment_status (UNPAID | PAID), paid_at 
      - Code Backend API cho: Loại phòng, Phòng, Sơ đồ trạng thái phòng, Dịch vụ (CRUD) + API cho Nhân viên dọn phòng (CLEANING → AVAILABLE / MAINTENANCE)
   * Đỗ Văn Dân:
      - Viết phần Kiến trúc hệ thống trong srs; Đặc tả 2 Use Case (Đăng nhập/Duyệt quyền, Check-in / Check-out)
      - Dựng khung backend/ (Node.js + Express + kết nối pg)
      - Code API Auth & Phân quyền (Đăng ký Khách/Nhân viên, Đăng nhập JWT, Middleware check role)
      - Code API lõi: Tìm phòng trống (chống trùng lịch theo ngày), Tạo/Hủy Booking, Check-in (gán số phòng) & Check-out
   * Cung Ánh Dương:
      - Làm báo cáo kiểm thử các test case (Unit Test + Kết quả chạy Test); Đặc tả 1 Use Case (Lập hóa đơn & Thanh toán)
      - Code API Admin duyệt quyền nhân viên (PENDING → ACTIVE/REJECTED)
      - Code API Thêm dịch vụ phát sinh vào phòng, Tính tiền tự động (tiền phòng + dịch vụ + phụ phí), Lập hóa đơn & Thống kê doanh thu
      - Viết Unit Test (bằng Jest hoặc node:test có sẵn trong Node.js) cho hàm tính tiền hóa đơn & hàm kiểm tra trùng ngày
   * Nguyễn Viết Trung:
      - Dựng khung frontend/ (CSS chung, Navbar theo role, file js/api.js cấu hình gọi fetch kèm JWT token).
      - Code các màn hình: login.html, register.html, admin-users.html (duyệt nhân viên), staff-rooms.html (Sơ đồ phòng màu theo tầng), staff-bookings.html (Check-in/out), staff-invoice.html (Hóa đơn), admin-report.html (Biểu đồ doanh thu)

5. Phương án code backend:
   - Code bằng JS, chạy qua Node.js, sd framework Express.js (chung ngôn ngữ vs frontend)
   - 6 library nên dùng cho backend:
      + express: Tạo web server và định nghĩa các đường dẫn API (như /api/login, /api/rooms, /api/bookings)
      + pg (node-postgres): Cầu nối gửi câu lệnh SQL (SELECT, INSERT, UPDATE, DELETE) từ Node.js xuống PostgreSQL (pgAdmin 4)
      + cors: Cho phép trang HTML ở Frontend gọi được API sang Backend mà không bị trình duyệt chặn
      + dotenv: Đọc thông tin mật khẩu DB, cổng port từ file .env (để không lộ mật khẩu lên GitHub)
      + bcryptjs: Mã hóa mật khẩu người dùng trước khi lưu vào bảng users (đáp ứng yêu cầu bảo mật)
      + jsonwebtoken (jwt): Tạo "vé thông hành" (token) sau khi đăng nhập thành công để biết ai là CUSTOMER, ai là RECEPTIONIST, HOUSEKEEPING hay ADMIN
   - Nếu frontend chưa xong muốn test backend dùng Postman

6. https://youtu.be/KLMdmpvD_rA?si=2Ap6Esywfh36sgcb&t=24

   3h sáng r tôi xin phép note đến đây có thêm thì sẽ note thêm nhé, tôi nghĩ ngần này cũng đủ flash idea để mn có thể vào làm việc của mn r nhé