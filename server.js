const path = require("path");
const http = require("http");
const express = require("express");
const { Server } = require("socket.io");
const { RoomManager } = require("./games/roomManager");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
  pingInterval: 10000,
  pingTimeout: 20000
});

const roomManager = new RoomManager(io);

// Fichiers statiques du site
app.use(express.static(path.join(__dirname, "public")));

// Route de vérification d'état (Render, Railway, Docker)
app.get("/health", (_req, res) => {
  res.json({ status: "ok", activeRooms: roomManager.rooms.size, serverTime: Date.now() });
});

io.on("connection", (socket) => {
  // Synchronisation d'horloge client <-> serveur
  socket.on("time:sync", ({ clientSentAt } = {}, ack) => {
    if (typeof ack === "function") {
      ack({ clientSentAt, serverTime: Date.now() });
    }
  });

  socket.on("room:create", (payload, ack) => {
    const res = roomManager.createRoom(socket, payload || {});
    if (typeof ack === "function") ack(res);
  });

  socket.on("room:join", (payload, ack) => {
    const res = roomManager.joinRoom(socket, payload || {});
    if (typeof ack === "function") ack(res);
  });

  socket.on("room:switch_team", ({ teamId } = {}, ack) => {
    const res = roomManager.switchTeam(socket, teamId);
    if (typeof ack === "function") ack(res);
  });

  socket.on("room:rename_team", ({ name } = {}) => {
    roomManager.renameTeam(socket, name);
  });

  socket.on("room:select_game", (payload, ack) => {
    const res = roomManager.selectGame(socket, payload || {});
    if (typeof ack === "function") ack(res);
  });

  socket.on("room:ready", () => {
    roomManager.toggleReady(socket);
  });

  socket.on("room:back_lobby", () => {
    roomManager.returnToLobby(socket);
  });

  socket.on("room:reset", () => {
    roomManager.resetTournament(socket);
  });

  socket.on("chat:send", ({ message } = {}) => {
    roomManager.sendChat(socket, message);
  });

  // Actions des 5 mini-jeux
  socket.on("game:word_guess", ({ guess } = {}, ack) => {
    const res = roomManager.handleWordGuess(socket, guess);
    if (typeof ack === "function") ack(res);
  });

  socket.on("game:memory_click", ({ cellIndex } = {}) => {
    roomManager.handleMemoryClick(socket, cellIndex);
  });

  socket.on("game:estimate_submit", ({ value } = {}, ack) => {
    const res = roomManager.handleEstimateSubmit(socket, value);
    if (typeof ack === "function") ack(res);
  });

  socket.on("game:math_submit", ({ expression } = {}, ack) => {
    const res = roomManager.handleMathSubmit(socket, expression);
    if (typeof ack === "function") ack(res);
  });

  socket.on("game:chrono_stop", (payload) => {
    roomManager.handleChronoStop(socket, payload || {});
  });

  socket.on("disconnect", () => {
    roomManager.detachSocket(socket);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Duel à Distance démarré sur http://localhost:${PORT}`);
});
