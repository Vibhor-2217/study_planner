const fs=require('fs');const D=require('./js/diagrams.js');
const raw=fs.readFileSync('content/'+(process.argv[3]||'networks.md')+'','utf8').replace(/\r\n/g,'\n');
const re=/```diagram\n([\s\S]*?)```/g;let m;
while((m=re.exec(raw))){const line=raw.slice(0,m.index).split('\n').length;let s;try{s=JSON.parse(m[1]);}catch(e){console.log(line,'BADJSON');continue;}
 try{const h=D.render(s);const w=(h.match(/width="([\d.]+)"/)||[])[1];if(+w>560||process.argv[2])console.log(line,s.type,'w='+w,s.title||'');}catch(e){console.log(line,'ERR',e.message);}}
