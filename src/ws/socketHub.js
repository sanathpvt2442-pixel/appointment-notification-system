import { WebSocketServer } from "ws";

export function createSocketHub(server, getSnapshot) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  function broadcast(type, extra = {}) {
    const message = JSON.stringify({
      type,
      timestamp: new Date().toISOString(),
      ...getSnapshot(),
      ...extra,
    });

    for (const client of wss.clients) {
      if (client.readyState === 1) {
        client.send(message);
      }
    }
  }

  wss.on("connection", (socket) => {
    // Send immediate snapshot so refreshed Display or Doctor tabs recover state right away.
    socket.send(
      JSON.stringify({
        type: "snapshot",
        timestamp: new Date().toISOString(),
        ...getSnapshot(),
      })
    );

    socket.on("message", (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg?.type === "ping") {
          socket.send(JSON.stringify({ type: "pong", timestamp: new Date().toISOString() }));
        } else if (msg?.type === "request-snapshot") {
          socket.send(
            JSON.stringify({
              type: "snapshot",
              timestamp: new Date().toISOString(),
              ...getSnapshot(),
            })
          );
        }
      } catch {
        // Ignore malformed client frames cleanly
      }
    });
  });

  return { wss, broadcast };
}
