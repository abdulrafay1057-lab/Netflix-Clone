const test=require('node:test');
const assert=require('node:assert/strict');
const {setupTrailerModal,errorMessages}=require('../public/js/trailerPlayer');
const expressSession=require('express-session');

class Element {
 constructor(dataset={}){this.dataset=dataset;this.hidden=false;this.inert=false;this.textContent='';this.children=[];this.listeners={};this.isConnected=true;this.attributes={};}
 addEventListener(name,fn){(this.listeners[name] ||= []).push(fn);}
 fire(name,event={}){for(const fn of this.listeners[name]||[])fn({target:this,preventDefault(){},...event});}
 appendChild(child){this.children.push(child);return child;}
 replaceChildren(...children){this.children=children;}
 setAttribute(name,value){this.attributes[name]=value;}
 focus(){this.ownerDocument.activeElement=this;}
}

function harness(timeoutOverrides={}){
 const opener=new Element({videoId:'abcdefghijk',titleLabel:'Sample title'}),close=new Element(),fallback=new Element(),title=new Element(),host=new Element(),status=new Element();
 const modal=new Element();modal.hidden=true;modal.querySelector=selector=>({'[data-trailer-player]':host,'[data-trailer-status]':status,'[data-trailer-close]':close,'[data-trailer-fallback]':fallback,'[data-trailer-title]':title})[selector];
 modal.querySelectorAll=()=>[close,fallback,...host.children];
 const main=new Element();
 const doc={body:{children:[main,modal]},head:new Element(),activeElement:null,querySelector:()=>modal,querySelectorAll:()=>[opener],createElement:tag=>{const el=new Element();el.tagName=tag;return el;},addEventListener(name,fn){this.listeners ||= {};this.listeners[name]=fn;}};
 host.ownerDocument=doc;close.ownerDocument=doc;fallback.ownerDocument=doc;opener.ownerDocument=doc;
 const win={location:{origin:'http://localhost:3000'},setTimeout,clearTimeout};
 const controller=setupTrailerModal(doc,win,{api:30,ready:30,start:30,buffering:30,progress:10,...timeoutOverrides});
 async function installApi(playerBehaviors={}){
  const players=[];
  win.YT={PlayerState:{PLAYING:1,PAUSED:2,BUFFERING:3,ENDED:0,CUED:5},Player:function(frame,options){const p={frame,options,time:0,stopped:false,destroyed:false,playCalls:0,stopVideo(){this.stopped=true;},destroy(){this.destroyed=true;},playVideo(){this.playCalls++;},getCurrentTime(){return this.time;}};players.push(p);playerBehaviors.onCreate?.(p);return p;}};
  win.onYouTubeIframeAPIReady();
  await Promise.resolve();
  return players;
 }
 return {doc,win,opener,close,fallback,title,host,status,modal,controller,installApi};
}

test('trailer API configures a privacy-enhanced player and reports simulated advancing playback',async()=>{
 const h=harness();h.opener.fire('click');
 assert.match(h.status.textContent,/Loading/);
 assert.equal(h.doc.head.children[0].src,'https://www.youtube.com/iframe_api');
 const frame=h.host.children[0],url=new URL(frame.src);
 assert.equal(url.hostname,'www.youtube-nocookie.com');assert.equal(url.searchParams.get('enablejsapi'),'1');assert.equal(url.searchParams.get('origin'),'http://localhost:3000');
 assert.equal(frame.referrerPolicy,'strict-origin-when-cross-origin');assert.equal(h.fallback.href,'https://www.youtube.com/watch?v=abcdefghijk');
 const [player]=await h.installApi();player.options.events.onReady({target:player});
 assert.equal(player.playCalls,1);player.options.events.onStateChange({target:player,data:1});player.time=1;
 await new Promise(resolve=>setTimeout(resolve,15));assert.equal(h.status.dataset.state,'playing');assert.match(h.status.textContent,/Trailer is playing/);
 h.close.fire('click');assert.equal(player.stopped,true);assert.equal(player.destroyed,true);assert.equal(h.host.children.length,0);assert.equal(h.modal.hidden,true);assert.equal(h.doc.activeElement,h.opener);
});

