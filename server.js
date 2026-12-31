const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

const players = new Map();
const WORLD_LIMIT = 24;

function safeName(value) {
  return String(value || "Cat").trim().replace(/[<>]/g, "").slice(0, 16) || "Cat";
}
function snapshot() {
  return [...players.values()];
}

io.on("connection", (socket) => {
  socket.on("join-world", (data = {}) => {
    const player = {
      id: socket.id,
      name: safeName(data.name),
      color: ["#f6b26b", "#a4c2f4", "#b6d7a8", "#d5a6bd", "#c9daf8", "#f4cccc"][Math.floor(Math.random() * 6)],
      x: (Math.random() - 0.5) * 8,
      z: (Math.random() - 0.5) * 8,
      rotation: 0
    };
    players.set(socket.id, player);
    socket.emit("world-state", snapshot());
    socket.broadcast.emit("player-joined", player);
  });

  socket.on("move", (data = {}) => {
    const player = players.get(socket.id);
    if (!player) return;
    const x = Number(data.x), z = Number(data.z), rotation = Number(data.rotation);
    if (![x, z, rotation].every(Number.isFinite)) return;
    player.x = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, x));
    player.z = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, z));
    player.rotation = rotation;
    socket.broadcast.emit("player-moved", player);
  });

  socket.on("chat", (message) => {
    const player = players.get(socket.id);
    if (!player) return;
    const clean = String(message || "").trim().replace(/[<>]/g, "").slice(0, 120);
    if (clean) io.emit("chat", { name: player.name, message: clean });
  });

  socket.on("disconnect", () => {
    players.delete(socket.id);
    io.emit("player-left", socket.id);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`CAT LIFE is running on http://localhost:${PORT}`);
});