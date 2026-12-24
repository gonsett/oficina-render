// como foto.js, pero avisa si se pierde el contexto gráfico y mide tiempos: node herramientas/foto2.js "17.5,19" pref [expr.js]
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
const raiz=path.resolve(__dirname,'..'),port=9700+Math.floor(Math.random()*200),perfil=fs.mkdtempSync(path.join(os.tmpdir(),'ch'));
const ts=(process.argv[2]||'').split(',').filter(Boolean).map(Number),sal=process.argv[3]||'f';
const ch=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port='+port,'--user-data-dir='+perfil,'--allow-file-access-from-files','--mute-audio','--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let tg;for(let i=0;i<60;i++){await sleep(250);try{tg=(await(await fetch('http://127.0.0.1:'+port+'/json')).json()).find(x=>x.type==='page');if(tg)break}catch(e){}}
 const ws=new WebSocket(tg.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0;const p={};ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&p[d.id]){p[d.id](d);delete p[d.id]}
  else if(d.method==='Runtime.exceptionThrown')console.log('ERR',d.params.exceptionDetails.exception?.description?.slice(0,600));
  else if(d.method==='Runtime.consoleAPICalled')console.log('CON',d.params.args.map(a=>a.value||a.description).join(' ').slice(0,600));
  else if(d.method==='Log.entryAdded'&&d.params.entry.level!=='verbose')console.log('LOG',d.params.entry.text.slice(0,300))};
 const send=(method,params={})=>new Promise(r=>{p[++id]=r;ws.send(JSON.stringify({id,method,params}))});
 const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(!r.result){console.log('CDP',JSON.stringify(r.error));return}if(r.result.exceptionDetails)console.log('EV',JSON.stringify(r.result.exceptionDetails).slice(0,500));return r.result.result.value};
 await send('Runtime.enable');await send('Log.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1080,height:1920,deviceScaleFactor:1,mobile:false});
 const t0=Date.now();
 await send('Page.navigate',{url:'file:///'+path.join(raiz,'index.html').replace(/\\/g,'/')});
 for(let i=0;i<400;i++){await sleep(250);if(await ev('!!(window.__timelines&&window.__timelines.main)&&document.readyState==="complete"'))break}
 await ev('document.fonts.ready.then(()=>1)');await sleep(400);
 console.log('carga',(Date.now()-t0)/1000);
 if(process.argv[4])console.log(await ev(fs.readFileSync(process.argv[4],'utf8')));
 for(const t of ts){const a=Date.now();
  const lost=await ev(`window.__timelines.main.totalTime(${t},false);window.lienzoRender(${t});(()=>{const g=document.getElementById('lienzo').getContext('webgl2');g.finish();return g.isContextLost()})()`);
  const s=await send('Page.captureScreenshot',{format:'png'});if(!s.result){console.log(t,'sin captura',JSON.stringify(s.error));continue}
  fs.writeFileSync(path.join(raiz,'herramientas',sal+'_'+String(t).replace('.','-')+'.png'),Buffer.from(s.result.data,'base64'));
  console.log(t,(Date.now()-a)/1000,lost?'CONTEXTO PERDIDO':'');}
 ws.close();ch.kill();await sleep(400);try{fs.rmSync(perfil,{recursive:true,force:true})}catch(e){}process.exit(0);
})();
