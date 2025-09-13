# Zalo-Chatwoot Integration Server

> [!NOTE]
> This project acts as a bridge between a personal Zalo account (using the unofficial `zca-js` library) and a Chatwoot instance, enabling bidirectional communication.

> [!WARNING]
> Using the unofficial Zalo API (`zca-js`) could get your account locked or banned. We are not responsible for any issues that may happen. Use it at your own risk.

---

## Table of Contents

-   [Overview](#overview)
-   [System Architecture](#system-architecture)
-   [Features](#features)
-   [Setup & Configuration](#setup--configuration)
-   [Prerequisites](#prerequisites)
-   [Chatwoot Setup](#chatwoot-setup)
-   [Project Configuration](#project-configuration)
-   [How it Works (Logic)](#how-it-works-logic)
-   [Zalo to Chatwoot Flow](#zalo-to-chatwoot-flow)
-   [Chatwoot to Zalo Flow](#chatwoot-to-zalo-flow)
-   [About zca-js Library](#about-zca-js-library)
-   [Contributing](#contributing)
-   [License](#license)
-   [Support Our Mission](#support-our-mission)

---

## Overview

This project implements a server that integrates a personal Zalo account with a Chatwoot customer engagement platform. It facilitates seamless, bidirectional communication, allowing customer support agents in Chatwoot to respond to messages from Zalo users, and vice-versa.

It leverages the `zca-js` library for Zalo API interactions, `axios` for Chatwoot API calls, and `express` for handling Chatwoot webhooks.

## System Architecture

Below is a high-level diagram illustrating the bidirectional message flow within the system.

**Chú thích luồng:**
*   `[Z->C]`: Luồng tin nhắn từ Zalo đến Chatwoot.
*   `[C->Z]`: Luồng tin nhắn từ Chatwoot đến Zalo.

```mermaid
graph TD
    subgraph "Zalo"
        ZaloUser("Người dùng Zalo")
        ZaloBot("Tài khoản Zalo Bot")
    end

    subgraph "Chatwoot"
        ChatwootAgent("Nhân viên Chatwoot")
        ChatwootPlatform("Nền tảng Chatwoot")
    end

    subgraph "Ứng dụng tích hợp (Server Node.js)"
        ZaloListener("zca-js Listener")
        ExpressServer("Express Webhook Server")
        AppLogic("Logic ứng dụng: index.js")
        ZaloContacts("zalo_contacts.json")
    end

    %% Flow Zalo -> Chatwoot
    ZaloUser -- "[Z->C] 1. Gửi tin nhắn" --> ZaloBot
    ZaloBot -- "[Z->C] 2. Tin nhắn đến" --> ZaloListener
    ZaloListener -- "[Z->C] 3. Xử lý" --> AppLogic
    AppLogic -- "[Z->C] 4. Đọc/Ghi ánh xạ" --> ZaloContacts
    AppLogic -- "[Z->C] 5. Tạo/Cập nhật Contact/Conversation & Gửi tin nhắn" --> ChatwootPlatform
    ChatwootPlatform -- "[Z->C] 6. Hiển thị tin nhắn" --> ChatwootAgent

    %% Flow Chatwoot -> Zalo
    ChatwootAgent -- "[C->Z] 1. Trả lời tin nhắn" --> ChatwootPlatform
    ChatwootPlatform -- "[C->Z] 2. Gửi Webhook (message_created)" --> ExpressServer
    ExpressServer -- "[C->Z] 3. Chuyển tiếp" --> AppLogic
    AppLogic -- "[C->Z] 4. Đọc ánh xạ" --> ZaloContacts
    AppLogic -- "[C->Z] 5. Gửi tin nhắn qua zca-js" --> ZaloBot
    ZaloBot -- "[C->Z] 6. Gửi tin nhắn" --> ZaloUser
```

## Features

-   **Bidirectional Messaging:**
    -   Forwards incoming Zalo messages to Chatwoot conversations.
    -   Forwards agent replies from Chatwoot back to the corresponding Zalo user.
-   **Automated Contact & Conversation Management:** Automatically creates new contacts and conversations in Chatwoot for new Zalo users.
-   **Dynamic ID Mapping:** Maintains a mapping between Zalo user IDs and Chatwoot conversation IDs using `zalo_contacts.json`.

## Setup & Configuration

### Prerequisites

-   Node.js (v18 or higher recommended)
-   npm or bun (package manager)
-   A running Chatwoot instance (cloud or self-hosted)
-   A Zalo account for the bot.

### Chatwoot Setup

1.  **Create an API Channel Inbox:**
    *   In Chatwoot, navigate to `Settings` -> `Inboxes` -> `Add Inbox`.
    *   Select `API` as the channel type.
    *   Give it a descriptive name (e.g., "Zalo Integration").
    *   Note down the `Inbox ID` and your `Account ID`.
2.  **Generate an API Access Token:**
    *   Go to `Profile` -> `Settings` -> `Applications` -> `Access Tokens`.
    *   Generate a new API Access Token with appropriate permissions.
3.  **Configure Webhook:**
    *   After creating the API Channel, go to its `Settings` tab.
    *   In the `Webhooks` section, add your server's public URL (e.g., `http://your-server-ip:3012/webhook` or an `ngrok` URL for local development).
    *   Subscribe to the `message_created` event.

### Project Configuration

1.  **Install Dependencies:**
    ```bash
    npm install
    # or bun install
    ```
2.  **`cookie.json`:**
    *   This file stores your Zalo login session. You'll need to obtain this (e.g., using browser extensions or other methods) and place it in the project root.
3.  **`zalo_contacts.json`:**
    *   Create an empty JSON file named `zalo_contacts.json` in the project root. Its initial content should be `{}`. This file will be automatically populated.
4.  **Update `index.js` Configuration:**
    *   Open `index.js` and update the `CHATWOOT_URL`, `CHATWOOT_API_TOKEN`, `CHATWOOT_ACCOUNT_ID`, and `CHATWOOT_INBOX_ID` constants with your Chatwoot details.

## How it Works (Logic)

### Zalo to Chatwoot Flow (Incoming Messages)

1.  **Zalo Listener:** The server's `zca-js` listener detects an incoming message from a Zalo user.
2.  **User Identification:** It checks `zalo_contacts.json` to see if the Zalo user is already mapped to a Chatwoot conversation.
3.  **New User Handling:** If it's a new Zalo user, the system:
    *   Creates a new Contact in Chatwoot.
    *   Creates a new Conversation in Chatwoot linked to that Contact.
    *   Saves the new Zalo User ID to Chatwoot Conversation ID mapping in `zalo_contacts.json`. 
4.  **Message Forwarding:** The Zalo message content is then sent to the corresponding Chatwoot conversation.

### Chatwoot to Zalo Flow (Outgoing Replies)

1.  **Webhook Trigger:** When a Chatwoot agent replies to a conversation, Chatwoot sends a `message_created` webhook to the server's `/webhook` endpoint.
2.  **Conversation Lookup:** The server extracts the Chatwoot `conversation_id` from the webhook payload.
3.  **Zalo User Mapping:** It performs a reverse lookup in `zalo_contacts.json` to find the associated `zaloUserId`.
4.  **Message Sending:** The agent's reply is then sent to the identified Zalo user via the `zca-js` API.

---

## About zca-js Library

This project utilizes the `zca-js` library for interacting with the Zalo API. For detailed information on `zca-js` installation, usage, and API documentation, please refer to its official resources:

*   **GitHub Repository:** [https://github.com/tdung/zca-js](https://github.com/tdung/zca-js)
*   **API Documentation:** [https://tdung.gitbook.io/zca-js](https://tdung.gitbook.io/zca-js)

---

## Contributing

We welcome contributions from the community! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details on how to:

- 🐛 Report bugs and issues
- ✨ Suggest new features
- 🔧 Submit code contributions
- 📚 Improve documentation
- 🧪 Add or improve tests
- 🔒 Report security vulnerabilities

For more information, please read our [Code of Conduct](CODE_OF_CONDUCT.md) and [Security Policy](SECURITY.md) before participating.

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## **Support Our Mission**

- ⭐ **Star our repositories** if you find them useful!  
- 🔄 **Share** with your network to help us grow  
- 💡 **Contribute** your ideas and code