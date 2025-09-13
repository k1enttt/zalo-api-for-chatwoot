import { Zalo } from "zca-js";
import http from "http";
import fs from "fs/promises";
import axios from "axios";

// --- Configuration (User needs to fill this in) ---
const CHATWOOT_URL = "https://1a4f2b78663b.ngrok-free.app"; // e.g., https://app.chatwoot.com
const CHATWOOT_API_TOKEN = "Jw1rZykerpdt9Xw41Shwgv6g"; // Kien Ta Thuc
const CHATWOOT_ACCOUNT_ID = "1"; // The ID of your Chatwoot account, cái này lấy trong Account Settings
const CHATWOOT_INBOX_NAME = "Zalo Kiên"; // The name of your API Channel inbox
const CHATWOOT_INBOX_ID = "7"; // The ID of your API Channel inbox, cái này lấy bằng cách gọi API get Inbox list

const ZALO_CONTACTS_FILE = './zalo_contacts.json';

// --- Axios instance for Chatwoot API ---
const chatwootAPI = axios.create({
    baseURL: CHATWOOT_URL,
    headers: {
        'Content-Type': 'application/json',
        'api_access_token': CHATWOOT_API_TOKEN
    }
});

// --- Helper Functions for Chatwoot API ---

async function createChatwootContact(accountId, inboxId, name) {
    try {
        console.log(`Creating Chatwoot contact for: ${name}`);
        const response = await chatwootAPI.post(`/api/v1/accounts/${accountId}/contacts`, {
            inbox_id: inboxId,
            name: name
        });
        console.log(`Created Chatwoot contact:`, JSON.stringify(response.data, null, 2));
        return response.data.payload.contact_inbox.source_id;
    } catch (error) {
        console.error("Error creating Chatwoot contact:", error.response ? error.response.data : error.message);
        throw error;
    }
}

async function createChatwootConversation(accountId, sourceId) {
    try {
        console.log(`Creating Chatwoot conversation for source_id: ${sourceId}`);
        const response = await chatwootAPI.post(`/api/v1/accounts/${accountId}/conversations`, {
            source_id: sourceId,
            inbox_id: CHATWOOT_INBOX_ID
        });
        console.log(`Created Chatwoot conversation:`, JSON.stringify(response.data, null, 2));
        return response.data.id; // conversation_id
    } catch (error) {
        console.error("Error creating Chatwoot conversation:", error.response ? error.response.data : error.message);
        throw error;
    }
}

async function sendChatMessage(accountId, conversationId, content) {
    try {
        const response = await chatwootAPI.post(`/api/v1/accounts/${accountId}/conversations/${conversationId}/messages`, {
            content: content,
            message_type: "incoming"
        });
        console.log(`Sent message to Chatwoot, this is response:`, JSON.stringify(response.data, null, 2));
        console.log(`Successfully forwarded message to Chatwoot conversation ${conversationId}`);
    } catch (error) {
        console.error("Error sending message to Chatwoot:", error.response ? error.response.data : error.message);
    }
}

// --- Main Application Logic ---

async function main() {
    console.log("Starting application...");

    // 1. Get Chatwoot Account ID on startup
    const accountId = CHATWOOT_ACCOUNT_ID;
    console.log(`Chatwoot Account ID: ${accountId}`);

    // 2. Zalo Login
    const zalo = new Zalo();
    const cookieData = JSON.parse(await fs.readFile("./cookie.json", "utf-8"));
    const api = await zalo.login(cookieData);

    // 3. Zalo Message Listener
    api.listener.on("message", async (message) => {
        if (message.isSelf) return;

        console.log("New message from Zalo:", message.data.content);

        const zaloUserId = message.threadId;
        const zaloUserName = message.data.dName;
        const content = message.data.content;

        try {
            const contactsData = await fs.readFile(ZALO_CONTACTS_FILE, 'utf-8');
            const contacts = JSON.parse(contactsData);

            let conversationId;

            if (contacts[zaloUserId]) {
                // Existing user
                console.log(`Existing Zalo user found: ${zaloUserName}`);
                conversationId = contacts[zaloUserId].conversation_id;
            } else {
                // New user
                console.log(`New Zalo user detected: ${zaloUserName}`);
                const sourceId = await createChatwootContact(accountId, CHATWOOT_INBOX_ID, zaloUserName);
                console.log(`Created Chatwoot contact with source_id: ${sourceId}`);

                conversationId = await createChatwootConversation(accountId, sourceId);
                console.log(`Created Chatwoot conversation with ID: ${conversationId}`);

                // Save new user mapping
                contacts[zaloUserId] = {
                    source_id: sourceId,
                    conversation_id: conversationId
                };
                await fs.writeFile(ZALO_CONTACTS_FILE, JSON.stringify(contacts, null, 2));
                console.log(`Saved new contact mapping for ${zaloUserName}`);
            }

            // Send the message to the determined conversation
            await sendChatMessage(accountId, conversationId, content);

        } catch (err) {
            console.error("Error processing Zalo message:", err);
        }
    });

    api.listener.start();
    console.log("Listening for new Zalo messages...");
}

// --- Server Setup ---

const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("Zalo-Chatwoot integration is running...\n");
});

const PORT = 3012;
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    main().catch(err => {
        console.error("Critical error in main function:", err);
        process.exit(1);
    });
});