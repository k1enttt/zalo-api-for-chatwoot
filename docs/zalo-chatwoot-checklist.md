# Checklist Chi Tiết: Tích hợp Zalo vào Chatwoot

### Giai đoạn 1: Chuẩn bị (Thực hiện thủ công)

- [ ] Trong Chatwoot, đi đến `Settings` -> `Inboxes` -> `Add Inbox`.
- [ ] Chọn `API` làm loại kênh.
- [ ] Đặt tên cho inbox (ví dụ: "Kênh Zalo").
- [ ] Ghi lại `inbox_id` được cung cấp sau khi tạo.
- [ ] Trong thư mục dự án, tạo một file mới tên là `zalo_contacts.json`.
- [ ] Thêm `{}` làm nội dung ban đầu cho file `zalo_contacts.json`.
- [ ] Lấy `API_ACCESS_TOKEN` từ trang hồ sơ cá nhân của bạn trong Chatwoot.
- [ ] Xác nhận lại URL của Chatwoot mà bạn đang sử dụng (ví dụ: `https://app.chatwoot.com`).

### Giai đoạn 2: Triển khai Code (`index.js`)

#### A. Logic Khởi động (`main` function)
- [ ] Định nghĩa các hằng số cho `CHATWOOT_API_TOKEN`, `CHATWOOT_URL`, và `CHATWOOT_INBOX_ID` mới.
- [ ] Tạo một `axios` instance toàn cục được cấu hình sẵn với URL cơ sở và token.
- [ ] Tạo một hàm `async` mới `getAccountId()`.
- [ ] Bên trong `getAccountId()`, gọi đến `GET /api/v1/profile` và trả về ID của tài khoản đầu tiên.
- [ ] Trong hàm `main`, gọi `getAccountId()` và lưu kết quả vào một biến, ví dụ `accountId`.
- [ ] Truyền `accountId` này vào phần thiết lập trình nghe Zalo.

#### B. Logic Xử lý Tin nhắn (`api.listener.on("message", ...)`)
- [ ] Chuyển hàm callback của listener thành một hàm `async`.
- [ ] Thêm câu lệnh kiểm tra `if (message.isSelf) return;`.
- [ ] Trích xuất `zaloUserId` từ `message.threadId`.
- [ ] Trích xuất `zaloUserName` từ `message.data.dName`.
- [ ] Trích xuất `content` từ `message.data.content`.
- [ ] Đọc và parse file `zalo_contacts.json`.
- [ ] Thêm một câu lệnh `if` để kiểm tra xem `contacts[zaloUserId]` có tồn tại không.

#### C. Luồng xử lý Người dùng Mới (bên trong `if`)
- [ ] Tạo một hàm `async` mới `createChatwootContact(inboxId, name)`.
- [ ] Bên trong hàm này, gọi `POST /api/v1/accounts/{accountId}/contacts` và trả về `source_id`.
- [ ] Tạo một hàm `async` mới `createChatwootConversation(sourceId)`.
- [ ] Bên trong hàm này, gọi `POST /api/v1/accounts/{accountId}/conversations` và trả về `id` (chính là `conversation_id`).
- [ ] Trong trình nghe chính, gọi `createChatwootContact` và chờ kết quả.
- [ ] Gọi `createChatwootConversation` và chờ kết quả.
- [ ] Tạo một mục mới trong đối tượng `contacts`: `contacts[zaloUserId] = { ... }`.
- [ ] Ghi lại đối tượng `contacts` đã được cập nhật vào file `zalo_contacts.json`.
- [ ] Lưu `conversation_id` mới vào một biến để sử dụng ở bước tiếp theo.

#### D. Luồng xử lý Người dùng Cũ (bên trong `else`)
- [ ] Lấy `conversation_id` từ `contacts[zaloUserId].conversation_id`.

#### E. Logic Gửi Tin nhắn (sau khối if/else)
- [ ] Tạo một hàm `async` mới `sendChatMessage(conversationId, content)`.
- [ ] Bên trong hàm này, gọi `POST /api/v1/accounts/{accountId}/conversations/{conversationId}/messages`.
- [ ] Trong trình nghe chính, gọi `sendChatMessage` với `conversation_id` đã xác định và `content`.
- [ ] Bọc tất cả các lệnh gọi API trong các khối `try...catch` để xử lý lỗi.

### Giai đoạn 3: Kiểm thử

- [ ] Chạy `node index.js`.
- [ ] Gửi một tin nhắn từ một tài khoản Zalo chưa từng tương tác với hệ thống.
- [ ] Kiểm tra log trên console để xem các thông báo như "Đang tạo contact mới...".
- [ ] Xác minh trong Chatwoot rằng một contact và conversation mới đã được tạo.
- [ ] Xác minh rằng tin nhắn đã xuất hiện trong conversation mới đó.
- [ ] Gửi một tin nhắn khác từ cùng tài khoản Zalo đó.
- [ ] Kiểm tra log trên console để thấy rằng hệ thống đang sử dụng conversation đã có.
- [ ] Xác minh tin nhắn mới xuất hiện trong cùng conversation trên Chatwoot.
