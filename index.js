import { Zalo, ThreadType } from "zca-js";
import fs from "fs/promises";
import axios from "axios";
import express from "express";

// --- Configuration (User needs to fill this in) ---
const CHATWOOT_URL = "https://1a4f2b78663b.ngrok-free.app"; // e.g., https://app.chatwoot.com
const CHATWOOT_API_TOKEN = "Jw1rZykerpdt9Xw41Shwgv6g"; // Kien Ta Thuc
const CHATWOOT_ACCOUNT_ID = "1"; // The ID of your Chatwoot account, cái này lấy trong Account Settings
const CHATWOOT_INBOX_NAME = "Zalo Kiên"; // The name of your API Channel inbox
const CHATWOOT_INBOX_ID = "7"; // The ID of your API Channel inbox, cái này lấy bằng cách gọi API get Inbox list

const ZALO_CONTACTS_FILE = './zalo_contacts.json';

// --- Shared Variables ---
let api; // Zalo API instance, accessible globally after login

// --- Axios instance for Chatwoot API ---
const chatwootAPI = axios.create({
    baseURL: CHATWOOT_URL,
    headers: {
        'Content-Type': 'application/json',
        'api_access_token': CHATWOOT_API_TOKEN
    }
});

// --- Helper Functions for Chatwoot API (Zalo -> Chatwoot) ---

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

// --- Main Zalo Integration Logic ---

async function initializeZaloListener() {
    console.log("Initializing Zalo integration...");

    // 1. Zalo Login
    const zalo = new Zalo();
    const cookieData = JSON.parse(await fs.readFile("./cookie.json", "utf-8"));
    api = await zalo.login(cookieData); // Assign to the global 'api' variable
    console.log("Zalo login successful.");

    // 2. Zalo Message Listener (Zalo -> Chatwoot)
    api.listener.on("message", async (message) => {
        if (message.isSelf) return;

        console.log("Received new message from Zalo:", message.data.content);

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
                const sourceId = await createChatwootContact(CHATWOOT_ACCOUNT_ID, CHATWOOT_INBOX_ID, zaloUserName);
                conversationId = await createChatwootConversation(CHATWOOT_ACCOUNT_ID, sourceId);

                // Save new user mapping
                contacts[zaloUserId] = {
                    source_id: sourceId,
                    conversation_id: conversationId
                };
                await fs.writeFile(ZALO_CONTACTS_FILE, JSON.stringify(contacts, null, 2));
                console.log(`Saved new contact mapping for ${zaloUserName}`);
            }

            await sendChatMessage(CHATWOOT_ACCOUNT_ID, conversationId, content);

        } catch (err) {
            console.error("Error processing Zalo message:", err);
        }
    });

    api.listener.start();
    console.log("Listening for new Zalo messages...");
}

// --- Express Server Setup ---

const app = express();
app.use(express.json()); // Middleware to parse JSON bodies

const PORT = 3012;

// Webhook endpoint for Chatwoot -> Zalo
app.post('/webhook', async (req, res) => {
    const payload = req.body;

    // Ensure Zalo API is initialized before processing
    if (!api) {
        console.warn("Webhook received, but Zalo API not ready. Please wait.");
        return res.status(503).send({ error: "Zalo service not initialized" });
    }

    // Filter for outgoing messages created by an agent
    if (payload.event === 'message_created' && payload.message_type === 'outgoing') {
        console.log("Received outgoing message from Chatwoot:", payload.content);
        const content = payload.content;
        const chatwootConversationId = payload.conversation.id;

        try {
            const contactsData = await fs.readFile(ZALO_CONTACTS_FILE, 'utf-8');
            const contacts = JSON.parse(contactsData);
            
            // Reverse lookup to find zaloUserId from conversationId
            const zaloUserId = Object.keys(contacts).find(
                key => contacts[key].conversation_id === chatwootConversationId
            );

            if (zaloUserId) {
                await api.sendMessage(
                    { msg: content },
                    zaloUserId,
                    ThreadType.User
                );
                console.log(`Successfully sent message to Zalo user ${zaloUserId}`);
            } else {
                console.warn(`Could not find a matching Zalo user for Chatwoot conversation ${chatwootConversationId}`);
            }
        } catch (error) {
            console.error("Error processing Chatwoot webhook:", error);
        }
    }

    res.status(200).send('OK'); // Always respond 200 to Chatwoot
});

// Start the server, then initialize the Zalo listener
app.listen(PORT, () => {
    console.log(`Express server listening on port ${PORT}`);
    initializeZaloListener().catch(err => {
        console.error("Failed to initialize Zalo listener:", err);
        process.exit(1);
    });
});
