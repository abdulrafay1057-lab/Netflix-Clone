const test=require('node:test');
const assert=require('node:assert/strict');
const session=require('express-session');
const Title=require('../models/Title');
const {createApp}=require('../app');

process.env.SESSION_SECRET='test-only-secret-that-is-long-enough-for-automated-tests';
process.env.MONGODB_URI='mongodb://127.0.0.1:27017/screen-shelf-test';
process.env.NODE_ENV='test';

const queryFor=data=>({sort(){return this;},limit(){return this;},select(){return this;},then(resolve,reject){return Promise.resolve(data).then(resolve,reject);}});

test('Express renders pages, validates title IDs, and returns 404 for unknown routes',async t=>{
  const originals={find:Title.find,findOne:Title.findOne,distinct:Title.distinct};
  Title.find=()=>queryFor([]);
  Title.findOne=()=>Promise.resolve(null);
  Title.distinct=()=>Promise.resolve(['Drama']);
  const app=createApp({sessionStore:new session.MemoryStore()});
  const server=app.listen(0);
  t.after(()=>{server.close();Title.find=originals.find;Title.findOne=originals.findOne;Title.distinct=originals.distinct;});
  const base=`http://127.0.0.1:${server.address().port}`;
  const home=await fetch(base+'/');
  const html=await home.text();
  assert.equal(home.status,200);
  assert.match(html,/NETFLIX <span class="text-white">CLONE<\/span>/);
  assert.match(html,/catalogue is empty/i);
  const movies=await fetch(base+'/movies');
  assert.equal(movies.status,200);
  const movieHtml=await movies.text();
  assert.match(movieHtml,/>Movies</);assert.match(movieHtml,/No titles have been added yet/);assert.match(movieHtml,/No titles match the current search or filters/);
  const shows=await fetch(base+'/tv-shows');assert.equal(shows.status,200);assert.match(await shows.text(),/No titles have been added yet/);
  assert.equal((await fetch(base+'/titles/not-an-object-id')).status,400);
  assert.equal((await fetch(base+'/missing-page')).status,404);
});

test('CSRF, authentication, and admin middleware reject untrusted requests',async t=>{
  const app=createApp({sessionStore:new session.MemoryStore()});
  const server=app.listen(0);
  t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.address().port}`;
  const login=await fetch(base+'/login');
  const loginHtml=await login.text();
  const cookie=login.headers.get('set-cookie').split(';')[0];
  const csrf=loginHtml.match(/name="csrf-token" content="([a-f0-9]+)"/)[1];
  const missingCsrf=await fetch(base+'/api/watchlist',{method:'POST',headers:{cookie,'content-type':'application/json'},body:'{}'});
  assert.equal(missingCsrf.status,403);
  const guestWatchlist=await fetch(base+'/api/watchlist',{method:'POST',headers:{cookie,'content-type':'application/json','x-csrf-token':csrf},body:'{}'});
  assert.equal(guestWatchlist.status,401);
  const guestAdmin=await fetch(base+'/api/admin/titles',{method:'POST',headers:{cookie,'content-type':'application/json','x-csrf-token':csrf},body:'{}'});
  assert.equal(guestAdmin.status,401);
});

test('browser search code uses safe text nodes instead of innerHTML',()=>{
  const fs=require('node:fs');
  const source=fs.readFileSync(require.resolve('../public/js/site.js'),'utf8');
  assert.match(source,/textContent/);
  assert.doesNotMatch(source,/\.innerHTML\s*=/);
  assert.match(source,/AbortController/);
});
