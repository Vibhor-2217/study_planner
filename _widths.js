const fs=require('fs');const D=require('./js/diagrams.js');
const lines=fs.readFileSync('content/dsa-foundations.md','utf8').replace(/\r\n/g,'\n').split('\n');
let inF=false,buf=[],st=0,lang='';
lines.forEach((l,i)=>{const m=l.match(/^\s*```\s*([\w-]*)/);if(m){if(!inF){inF=true;lang=m[1];buf=[];st=i+1;}else{inF=false;if(lang==='diagram'){try{const s=JSON.parse(buf.join('\n'));const h=D.render(s);const w=(h.match(/width="(\d+)"/)||[])[1];const flag=+w>580?' <-- WIDE':'';console.log(st,s.type,w,(s.steps||[]).length,flag);}catch(e){console.log(st,'ERR',e.message);}}}return;}if(inF)buf.push(l);});
