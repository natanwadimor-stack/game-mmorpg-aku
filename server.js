const express=require('express');const app=express();const http=require('http').createServer(app);const {Server}=require('socket.io');const io=new Server(http);
app.use(express.static(__dirname));
const W=50,H=34;
let players={},chat=[];
// BUAT DUNIA
let world=[];
for(let y=0;y<H;y++){
 let row=[];
 for(let x=0;x<W;x++){
  let t='grass';
  if(y>20) t='dirt';
  if(y>26) t='stone';
  if(Math.random()<0.02) t='diamond';
  if(x>42&&y>10&&y<16) t='water';
  if(x<4) t='sand';
  row.push(t);
 }
 world.push(row);
}
// TARUH POHON + RUMAH CONTOH
function tree(x,y){world[y][x]='wood';world[y-1][x]='wood';world[y-2][x]='leaves';world[y-2][x-1]='leaves';world[y-2][x+1]='leaves';world[y-3][x]='leaves';}
tree(10,18);tree(15,18);tree(22,18);tree(30,18);tree(35,18);
for(let x=18;x<24;x++){world[14][x]='plank';world[15][x]='plank';world[16][x]='plank';}
world[14][20]='air';world[15][20]='air';
let colors=['#2563eb','#dc2626','#16a34a','#9333ea','#f97316','#0ea5e9'];
function broadcast(){io.emit('update',{players,world,chat});}
setInterval(broadcast,50);
io.on('connection',s=>{
 s.on('join',d=>{
   players[s.id]={id:s.id,name:d.name||'Player',x:1200,y:800,hp:20,maxHp:20,hunger:100,level:1,color:colors[Object.keys(players).length%colors.length],moving:false};
   chat.push('🟢 '+players[s.id].name+' masuk DawnCraft');broadcast();
 });
 s.on('move',d=>{if(players[s.id]){players[s.id].x=d.x;players[s.id].y=d.y;players[s.id].moving=d.moving;}});
 s.on('mine',d=>{
   if(world[d.y]&&world[d.y][d.x]!==undefined){
     world[d.y][d.x]='air';
     io.emit('blockChange',{x:d.x,y:d.y,type:'air'});
     s.emit('giveBlock',{type:d.type});
     broadcast();
   }
 });
 s.on('place',d=>{
   if(world[d.y]&&world[d.y][d.x]!==undefined){
     world[d.y][d.x]=d.type;
     io.emit('blockChange',{x:d.x,y:d.y,type:d.type});
     broadcast();
   }
 });
 s.on('chat',m=>{if(players[s.id]){chat.push(players[s.id].name+': '+m);if(chat.length>30)chat.shift();broadcast();}});
 s.on('disconnect',()=>{if(players[s.id]){chat.push('🔴 '+players[s.id].name+' keluar');delete players[s.id];broadcast();}});
});
http.listen(process.env.PORT||3000,()=>console.log('DawnCraft jalan'));
