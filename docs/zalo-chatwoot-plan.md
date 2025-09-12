# Kế hoạch tích hợp Zalo vào Chatwoot (2 chiều)

## Mục tiêu

Xây dựng một hệ thống tự động, nơi mỗi người dùng Zalo mới sẽ được tự động tạo một "contact" và "conversation" tương ứng trên Chatwoot. Các tin nhắn sau đó sẽ được tự động định tuyến vào đúng cuộc trò chuyện của người đó.

## I. Công việc chuẩn bị (làm một lần)

1.  **Tạo API Channel trên Chatwoot:**
    -   Vào `Settings` -> `Inboxes` -> `Add Inbox`.
    -   Chọn `API`.
    -   Đặt tên cho kênh (ví dụ: "Zalo Integration").
    -   Lấy và lưu lại `inbox_id` của kênh này.
2.  **Tạo file lưu trữ:**
    -   Tạo một file rỗng tên là `zalo_contacts.json` trong thư mục dự án. File này ban đầu sẽ có nội dung là `{}`.

## II. Luồng hoạt động chi tiết (Logic trong code)

### A. Khi khởi động ứng dụng (`main` function)

1.  **Lấy `account_id`:**
    -   Dùng `API_ACCESS_TOKEN` để gọi API `GET /api/v1/profile`.
    -   Lưu lại `account_id` để sử dụng cho các bước sau.

### B. Khi có tin nhắn mới từ Zalo (`api.listener.on("message", ...)`)

Đây là luồng xử lý chính cho mỗi tin nhắn đến.

1.  **Lọc tin nhắn:** Bỏ qua nếu là tin nhắn tự gửi (`message.isSelf`).
2.  **Lấy thông tin Zalo:**
    -   `zaloUserId = message.threadId`
    -   `zaloUserName = message.data.dName`
    -   `content = message.data.content`
3.  **Kiểm tra Contact đã tồn tại chưa:**
    -   Đọc file `zalo_contacts.json`.
    -   Tìm xem `zaloUserId` đã có trong file chưa.

4.  **Xử lý theo trường hợp:**

    -   **Nếu `zaloUserId` CHƯA tồn tại (Người dùng mới):**
        -   **a. Gọi API tạo Contact:**
            -   `POST /api/v1/accounts/{account_id}/contacts`
            -   Body: `{ "inbox_id": "YOUR_API_CHANNEL_INBOX_ID", "name": zaloUserName }`
            -   Lấy `source_id` từ kết quả.
        -   **b. Gọi API tạo Conversation:**
            -   `POST /api/v1/accounts/{account_id}/conversations`
            -   Body: `{ "source_id": source_id }`
            -   Lấy `conversation_id` từ kết quả.
        -   **c. Lưu thông tin:**
            -   Cập nhật file `zalo_contacts.json` với thông tin mới:
                ```json
                "<zaloUserId>": {
                    "source_id": "<source_id_moi>",
                    "conversation_id": "<conversation_id_moi>"
                }
                ```

    -   **Nếu `zaloUserId` ĐÃ tồn tại (Người dùng cũ):**
        -   Lấy `conversation_id` trực tiếp từ file `zalo_contacts.json`.

5.  **Gửi tin nhắn vào Chatwoot:**
    -   Sử dụng `conversation_id` đã có (hoặc mới tạo) để gọi API `POST /api/v1/accounts/{account_id}/conversations/{conversation_id}/messages`.
    -   Body: `{ "content": content, "message_type": "incoming" }`.

## III. Tóm tắt các API được sử dụng

-   `GET /api/v1/profile`: Lấy `account_id`.
-   `POST /api/v1/accounts/{account_id}/contacts`: Tạo contact mới.
-   `POST /api/v1/accounts/{account_id}/conversations`: Tạo conversation mới.
-   `POST /api/v1/accounts/{account_id}/conversations/{conversation_id}/messages`: Gửi tin nhắn.
