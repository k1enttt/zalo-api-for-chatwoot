import { Zalo, ThreadType } from "zca-js";
import http from "http";
import fs from "fs";

async function main() {
    const zalo = new Zalo();
    const cookieData = JSON.parse(fs.readFileSync("./cookie.json", "utf-8"));
    const api = await zalo.login(cookieData);

    api.listener.on("message", (message) => {
        console.log("New message:", message);
    });

    api.listener.start();
    console.log("Listening for new messages...");
}

const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("Zalo listener is running...\n");
});

const PORT = 3012;
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    main();
});