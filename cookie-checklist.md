### **Giai đoạn 1: Thu thập thông tin từ trình duyệt**
-   [ ] Mở trình duyệt web (Chrome, Firefox, ...).
-   [ ] Truy cập vào trang `chat.zalo.me` và đăng nhập vào tài khoản Zalo của bạn.
-   [ ] Mở Developer Tools (nhấn phím F12).
-   [ ] Chuyển sang tab "Console".
-   [ ] Gõ lệnh `localStorage.getItem('z_uuid')` và nhấn Enter.
-   [ ] Sao chép giá trị `imei` vừa hiển thị ra một file text tạm thời.
-   [ ] Trong Console, gõ tiếp `navigator.userAgent` và nhấn Enter.
-   [ ] Sao chép chuỗi `userAgent` vừa hiển thị vào file text tạm thời.
-   [ ] Cài đặt một tiện ích (extension) để quản lý cookie, ví dụ: "Cookie-Editor".
-   [ ] Mở tiện ích Cookie-Editor, tìm đến cookie của trang `zalo.me`.
-   [ ] Nhấn nút "Export" và chọn định dạng "JSON".
-   [ ] Sao chép toàn bộ nội dung JSON của cookie vào file text tạm thời.

### **Giai đoạn 2: Cập nhật lại dự án**
-   [ ] Trong thư mục dự án, tạo một file mới tên là `cookie.json`.
-   [ ] Sao chép nội dung cookie JSON từ file text tạm vào file `cookie.json`.
-   [ ] Mở file `index.js`.
-   [ ] Thêm dòng `import fs from 'fs';` lên đầu file.
-   [ ] Tìm dòng `const api = await zalo.loginQR();`.
-   [ ] Xóa hoặc bình luận (comment out) dòng đó.
-   [ ] Thêm dòng code để đọc file cookie: `const cookie = JSON.parse(fs.readFileSync("./cookie.json", "utf-8"));`.
-   [ ] Thêm dòng code để đăng nhập bằng cookie: `const api = await zalo.login({ cookie, imei: "YOUR_IMEI_HERE", userAgent: "YOUR_USER_AGENT_HERE" });`.
-   [ ] Thay thế chuỗi `"YOUR_IMEI_HERE"` bằng giá trị `imei` bạn đã lưu.
-   [ ] Thay thế chuỗi `"YOUR_USER_AGENT_HERE"` bằng giá trị `userAgent` bạn đã lưu.

### **Giai đoạn 3: Chạy và kiểm tra**
-   [ ] Mở terminal trong thư mục dự án.
-   [ ] Chạy lệnh `node index.js`.
-   [ ] Quan sát log trong terminal để chắc chắn không có lỗi đăng nhập.
-   [ ] Gửi một tin nhắn đến tài khoản Zalo của bạn.
-   [ ] Kiểm tra xem log "New message:" có xuất hiện trong terminal hay không.
