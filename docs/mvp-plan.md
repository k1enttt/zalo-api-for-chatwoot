# MVP Plan: Zalo to Chatwoot Integration

## Goal

Forward incoming Zalo messages to a single, hardcoded Chatwoot conversation.

## Prerequisites

1.  **Install `axios`:** The project needs a library to make HTTP requests. `axios` will be used for this.
    ```bash
    npm install axios
    ```
2.  **Obtain Chatwoot Information:** You will need the following details from your Chatwoot account:
    -   `ACCOUNT_ID`
    -   `CONVERSATION_ID` (for the specific conversation you want to send messages to)
    -   `API_ACCESS_TOKEN`
    -   Your Chatwoot instance URL (e.g., `https://app.chatwoot.com`)

## File to Modify

-   `index.js`

## Logic Implementation

The core logic will be added inside the Zalo message listener in `index.js`.

```javascript
// Inside the api.listener.on("message", callback)

// 1. Filter for incoming messages only
if (message.isSelf) {
    return; // Do nothing if the message is from ourselves
}

// 2. Extract the message content
const content = message.data.content;

// 3. Define Chatwoot details (to be filled in with your info)
const CHATWOOT_ACCOUNT_ID = "YOUR_ACCOUNT_ID";
const CHATWOOT_CONVERSATION_ID = "YOUR_CONVERSATION_ID";
const CHATWOOT_API_TOKEN = "YOUR_API_TOKEN";
const CHATWOOT_URL = "https://app.chatwoot.com"; // Or your self-hosted URL

// 4. Construct the API request
const requestUrl = `${CHATWOOT_URL}/api/v1/accounts/${CHATWOOT_ACCOUNT_ID}/conversations/${CHATWOOT_CONVERSATION_ID}/messages`;

const payload = {
    content: content,
    message_type: "incoming"
};

const headers = {
    'Content-Type': 'application/json',
    'api_access_token': CHATWOOT_API_TOKEN
};

// 5. Send the request to Chatwoot
try {
    await axios.post(requestUrl, payload, { headers });
    console.log(`Successfully forwarded message to Chatwoot conversation ${CHATWOOT_CONVERSATION_ID}`);
} catch (error) {
    console.error("Error forwarding message to Chatwoot:", error.message);
}
```
