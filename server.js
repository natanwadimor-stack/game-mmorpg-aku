const express = require('express');
const app = express();
const http = require('http').createServer(app);
const { Server } = require('socket.io');
const io = new Server(http);

app.use(express.static(__dirname));

let players = {};
let chat = [];
let spawns = [{x:1200, y:650, name:'Desa Dawn'}];
let npcs = [
  {x:1250, y:600, name:'Kepala Desa', msg:'Selamat datang di Desa Dawn!'},
  {x:1100, y:700, name:'Penyembuh', msg:'Butuh heal? Tekan Q'},
  {x:1350, y:700, name:'Penjaga Toko', msg:'Mau beli pedang?'}
];
let boss = {x:1800, y:300, hp:5000, maxHp:5000, name:'Dark Dragon', atk:40};

let monsterTypes = [
  {name:'Slime', hp:50, atk:8},
  {name:'Goblin', hp:80, atk:12},
  {name:'Wolf', hp:100, atk:15},
  {name:'Orc', hp:150, atk:20}
];
let monsters = [];
for(let i=0;i<20;i++){
  let t = monsterTypes[i % monsterTypes.length];
  monsters.push({
    id:i,
    x:400 + Math.random()*1600,
    y:300 + Math.random()*1000,
    hp:t.hp, maxHp:t.hp,
    name:t.name, atk:t.atk
  });
}

function broadcast(){
  io.emit('update', {players, monsters, boss, npcs, spawns, chat});
}
// ANTI LAG: kirim update 20x per detik, bukan tiap move
setInterval(broadcast, 50);

io.on('connection', socket => {
  socket.on('join', data => {
    players[socket.id] = {
      id: socket.id,
      name: data.name || 'Player',
      charClass: data.charClass || 'Knight',
      weapon: data.weapon || '⚔️',
      x:1200, y:650,
      hp:300, maxHp:300,
      level:1, exp:0, expNext:100,
      atk:25, quest:0
    };
    chat.push('🟢 ' + players[socket.id].name + ' masuk Desa Dawn');
    if(chat.length>30) chat.shift();
    broadcast();
  });

  socket.on('move', data => {
    let p = players[socket.id];
    if(p){ p.x = data.x; p.y = data.y; }
    // TIDAK broadcast di sini biar nggak nge-lag, biarin interval 50ms yang kirim
  });

  socket.on('attack', () => {
    let p = players[socket.id];
    if(!p) return;
    monsters.forEach(m => {
      if(Math.hypot(p.x-m.x, p.y-m.y) < 120){
        m.hp -= p.atk;
        if(m.hp <= 0){
          p.exp += 30;
          if(p.quest < 3) p.quest++;
          if(p.exp >= p.expNext){
            p.level++; p.exp = 0; p.expNext += 50;
            p.maxHp += 50; p.hp = p.maxHp; p.atk += 5;
          }
          let t = monsterTypes.find(x=>x.name==m.name) || monsterTypes[0];
          m.hp = t.hp; m.maxHp = t.hp;
          m.x = 400 + Math.random()*1600;
          m.y = 300 + Math.random()*1000;
        }
      }
    });
    if(Math.hypot(p.x-boss.x, p.y-boss.y) < 160){
      boss.hp -= p.atk * 2;
      if(boss.hp <= 0){ boss.hp = boss.maxHp; chat.push('🎉 ' + p.name + ' membunuh Dark Dragon!'); }
    }
    broadcast();
  });

  socket.on('skill', type => {
    let p = players[socket.id];
    if(!p) return;
    if(type == 'heal'){
      p.hp = Math.min(p.maxHp, p.hp + 150);
    }
    if(type == 'fire'){
      monsters.forEach(m => {
        if(Math.hypot(p.x-m.x, p.y-m.y) < 220) m.hp -= 50;
      });
      if(Math.hypot(p.x-boss.x, p.y-boss.y) < 250) boss.hp -= 80;
    }
    if(type == 'dash'){
      p.x += 80;
    }
    broadcast();
  });

  socket.on('chat', msg => {
    let p = players[socket.id];
    if(p && msg){
      chat.push(p.name + ': ' + msg);
      if(chat.length>30) chat.shift();
      broadcast();
    }
  });

  socket.on('createSpawn', data => {
    spawns.push(data);
    broadcast();
  });

  socket.on('teleport', data => {
    let p = players[socket.id];
    if(p){ p.x = data.x; p.y = data.y; broadcast(); }
  });

  socket.on('disconnect', () => {
    if(players[socket.id]){
      chat.push('🔴 ' + players[socket.id].name + ' keluar');
      delete players[socket.id];
      broadcast();
    }
  });
});

http.listen(process.env.PORT || 3000, () => {
  console.log('Server Desa Dawn jalan di port ' + (process.env.PORT || 3000));
});
