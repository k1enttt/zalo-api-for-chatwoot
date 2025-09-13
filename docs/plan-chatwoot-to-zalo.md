# Kế hoạch MVP: Tích hợp Chatwoot -> Zalo

Đây là kế hoạch triển khai tính năng gửi tin nhắn từ Chatwoot tới Zalo thông qua webhook.

## 1. Phân Tích Kiến Trúc Tối Giản (MVP)

Kiến trúc sẽ bao gồm 3 thành phần chính:

1.  **Chatwoot:** Gửi sự kiện `message_created` (khi agent gửi tin nhắn) đến một endpoint mà chúng ta chỉ định.
2.  **Webhook Server (Ứng dụng Node.js của bạn):**
    *   Triển khai một web server đơn giản (sử dụng `Express.js`).
    *   Cung cấp một endpoint (ví dụ: `/webhook`) để nhận dữ liệu `POST` từ Chatwoot.
    *   Xử lý payload: lọc đúng sự kiện, tìm ra người dùng Zalo tương ứng, và lấy nội dung tin nhắn.
3.  **Zalo API Client (`zca-js`):**
    *   Sử dụng instance `api` đã được khởi tạo để gọi hàm `api.sendMessage` và gửi tin nhắn tới người dùng Zalo.

**Sơ đồ luồng dữ liệu:**
`Chatwoot (Agent gửi tin)` -> `POST /webhook` -> `Webhook Server` -> `Lấy Zalo User ID` -> `api.sendMessage()` -> `Người dùng Zalo`

## 2. Cơ Chế Ánh Xạ (Chatwoot Conversation -> Zalo User)

Cơ chế này dựa vào việc tra cứu ngược trong file `zalo_contacts.json`.

*   **Nguồn dữ liệu:** File `zalo_contacts.json` chứa các cặp `zaloUserId` và `conversation_id`.
*   **Cơ chế (Tra cứu ngược - Reverse Lookup):**
    1.  Webhook server nhận được payload từ Chatwoot, trong đó có `conversation.id`.
    2.  Đọc và duyệt file `zalo_contacts.json`.
    3.  Tìm trong file JSON này, entry nào có `conversation_id` trùng với `conversation.id` mà webhook gửi qua.
    4.  **Key** của entry đó chính là `zaloUserId` cần tìm.

**Ví dụ:**
-   `zalo_contacts.json` có nội dung:
    ```json
    {
      "zalo_user_abc": { "conversation_id": "123" },
      "zalo_user_xyz": { "conversation_id": "456" }
    }
    ```
-   Webhook gửi đến `conversation.id` là `456`.
-   Server sẽ tìm thấy entry `"zalo_user_xyz"` có `conversation_id` là `456`.
-   Kết luận: `zaloUserId` cần gửi tin nhắn đến là `zalo_user_xyz`.

## 3. Các Bước Triển Khai Cơ Bản

> **Lưu ý quan trọng:** Việc triển khai luồng Chatwoot -> Zalo là một tính năng *bổ sung*. Cần đảm bảo toàn bộ logic của luồng Zalo -> Chatwoot đã có (được mô tả trong `zalo-chatwoot-plan.md`) vẫn hoạt động chính xác và không bị ảnh hưởng. Code mới sẽ được thêm vào song song, không thay thế code cũ.

**Bước 1: Cài đặt và Cấu hình Webhook Server**

Cài đặt `express`:
```bash
npm install express
```

Cấu trúc lại `index.js` để thêm server:
```javascript
// index.js
import { Zalo, ThreadType } from "zca-js";
import express from 'express';
import fs from 'fs/promises';

// --- KHỞI TẠO ZALO API (giữ nguyên logic cũ) ---
const zalo = new Zalo();
const api = await zalo.loginQR();

// ... logic listener tin nhắn từ Zalo -> Chatwoot của bạn ở đây ...
api.listener.on("message", async (message) => {
    // ...
});
api.listener.start();


// --- KHỞI TẠO WEBHOOK SERVER ---
const app = express();
app.use(express.json()); // Để parse body của request dạng JSON

const PORT = 3000;

// Endpoint để nhận webhook từ Chatwoot
app.post('/webhook', async (req, res) => {
    const payload = req.body;

    // 1. Lọc sự kiện: chỉ xử lý khi agent gửi tin nhắn đi
    if (payload.event === 'message_created' && payload.message_type === 'outgoing') {
        const content = payload.content;
        const chatwootConversationId = payload.conversation.id;

        try {
            // 2. Tìm Zalo User ID (tra cứu ngược)
            const contactsData = await fs.readFile('zalo_contacts.json', 'utf-8');
            const contacts = JSON.parse(contactsData);
            
            const zaloUserId = Object.keys(contacts).find(
                key => contacts[key].conversation_id === chatwootConversationId
            );

            // 3. Gửi tin nhắn qua Zalo
            if (zaloUserId) {
                await api.sendMessage(
                    { msg: content },
                    zaloUserId,
                    ThreadType.User
                );
                console.log(`Sent message to Zalo user ${zaloUserId}`);
            } else {
                console.warn(`Could not find Zalo user for conversation ${chatwootConversationId}`);
            }
        } catch (error) {
            console.error("Error processing webhook:", error);
        }
    }

    res.status(200).send('OK');
});

app.listen(PORT, () => {
    console.log(`Webhook server listening on port ${PORT}`);
});
```

**Bước 2: Cấu hình Webhook trên Chatwoot**

1.  Vào `Settings` -> `Inboxes` và chọn API Channel.
2.  Chuyển qua tab `Settings`.
3.  Nhập URL của webhook server vào mục "Webhooks" (ví dụ: `http://your-server-ip:3000/webhook`). Dùng `ngrok` khi phát triển ở local.
4.  Tick vào sự kiện `message_created`.
5.  Lưu lại.

## 4. Rủi Ro Tiềm Ẩn và Cách Xử Lý (MVP)

1.  **Rủi ro: Gửi tin nhắn thất bại.**
    *   **Xử lý:** Dùng `try...catch` và ghi log lỗi ra console.

2.  **Rủi ro: Không tìm thấy `zaloUserId`.**
    *   **Xử lý:** Kiểm tra `if (zaloUserId)`, nếu không có thì ghi log cảnh báo và bỏ qua.

3.  **Rủi ro: Vòng lặp vô hạn (Infinite Loop).**
    *   **Xử lý:** Luôn kiểm tra `payload.message_type === 'outgoing'` ở webhook và `message.isSelf` ở Zalo listener.

4.  **Rủi ro: Giới hạn API của Zalo.**
    *   **Xử lý:** Với MVP, chỉ cần nhận biết về rủi ro này.
