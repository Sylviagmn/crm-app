import localtunnel from "localtunnel";

const tunnel = await localtunnel({ port: 3000 });
console.log("URL:", tunnel.url);

tunnel.on("close", () => console.log("Tunnel closed"));
tunnel.on("error", (err) => console.error("Tunnel error:", err));

// Keep process alive
setInterval(() => {}, 1000 * 60 * 60);
