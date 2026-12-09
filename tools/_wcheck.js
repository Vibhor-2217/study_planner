const fs=require('fs');const D=require('../js/diagrams.js');
for(const f of process.argv.slice(2)){const lines=fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n').split('\n');let inF=false,lang='',st=0,buf=[];
lines.forEach((l,i)=>{const m=l.match(/^\s*```\s*([\w-]*)/);if(m){if(!inF){inF=true;lang=m[1];st=i+1;buf=[];}else{if(lang==='diagram'){try{const s=JSON.parse(buf.join('\n'));const h=D.render(s);const w=+(h.match(/viewBox="0 0 (\d+)/)||[0,0])[1];if(w>585)console.log(f.split(/[\\/]/).pop()+':'+st+' width '+w+' '+s.type+' '+(s.title||''));}catch(e){console.log('ERR '+st+' '+e.message)}}inF=false;}return;}if(inF)buf.push(l);});}
if(fs.readFileSync(process.argv[2],'utf8').charCodeAt(0)===0xFEFF)console.log('BOM!');
