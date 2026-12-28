const express=require('express'); const http=require('http'); const {Server}=require('socket.io');
const app=express(); const server=http.createServer(app); const io=new Server(server);
app.use(express.static(__dirname));
let players={}, monsters=[], spawns=[], npcs=[
 {id:1,name:'👴 Kakek Bijak',x:500,y:400,msg:'Selamat datang di desa! Bunuh Slime dapat EXP!'},
 {id:2,name:'👩‍⚕️ Penyembuh',x:900,y:600,msg:'Mau heal? Tekan Q untuk potion!'},
 {id:3,name:'⚒️ Pandai Besi',x:1300,y:350,msg:'Boss Dragon ada di utara! Hati-hati!'},
 {id:4,name:'🧙‍♂️ Penyihir',x:1800,y:800,msg:'Kamu bisa bikin spawn sendiri di menu!'},
];
let boss={x:2000,y:300,hp:5000,maxHp:5000,name:'🐉 DARK DRAGON',radius:60};
function spawnMonster(){const t=[{name:'🟢 Slime',hp:50,dmg:5,exp:20,r:18},{name:'👺 Goblin',hp:120,dmg:12,exp:45,r:22},{name:'🐺 Wolf',hp:180,dmg:18,exp:70,r:24},{name:'👹 Orc',hp:300,dmg:25,exp:120,r:28}][Math.floor(Math.random()*4)];return{id:Date.now()+Math.random(),name:t.name,hp:t.hp,maxHp:t.hp,dmg:t.dmg,exp:t.exp,radius:t.r,x:Math.random()*2200+100,y:Math.random()*1400+100};}
for(let i=0;i<20;i++)monsters.push(spawnMonster());
function emitAll(){io.emit('update',{players,monsters,boss,npcs,spawns});}
io.on('connection',s=>{
 s.on('join',d=>{players[s.id]={id:s.id,name:d.name||'Player',charClass:d.charClass||'Knight',skin:d.skin||'#ef4444',weapon:d.weapon||'⚔️',x:600,y:500,hp:100,maxHp:100,level:1,exp:0,expNext:100,atk:15,kills:0,skillCd:0};emitAll();});
 s.on('move',pos=>{if(players[s.id]){players[s.id].x=pos.x;players[s.id].y=pos.y;emitAll();}});
 s.on('attack',()=>{let p=players[s.id];if(!p)return;monsters.forEach((m,i)=>{if(Math.hypot(p.x-m.x,p.y-m.y)<100){m.hp-=p.atk;if(m.hp<=0){p.exp+=m.exp;p.kills++;if(p.exp>=p.expNext){p.level++;p.exp-=p.expNext;p.expNext=Math.floor(p.expNext*1.5);p.maxHp+=20;p.hp=p.maxHp;p.atk+=5;}monsters.splice(i,1);monsters.push(spawnMonster());}}});let bd=Math.hypot(p.x-boss.x,p.y-boss.y);if(bd<140){boss.hp-=p.atk;if(boss.hp<=0){p.exp+=500;p.level+=2;boss.hp=boss.maxHp;boss.x=Math.random()*2200+100;boss.y=Math.random()*1200+100;}}monsters.forEach(m=>{if(Math.hypot(p.x-m.x,p.y-m.y)<55)p.hp-=m.dmg*0.1;});if(bd<100)p.hp-=3;if(p.hp<=0){p.hp=p.maxHp;p.x=600;p.y=500;}emitAll();});
 s.on('skill',type=>{let p=players[s.id];if(!p||Date.now()<p.skillCd)return;p.skillCd=Date.now()+3000;
   if(type=='fire'){monsters.forEach(m=>{if(Math.hypot(p.x-m.x,p.y-m.y)<250)m.hp-=80;});boss.hp-=150;}
   if(type=='heal'){p.hp=Math.min(p.maxHp,p.hp+50);}
   if(type=='dash'){p.x+=200;}
   emitAll();});
 s.on('createSpawn',pos=>{spawns.push({id:Date.now(),x:pos.x,y:pos.y,name:pos.name||'Spawn Player',owner:players[s.id]?.name||'Anon'});emitAll();});
 s.on('teleport',pos=>{if(players[s.id]){players[s.id].x=pos.x;players[s.id].y=pos.y;emitAll();}});
 s.on('disconnect',()=>{delete players[s.id];emitAll();});
});
server.listen(process.env.PORT||8080,()=>console.log('jalan'));
