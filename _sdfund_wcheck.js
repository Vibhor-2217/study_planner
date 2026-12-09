const fs=require('fs');const D=require('./js/diagrams.js');
const raw=fs.readFileSync('content/sd-fundamentals.md','utf8').replace(/\r\n/g,'\n');
const re=/```diagram\n([\s\S]*?)```/g;let m,n=0;
while((m=re.exec(raw))){n++;const line=raw.slice(0,m.index).split('\n').length;
 try{const s=JSON.parse(m[1]);const h=D.render(s);const w=+(h.match(/viewBox="0 0 (\d+)/)||[0,0])[1];
 if(w>580) console.log('WIDE',line,s.type,w,s.title||'');}catch(e){console.log('ERR',line,e.message)}}
console.log('diagrams',n);
