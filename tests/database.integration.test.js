const {describe,before,after,test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const session=require('express-session');
const mongoose=require('mongoose');
const bcrypt=require('bcryptjs');
const User=require('../models/User');
const Title=require('../models/Title');
const Watchlist=require('../models/Watchlist');
const titleService=require('../services/titleService');
const {validateSeedTarget,courseTitles,titles}=require('../scripts/seed');

const enabled=process.env.SCREEN_SHELF_RUN_DB_TESTS==='1';
const dbTest=(name,fn)=>test(name,{skip:!enabled},fn);
describe('dedicated local replica-set integration checks',()=>{
 let app,server,base,admin,user,title,runId,createdEmails=[],createdSlugs=[];
 const tokenFor=async cookie=>{
  const response=await fetch(`${base}/login`,{headers:cookie?{cookie}:{}});const html=await response.text();
  const match=html.match(/name="csrf-token" content="([a-f0-9]+)"/);assert.ok(match,'login page should expose a CSRF token');
  return {token:match[1],cookie:response.headers.get('set-cookie')?.split(';')[0]||cookie};
 };
 const call=async(method,url,{cookie,token,body,form=false}={})=>fetch(`${base}${url}`,{method,headers:{...(cookie?{cookie}:{}),...(token?{'x-csrf-token':token}:{}),...(body?{'content-type':form?'application/x-www-form-urlencoded':'application/json'}:{})},body:body?(form?new URLSearchParams(body):JSON.stringify(body)):undefined,redirect:'manual'});

 before(async()=>{
  if(!enabled)return;
  const uri=process.env.SCREEN_SHELF_TEST_MONGODB_URI;
  assert.ok(uri,'SCREEN_SHELF_TEST_MONGODB_URI is required');
  assert.ok(!uri.startsWith('mongodb+srv://'),'Integration tests accept local MongoDB only, never Atlas.');
  const parsed=new URL(uri);const dbName=decodeURIComponent(parsed.pathname.slice(1));
  assert.ok(['localhost','127.0.0.1','[::1]'].includes(parsed.hostname),'Integration tests connect only to a loopback MongoDB host.');
  assert.equal(dbName,'screen_shelf_test','Use only the dedicated screen_shelf_test database.');
  assert.equal(process.env.SCREEN_SHELF_TEST_DATABASE,dbName,'Explicit test database name must match the URI.');
  process.env.MONGODB_URI=uri;process.env.SESSION_SECRET='dedicated-local-integration-test-session-secret';process.env.NODE_ENV='test';
  await mongoose.connect(uri,{serverSelectionTimeoutMS:3000});
  await Promise.all([User.init(),Title.init(),Watchlist.init()]);
  runId=crypto.randomBytes(5).toString('hex');
  const password=`Integration${runId}A1!`;
  const email=`milestone-c-${runId}@example.test`;createdEmails.push(email);
  user=await User.create({name:'Integration User',email,passwordHash:await bcrypt.hash(password,4)});
  const adminEmail=`milestone-c-admin-${runId}@example.test`;createdEmails.push(adminEmail);
  admin=await User.create({name:'Integration Admin',email:adminEmail,passwordHash:await bcrypt.hash(password,4),role:'admin'});
  const slug=`milestone-c-${runId}`;createdSlugs.push(slug);
  title=await Title.create({title:`Integration ${runId}`,slug,type:'movie',description:'Integration test catalogue title.',releaseYear:2024,genres:['Action'],durationMinutes:100,posterPath:'/images/damsel.jpg'});
  const {createApp}=require('../app');app=createApp({sessionStore:new session.MemoryStore()});server=app.listen(0);await new Promise(resolve=>server.once('listening',resolve));base=`http://127.0.0.1:${server.address().port}`;
 });
 after(async()=>{
  if(server)await new Promise(resolve=>server.close(resolve));
  if(runId){
   const users=await User.find({email:{$in:createdEmails}}).select('_id');const ids=users.map(item=>item._id);
   const titlesFound=await Title.find({slug:{$in:createdSlugs}}).select('_id');const titleIds=titlesFound.map(item=>item._id);
   await Watchlist.deleteMany({$or:[{user:{$in:ids}},{title:{$in:titleIds}}]});
   await User.deleteMany({email:{$in:createdEmails}});await Title.deleteMany({slug:{$in:createdSlugs}});
  }
  if(mongoose.connection.readyState)await mongoose.disconnect();
 });

 dbTest('registration, duplicate email rejection, and forced user role',async()=>{
  let sessionState=await tokenFor();const payload={name:'New Integration',email:`register-${runId}@example.test`,password:'ValidPassword123',confirmPassword:'ValidPassword123',role:'admin',_csrf:sessionState.token};
  const response=await call('POST','/register',{cookie:sessionState.cookie,token:sessionState.token,body:payload,form:true});assert.equal(response.status,302);
  createdEmails.push(payload.email);const created=await User.findOne({email:payload.email}).select('+passwordHash');assert.equal(created.role,'user');assert.notEqual(created.passwordHash,payload.password);
  sessionState=await tokenFor(sessionState.cookie);const duplicate=await call('POST','/register',{cookie:sessionState.cookie,token:sessionState.token,body:{...payload,_csrf:sessionState.token},form:true});assert.equal(duplicate.status,409);
 });

 dbTest('login regenerates a session, persists it across requests, and logout invalidates it',async()=>{
  let state=await tokenFor();const beforeCookie=state.cookie;
  const login=await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:user.email,password:`Integration${runId}A1!`,_csrf:state.token},form:true});assert.equal(login.status,302);
  state={cookie:login.headers.get('set-cookie')?.split(';')[0]};assert.ok(state.cookie);assert.notEqual(state.cookie,beforeCookie);
  assert.equal((await fetch(`${base}/profile`,{headers:{cookie:state.cookie},redirect:'manual'})).status,200);
  state=await tokenFor(state.cookie);const logout=await call('POST','/logout',{cookie:state.cookie,token:state.token,body:{_csrf:state.token},form:true});assert.equal(logout.status,302);
  assert.equal((await fetch(`${base}/profile`,{headers:{cookie:state.cookie},redirect:'manual'})).status,302);
 });

 dbTest('guest, standard-user, and administrator access checks are enforced',async()=>{
  assert.equal((await fetch(`${base}/profile`,{redirect:'manual'})).status,302);
  for(const account of [user,admin]){
   let state=await tokenFor();const login=await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:account.email,password:`Integration${runId}A1!`},form:true});state={cookie:login.headers.get('set-cookie')?.split(';')[0]};
   const response=await fetch(`${base}/admin`,{headers:{cookie:state.cookie},redirect:'manual'});assert.equal(response.status,account.role==='admin'?200:403);
  }
 });

 dbTest('catalogue create, update, and delete use validated API operations',async()=>{
  let state=await tokenFor();const login=await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:admin.email,password:`Integration${runId}A1!`},form:true});state={cookie:login.headers.get('set-cookie')?.split(';')[0]};state=await tokenFor(state.cookie);
  const data={title:`Created ${runId}`,type:'movie',description:'Created through the administrator API.',releaseYear:2025,genres:['Drama'],durationMinutes:99,posterPath:'/images/damsel.jpg'};
  const created=await call('POST','/api/admin/titles',{...state,body:data});assert.equal(created.status,201);const createdBody=await created.json();const id=createdBody.data._id;createdSlugs.push(createdBody.data.slug);
  state=await tokenFor(state.cookie);const updated=await call('PUT',`/api/admin/titles/${id}`,{...state,body:{...data,title:`Updated ${runId}`}});assert.equal(updated.status,200);
  state=await tokenFor(state.cookie);assert.equal((await call('DELETE',`/api/admin/titles/${id}`,state)).status,200);
 });

 dbTest('invalid API title payload returns JSON and malformed IDs are rejected',async()=>{
  let state=await tokenFor();const login=await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:admin.email,password:`Integration${runId}A1!`},form:true});state={cookie:login.headers.get('set-cookie')?.split(';')[0]};state=await tokenFor(state.cookie);
  const invalid=await call('POST','/api/admin/titles',{...state,body:{title:'bad'}});assert.equal(invalid.status,400);assert.match(invalid.headers.get('content-type'),/application\/json/);
  assert.equal((await fetch(`${base}/api/titles/not-an-id`)).status,400);
 });

 dbTest('watchlist insert, idempotent repeat, removal, and user ownership work',async()=>{
  const first=await titleService.addTitleToWatchlist(user._id,title._id);assert.equal(first.created,true);
  const repeat=await titleService.addTitleToWatchlist(user._id,title._id);assert.equal(repeat.created,false);
  assert.equal(await Watchlist.countDocuments({user:user._id,title:title._id}),1);
  await Watchlist.create({user:admin._id,title:title._id});
  let state=await tokenFor();const login=await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:user.email,password:`Integration${runId}A1!`},form:true});
  state={cookie:login.headers.get('set-cookie')?.split(';')[0]};state=await tokenFor(state.cookie);
  const removed=await call('DELETE',`/api/watchlist/${title._id}`,state);assert.equal(removed.status,200);
  assert.equal(await Watchlist.exists({user:admin._id,title:title._id}),true);
  state=await tokenFor(state.cookie);assert.equal((await call('DELETE',`/api/watchlist/${title._id}`,state)).status,200);
 });

 dbTest('parallel duplicate saves produce one compound-indexed link',async()=>{
  await Watchlist.deleteMany({user:user._id,title:title._id});
  const results=await Promise.all([titleService.addTitleToWatchlist(user._id,title._id),titleService.addTitleToWatchlist(user._id,title._id)]);
  assert.equal(results.filter(item=>item.created).length,1);assert.equal(await Watchlist.countDocuments({user:user._id,title:title._id}),1);
 });

 dbTest('title deletion and watchlist cleanup commit atomically',async()=>{
  await Watchlist.create({user:user._id,title:title._id});assert.equal(await titleService.deleteTitleAndWatchlistEntries(title._id),true);
  assert.equal(await Title.exists({_id:title._id}),null);assert.equal(await Watchlist.countDocuments({title:title._id}),0);
 });

 dbTest('a failed cleanup rolls back title deletion',async()=>{
  const rollbackTitle=await Title.create({title:`Rollback ${runId}`,slug:`rollback-${runId}`,type:'movie',description:'A title used to verify transaction rollback.',releaseYear:2024,genres:['Drama'],durationMinutes:91,posterPath:'/images/damsel.jpg'});createdSlugs.push(rollbackTitle.slug);
  await Watchlist.create({user:user._id,title:rollbackTitle._id});const original=Watchlist.deleteMany;
  Watchlist.deleteMany=async()=>{throw new Error('forced rollback test failure');};
  try{await assert.rejects(titleService.deleteTitleAndWatchlistEntries(rollbackTitle._id));}finally{Watchlist.deleteMany=original;}
  assert.ok(await Title.exists({_id:rollbackTitle._id}));assert.equal(await Watchlist.countDocuments({title:rollbackTitle._id}),1);
 });

 dbTest('a save racing deletion leaves no orphaned watchlist entry',async()=>{
  const racing=await Title.create({title:`Race ${runId}`,slug:`race-${runId}`,type:'movie',description:'A title used for a concurrent save-delete check.',releaseYear:2024,genres:['Action'],durationMinutes:90,posterPath:'/images/damsel.jpg'});createdSlugs.push(racing.slug);
  const results=await Promise.allSettled([titleService.addTitleToWatchlist(user._id,racing._id),titleService.deleteTitleAndWatchlistEntries(racing._id)]);
  assert.ok(results.some(result=>result.status==='fulfilled'));
  assert.equal(await Title.exists({_id:racing._id}),null);assert.equal(await Watchlist.countDocuments({title:racing._id}),0);
 });

 dbTest('course seed selection remains additive and exactly ten balanced titles',()=>{
  assert.equal(courseTitles.length,10);assert.equal(courseTitles.filter(item=>item.type==='movie').length,5);assert.equal(courseTitles.filter(item=>item.type==='tv').length,5);assert.equal(titles.length,17);
  assert.throws(()=>validateSeedTarget({NODE_ENV:'production'}));
 });
});
