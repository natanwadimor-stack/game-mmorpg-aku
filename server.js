const express=require('express');const http=require('http');const {Server}=require('socket.io');
const app=express();const server=http.createServer(app);const io=new Server(server);app.use(express.static(__dirname));
let players={},monsters=[],spawns=[],chat=[];
let npcs=[
 {name:'⚔️ Instruktur Knight',x:900,y:350,msg:'Latih pedangmu di Slime dulu!'},
 {name:'🔮 Instruktur Mage',x:1100,y:350,msg:'Mage bisa ledakin 5 monster sekaligus!'},
 {name:'👴 Kepala Desa',x:1200,y:600,msg:'Selamat datang di Desa Dawn! Quest: Bunuh 3 Goblin!'},
 {name:'👩‍⚕️ Penyembuh',x:1200,y:800,msg:'Tekan Q untuk Heal!'},
 {name:'⚒️ Pandai Besi',x:1600,y:500,msg:'Boss Dragon di utara desa!'},
 {name:'🛒 Pedagang',x:800,y:650,msg:'Jual beli potion disini!'},
];
let boss={x:2000,y:300,hp:5000,maxHp:5000,name:'🐉 DARK DRAGON'};
function spawnMonster(){const t=[{name:'🟢 Slime',hp:50,dmg:5,exp:20},{name:'👺 Goblin',hp:120,dmg:12,exp:45},{name:'🐺 Wolf',hp:180,dmg:18,exp:70},{name:'👹 Orc',hp:300,dmg:25,exp:120}][Math.floor(Math.random()*4)];return{id:Date.now()+Math.random(),name:t.name,hp:t.hp,maxHp:t.hp,dmg:t.dmg,exp:t.exp,x:Math.random()*2200+100,y:Math.random()*1400+100};}
for(let i=0;i<25;i++)monsters.push(spawnMonster());
function emitAll(){io.emit('update',{players,monsters,boss,npcs,spawns,chat});}
io.on('connection',s=>{
 s.on('join',d=>{players[s.id]={id:s.id,name:d.name||'Player',charClass:d.charClass||'Knight',skin:d.skin||'#dc2626',weapon:d.weapon||'⚔️',x:1200,y:650,hp:1759,maxHp:1759,mp:590,maxMp:590,level:1,exp:0,expNext:100,atk:25,kills:0,gold:414000,skillCd:0,quest:0};chat.push(`[Sistem] ${d.name} masuk Desa Dawn!`);emitAll();});
 s.on('move',pos=>{if(players[s.id]){players[s.id].x=pos.x;players[s.id].y=pos.y;emitAll();}});
 s.on('attack',()=>{let p=players[s.id];if(!p)return;monsters.forEach((m,i)=>{if(Math.hypot(p.x-m.x,p.y-m.y)<110){m.hp-=p.atk;if(m.hp<=0){p.exp+=m.exp;p.kills++;if(p.quest<3&&m.name.includes('Goblin'))p.quest++;if(p.exp>=p.expNext){p.level++;p.exp-=p.expNext;p.expNext=Math.floor(p.expNext*1.5);p.maxHp+=200;p.hp=p.maxHp;p.atk+=10;}monsters.splice(i,1);monsters.push(spawnMonster());}}});let bd=Math.hypot(p.x-boss.x,p.y-boss.y);if(bd<150){boss.hp-=p.atk;if(boss.hp<=0){p.exp+=500;p.level+=2;boss.hp=boss.maxHp;}}if(p.hp<=0){p.hp=p.maxHp;p.x=1200;p.y=650;}emitAll();});
 s.on('skill',t=>{let p=players[s.id];if(!p||Date.now()<p.skillCd)return;p.skillCd=Date.now()+2000;if(t=='fire'){monsters.forEach(m=>{if(Math.hypot(p.x-m.x,p.y-m.y)<280)m.hp-=100;});boss.hp-=200;}if(t=='heal')p.hp=Math.min(p.maxHp,p.hp+300);if(t=='dash')p.x+=250;emitAll();});
 s.on('createSpawn',pos=>{spawns.push({id:Date.now(),x:pos.x,y:pos.y,name:pos.name,owner:players[s.id]?.name});emitAll();});
 s.on('teleport',pos=>{if(players[s.id]){players[s.id].x=pos.x;players[s.id].y=pos.y;emitAll();}});
 s.on('chat',msg=>{chat.push(`[${players[s.id]?.name||'Anon'}] ${msg}`);if(chat.length>20)chat.shift();emitAll();});
 s.on('disconnect',()=>{delete players[s.id];emitAll();});
});
server.listen(process.env.PORT||8080,()=>console.log('jalan'));
