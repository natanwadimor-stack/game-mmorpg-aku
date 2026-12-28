const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(__dirname));
let players = {};
io.on('connection', (socket) => {
  socket.on('join', (data) => {
    players[socket.id] = { id: socket.id, name: data.name, x:400, y:300, money:2000 };
    io.emit('updatePlayers', players);
  });
  socket.on('move', (pos) => {
    if (players[socket.id]) { players[socket.id].x = pos.x; players[socket.id].y = pos.y; io.emit('updatePlayers', players); }
  });
  socket.on('chat', (msg) => { io.emit('chat', { name: players[socket.id]?.name, msg }); });
  socket.on('disconnect', () => { delete players[socket.id]; io.emit('updatePlayers', players); });
});
server.listen(process.env.PORT || 3000, () => console.log('Server jalan'));
