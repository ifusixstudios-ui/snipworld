const express = require('express'), http = require('http'), path = require('path');
const { Server } = require('socket.io');
const PORT = process.env.PORT || 3000, MAX = 10, TICK = 1000 / 15;
const COLORS = [0xd32f2f,0x1e88e5,0x43a047,0xfdd835,0x8e24aa,0xfb8c00,0x00acc1,0xec407a,0xf5f5f5,0x212121];

const app = express(), server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 2048 });
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/health', (req, res) => res.send('ok'));

const rooms = new Map(); // code -> Map(socket.id -> player)
const clean = n => (typeof n === 'string' ? n.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 16) : '') || 'Driver';
const newCode = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do c = Array.from({ length: 5 }, () => abc[Math.random() * abc.length | 0]).join(''); while (rooms.has(c));
  return c;
};
// [x,y,z,heading,speed,flags, footX,footY,footZ,footHeading]
const limit = [6600, 500, 6600, 1e5, 100, 15, 6600, 500, 6600, 1e5];
const valid = s => Array.isArray(s) && s.length === limit.length &&
  s.every((v, i) => Number.isFinite(v) && Math.abs(v) <= limit[i]);
const roster = code => io.to(code).emit('roster',
  [...rooms.get(code).values()].map(({ id, name, color, car }) => ({ id, name, color, car })));

function leave(socket) {
  const code = socket.data.room, room = rooms.get(code);
  socket.data.room = null;
  if (!room) return;
  room.delete(socket.id);
  socket.leave(code);
  if (room.size) roster(code); else rooms.delete(code);
}
const car = c => (typeof c === 'string' && /^[a-z0-9]{1,8}$/.test(c) ? c : 'sedan');
function enter(socket, code, name, ack, model) {
  const room = rooms.get(code);
  if (!room) return ack({ error: 'No room with that code.' });
  if (socket.data.room === code) return ack({ error: 'You are already in this room.' });
  if (room.size >= MAX) return ack({ error: 'That room is full (10/10).' });
  leave(socket);
  const used = new Set([...room.values()].map(p => p.slot));
  let slot = 0;
  while (used.has(slot)) slot++;
  room.set(socket.id, { id: socket.id, name: clean(name), color: COLORS[slot], slot, state: null, car: car(model) });
  socket.data.room = code;
  socket.join(code);
  ack({ code, id: socket.id, slot, color: COLORS[slot] });
  roster(code);
}

io.on('connection', socket => {
  let last = 0, lastRoomAction = 0;
  const throttled = ack => {
    if (Date.now() - lastRoomAction < 500) { ack({ error: 'Please wait a moment and try again.' }); return true; }
    lastRoomAction = Date.now();
    return false;
  };
  socket.on('create', (data, ack) => {
    if (typeof ack !== 'function' || throttled(ack)) return;
    if (rooms.size >= 500) return ack({ error: 'The server has no free rooms.' });
    const code = newCode();
    rooms.set(code, new Map());
    enter(socket, code, data && data.name, ack, data && data.car);
  });
  socket.on('join', (data, ack) => {
    if (typeof ack !== 'function' || throttled(ack)) return;
    enter(socket, String((data && data.code) || '').toUpperCase().slice(0, 5), data && data.name, ack, data && data.car);
  });
  let lastCar = 0;
  socket.on('car', data => {
    const p = rooms.get(socket.data.room)?.get(socket.id);
    if (!p || Date.now() - lastCar < 300) return;
    lastCar = Date.now();
    p.car = car(data && data.car);
    roster(socket.data.room);
  });
  socket.on('leave', () => leave(socket));
  // A socket can only ever write its own entry, in the room the server put it in.
  socket.on('state', s => {
    const p = rooms.get(socket.data.room)?.get(socket.id);
    if (!p || Date.now() - last < 40 || !valid(s)) return;
    last = Date.now();
    p.state = s;
  });
  socket.on('disconnect', () => leave(socket));
});

setInterval(() => {
  for (const [code, room] of rooms)
    io.to(code).volatile.emit('snapshot', [...room.values()].filter(p => p.state).map(p => [p.id, p.state]));
}, TICK);

server.listen(PORT, '0.0.0.0', () => console.log(`Gorge Run on http://localhost:${PORT}`));