test('trailer API timeout exits loading and exposes a useful fallback status',async()=>{
 const h=harness({api:8});h.opener.fire('click');
 await new Promise(resolve=>setTimeout(resolve,18));
 assert.equal(h.status.dataset.state,'error');assert.match(h.status.textContent,/timed out/);assert.ok(h.fallback.href.includes('youtube.com/watch'));
});

test('player readiness and buffering timeouts stop indefinite loading',async()=>{
 const h=harness({ready:12,buffering:12});h.opener.fire('click');const [player]=await h.installApi();
 await new Promise(resolve=>setTimeout(resolve,16));assert.equal(h.status.dataset.state,'unavailable');assert.match(h.status.textContent,/did not become ready/);
 player.options.events.onReady({target:player});player.options.events.onStateChange({target:player,data:3});
 await new Promise(resolve=>setTimeout(resolve,16));assert.equal(h.status.dataset.state,'unavailable');assert.match(h.status.textContent,/too long to buffer/);
});

test('error 153 is surfaced as an identification problem with the official fallback',async()=>{
 const h=harness();h.opener.fire('click');const [player]=await h.installApi();player.options.events.onError({target:player,data:153});
 assert.equal(h.status.dataset.state,'error');assert.match(h.status.textContent,/error 153/);assert.match(h.status.textContent,/identify this page/);assert.ok(h.fallback.href.endsWith('abcdefghijk'));
});

test('known YouTube errors explain the restriction and preserve the official link',()=>{
 for(const code of [5,100,101,150,153])assert.match(errorMessages[code],new RegExp(`error ${code}`));
 assert.match(errorMessages[101],/does not allow/i);assert.match(errorMessages[153],/identify this page/i);
});

test('app security headers allow only the required YouTube player API and identify the page by origin',async t=>{
 const oldSecret=process.env.SESSION_SECRET,oldUri=process.env.MONGODB_URI,oldNodeEnv=process.env.NODE_ENV;
 process.env.SESSION_SECRET='test-only-session-secret-long-enough-for-trailer-test';process.env.MONGODB_URI='mongodb://127.0.0.1:27017/screen_shelf_test';delete process.env.NODE_ENV;
 t.after(()=>{for(const [key,value] of Object.entries({SESSION_SECRET:oldSecret,MONGODB_URI:oldUri,NODE_ENV:oldNodeEnv})){if(value===undefined)delete process.env[key];else process.env[key]=value;}});
 const {createApp}=require('../app');const app=createApp({sessionStore:new expressSession.MemoryStore()});const server=app.listen(0);t.after(()=>server.close());
 const response=await fetch(`http://127.0.0.1:${server.address().port}/js/trailerPlayer.js`);
 assert.equal(response.status,200);assert.equal(response.headers.get('referrer-policy'),'strict-origin-when-cross-origin');
 const csp=response.headers.get('content-security-policy');assert.match(csp,/script-src[^;]*https:\/\/www\.youtube\.com/);assert.match(csp,/frame-src[^;]*https:\/\/www\.youtube-nocookie\.com/);assert.doesNotMatch(csp,/script-src[^;]*unsafe-inline/);
});

test('stale callbacks from a replaced trailer cannot replace the active player status',async()=>{
 const h=harness();h.opener.fire('click');const [oldPlayer]=await h.installApi();oldPlayer.options.events.onReady({target:oldPlayer});
 const second=new Element({videoId:'lmnopqrstuv',titleLabel:'Second title'});second.ownerDocument=h.doc;h.doc.querySelectorAll=()=>[second];
 // A second opener uses the same delegated handler installed at initialization.
 h.modal.hidden=false;h.controller.open(second);const currentStatus=h.status.textContent;
 oldPlayer.options.events.onError({target:oldPlayer,data:153});assert.equal(h.status.textContent,currentStatus);assert.equal(oldPlayer.destroyed,true);
 h.controller.close();
});
