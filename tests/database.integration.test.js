const {describe,before,after,test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const MongoStore=require('connect-mongo');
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
 let app,server,base,admin,user,title,runId,sessionStore,sessionCollection,createdEmails=[],createdSlugs=[];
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
  const email=`milestone-e-${runId}@example.test`;createdEmails.push(email);
  user=await User.create({name:'Integration User',email,passwordHash:await bcrypt.hash(password,4)});
  const adminEmail=`milestone-e-admin-${runId}@example.test`;createdEmails.push(adminEmail);
  admin=await User.create({name:'Integration Admin',email:adminEmail,passwordHash:await bcrypt.hash(password,4),role:'admin'});
  const slug=`milestone-e-${runId}`;createdSlugs.push(slug);
  title=await Title.create({title:`Integration ${runId}`,slug,type:'movie',description:'Integration test catalogue title.',releaseYear:2024,genres:['Action'],durationMinutes:100,posterPath:'/images/damsel.jpg'});
  sessionCollection=`sessions_integration_${runId}`;sessionStore=MongoStore.create({mongoUrl:uri,collectionName:sessionCollection,ttl:3600,autoRemove:'native'});
  const {createApp}=require('../app');app=createApp({sessionStore});server=app.listen(0);await new Promise(resolve=>server.once('listening',resolve));base=`http://127.0.0.1:${server.address().port}`;
 });
 after(async()=>{
  if(server)await new Promise(resolve=>server.close(resolve));
  if(runId){
   const users=await User.find({email:{$in:createdEmails}}).select('_id');const ids=users.map(item=>item._id);
   const titlesFound=await Title.find({slug:{$in:createdSlugs}}).select('_id');const titleIds=titlesFound.map(item=>item._id);
   await Watchlist.deleteMany({$or:[{user:{$in:ids}},{title:{$in:titleIds}}]});
   await User.deleteMany({email:{$in:createdEmails}});await Title.deleteMany({slug:{$in:createdSlugs}});
  }
  if(sessionCollection&&mongoose.connection.readyState)await mongoose.connection.db.collection(sessionCollection).deleteMany({});
  if(sessionStore)await sessionStore.close();
  if(mongoose.connection.readyState)await mongoose.disconnect();
 });

 dbTest('registration, duplicate email rejection, and forced user role',async()=>{
  let sessionState=await tokenFor();const payload={name:'New Integration',email:`Register-${runId}@Example.Test`,password:'ValidPassword123',confirmPassword:'ValidPassword123',role:'admin',_csrf:sessionState.token};
  const response=await call('POST','/register',{cookie:sessionState.cookie,token:sessionState.token,body:payload,form:true});assert.equal(response.status,302);
  const normalizedEmail=payload.email.toLowerCase();createdEmails.push(normalizedEmail);const created=await User.findOne({email:normalizedEmail}).select('+passwordHash');assert.ok(created);assert.equal(created.role,'user');assert.notEqual(created.passwordHash,payload.password);assert.match(created.passwordHash,/^\$2[aby]\$/);
  sessionState=await tokenFor(sessionState.cookie);const duplicate=await call('POST','/register',{cookie:sessionState.cookie,token:sessionState.token,body:{...payload,_csrf:sessionState.token},form:true});assert.equal(duplicate.status,409);
 });

 dbTest('login regenerates a session, persists it across requests, and logout invalidates it',async()=>{
  let state=await tokenFor();const beforeCookie=state.cookie;
  assert.equal((await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:user.email,password:'wrong-password',_csrf:state.token},form:true})).status,401);
  const login=await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:user.email,password:`Integration${runId}A1!`,_csrf:state.token},form:true});assert.equal(login.status,302);
  state={cookie:login.headers.get('set-cookie')?.split(';')[0]};assert.ok(state.cookie);assert.notEqual(state.cookie,beforeCookie);
  assert.equal((await fetch(`${base}/profile`,{headers:{cookie:state.cookie},redirect:'manual'})).status,200);
  const sessions=mongoose.connection.db.collection(sessionCollection);const sessionDocs=await sessions.find({}).toArray();const authenticated=sessionDocs.filter(record=>JSON.parse(record.session).userId===String(user._id));assert.equal(authenticated.length,1);
  const profile=await (await fetch(`${base}/profile`,{headers:{cookie:state.cookie}})).text();assert.equal(profile.includes('passwordHash'),false);
  state=await tokenFor(state.cookie);const logout=await call('POST','/logout',{cookie:state.cookie,token:state.token,body:{_csrf:state.token},form:true});assert.equal(logout.status,302);const remaining=await sessions.find({}).toArray();assert.equal(remaining.filter(record=>JSON.parse(record.session).userId===String(user._id)).length,0);
  assert.equal((await fetch(`${base}/profile`,{headers:{cookie:state.cookie},redirect:'manual'})).status,302);
 });

 dbTest('guest, standard-user, and administrator access checks are enforced',async()=>{
  assert.equal((await fetch(`${base}/profile`,{redirect:'manual'})).status,302);
  const guest=await tokenFor();assert.equal((await call('POST','/api/admin/titles',{...guest,body:{title:'Guest attempt'}})).status,401);
  assert.equal((await call('POST','/api/watchlist',{cookie:guest.cookie,token:guest.token,body:{titleId:String(title._id)}})).status,401);
  for(const account of [user,admin]){
   let state=await tokenFor();const login=await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:account.email,password:`Integration${runId}A1!`},form:true});state={cookie:login.headers.get('set-cookie')?.split(';')[0]};
   const response=await fetch(`${base}/admin`,{headers:{cookie:state.cookie},redirect:'manual'});assert.equal(response.status,account.role==='admin'?200:403);
   if(account===user){state=await tokenFor(state.cookie);assert.equal((await call('PUT',`/api/admin/titles/${title._id}`,{...state,body:{title:'User update'}})).status,403);assert.equal((await call('DELETE',`/api/admin/titles/${title._id}`,state)).status,403);assert.equal((await call('POST','/api/admin/titles',{...state,body:{title:'User create'}})).status,403);assert.equal((await call('POST','/api/watchlist',{...state,body:{titleId:String(title._id)}})).status,201);}
  }
  const guestAgain=await tokenFor();assert.equal((await call('POST','/api/admin/titles',{cookie:guestAgain.cookie,token:'f'.repeat(64),body:{title:'Bad CSRF'}})).status,403);
 });

 dbTest('catalogue create, update, and delete use validated API operations',async()=>{
  let state=await tokenFor();const login=await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:admin.email,password:`Integration${runId}A1!`},form:true});state={cookie:login.headers.get('set-cookie')?.split(';')[0]};state=await tokenFor(state.cookie);
  const data={title:`Created ${runId}`,type:'movie',description:'Created through the administrator API.',releaseYear:2025,genres:['Drama'],durationMinutes:99,posterPath:'/images/damsel.jpg'};
  const created=await call('POST','/api/admin/titles',{...state,body:data});assert.equal(created.status,201);const createdBody=await created.json();const id=createdBody.data._id;createdSlugs.push(createdBody.data.slug);
  assert.equal(createdBody.success,true);assert.ok(await Title.findById(id));assert.equal((await (await fetch(`${base}/api/titles/${id}`)).json()).data.title,data.title);
  state=await tokenFor(state.cookie);const updated=await call('PUT',`/api/admin/titles/${id}`,{...state,body:{...data,title:`Updated ${runId}`,type:'tv',durationMinutes:undefined,seasons:2}});assert.equal(updated.status,200);assert.ok(await Title.findOne({_id:id,type:'tv',seasons:2,durationMinutes:{$exists:false}}));
  const tvData={title:`TV ${runId}`,type:'tv',description:'A television record created through the administrator API.',releaseYear:2025,genres:['Drama'],seasons:3,posterPath:'/images/damsel.jpg'};
  state=await tokenFor(state.cookie);const tv=await call('POST','/api/admin/titles',{...state,body:tvData});assert.equal(tv.status,201);const tvBody=await tv.json();createdSlugs.push(tvBody.data.slug);assert.ok(await Title.findById(tvBody.data._id));
  state=await tokenFor(state.cookie);assert.equal((await call('POST','/api/admin/titles',{...state,body:{...data,title:`Bad poster ${runId}`,posterPath:'/images/../../secret.jpg'}})).status,400);
  state=await tokenFor(state.cookie);assert.equal((await call('POST','/api/admin/titles',{...state,body:{...data,title:`Bad trailer ${runId}`,trailerVideoId:'bad'}})).status,400);
  state=await tokenFor(state.cookie);assert.equal((await call('GET','/api/titles/000000000000000000000000')).status,404);
  state=await tokenFor(state.cookie);assert.equal((await call('DELETE','/api/admin/titles/not-an-id',state)).status,400);
  state=await tokenFor(state.cookie);assert.equal((await call('DELETE',`/api/admin/titles/${id}`,state)).status,200);assert.equal(await Title.exists({_id:id}),null);
  state=await tokenFor(state.cookie);assert.equal((await call('DELETE',`/api/admin/titles/${tvBody.data._id}`,state)).status,200);
  const indexes=await Promise.all(['users','titles','watchlists'].map(name=>mongoose.connection.db.collection(name).indexes()));
  assert.ok(indexes[0].some(i=>i.key.email===1&&i.unique));assert.ok(indexes[1].some(i=>i.key.slug===1&&i.unique));assert.ok(indexes[2].some(i=>i.key.user===1&&i.key.title===1&&i.unique));
  const duplicateSlug=`duplicate-${runId}`;createdSlugs.push(duplicateSlug);const duplicateData={type:'movie',description:'A sufficiently long test description.',releaseYear:2024,genres:['Drama'],durationMinutes:90,posterPath:'/images/damsel.jpg'};
  await Title.create({...duplicateData,title:'Duplicate One',slug:duplicateSlug});await assert.rejects(Title.create({...duplicateData,title:'Duplicate Two',slug:duplicateSlug}),error=>error.code===11000);
  const combined=await (await fetch(`${base}/api/titles/search?q=integration&type=movie&genre=Action`)).json();assert.ok(combined.data.some(record=>String(record._id)===String(title._id)));
  const caseInsensitive=await (await fetch(`${base}/api/titles/search?q=INTEGRATION`)).json();assert.ok(caseInsensitive.data.some(record=>String(record._id)===String(title._id)));
  const sorted=await (await fetch(`${base}/api/titles?sort=title&type=tv`)).json();assert.deepEqual(sorted.data.map(record=>record.title),[...sorted.data.map(record=>record.title)].sort((a,b)=>a.localeCompare(b)));
  await Title.insertMany(Array.from({length:35},(_,index)=>({title:`SearchCap ${runId} ${index}`,slug:`searchcap-${runId}-${index}`,...duplicateData})));createdSlugs.push(...Array.from({length:35},(_,index)=>`searchcap-${runId}-${index}`));
  const limited=await (await fetch(`${base}/api/titles/search?q=SearchCap%20${runId}`)).json();assert.equal(limited.data.length,30);
  const invalidTypes=await fetch(`${base}/api/titles/search?q%5B%5D=one&q%5B%5D=two&type%5B%5D=movie`);assert.equal(invalidTypes.status,200);
  for(const q of ['','%20%20','.*','['])assert.equal((await fetch(`${base}/api/titles/search?q=${encodeURIComponent(q)}`)).status,200);
  const byGenre=await (await fetch(`${base}/api/titles/search?genre=Action&type=movie`)).json();assert.ok(byGenre.data.every(item=>item.type==='movie'&&item.genres.includes('Action')));
  const filter=require('../utils/titleSearch').buildTitleSearchFilter({q:'a'.repeat(200),type:['movie'],genre:{bad:true}});assert.equal(filter.$or[0].title.$regex.length,80);assert.equal(filter.type,undefined);
 });

 dbTest('invalid API title payload returns JSON and malformed IDs are rejected',async()=>{
  let state=await tokenFor();const login=await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:admin.email,password:`Integration${runId}A1!`},form:true});state={cookie:login.headers.get('set-cookie')?.split(';')[0]};state=await tokenFor(state.cookie);
  const invalid=await call('POST','/api/admin/titles',{...state,body:{title:'bad'}});assert.equal(invalid.status,400);assert.match(invalid.headers.get('content-type'),/application\/json/);
  assert.equal((await call('POST','/api/admin/titles',{...state,body:{title:'Movie without runtime',type:'movie',description:'A valid length description.',releaseYear:2024,genres:['Drama'],posterPath:'/images/damsel.jpg'}})).status,400);
  assert.equal((await call('POST','/api/admin/titles',{...state,body:{title:'TV with runtime',type:'tv',description:'A valid length description.',releaseYear:2024,genres:['Drama'],durationMinutes:90,posterPath:'/images/damsel.jpg'}})).status,400);
  assert.equal((await fetch(`${base}/api/titles/not-an-id`)).status,400);
  assert.equal((await call('PUT','/api/admin/titles/000000000000000000000000',{...state,body:{title:'Missing valid title',type:'movie',description:'A valid length description.',releaseYear:2024,genres:['Drama'],durationMinutes:90,posterPath:'/images/damsel.jpg'}})).status,404);
 });

 dbTest('watchlist insert, idempotent repeat, removal, and user ownership work',async()=>{
  await Watchlist.deleteMany({title:title._id});
  let state=await tokenFor();const login=await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:user.email,password:`Integration${runId}A1!`},form:true});state={cookie:login.headers.get('set-cookie')?.split(';')[0]};state=await tokenFor(state.cookie);
  assert.equal((await call('POST','/api/watchlist',{...state,body:{titleId:String(title._id)}})).status,201);
  state=await tokenFor(state.cookie);assert.equal((await call('POST','/api/watchlist',{...state,body:{titleId:String(title._id)}})).status,200);
  assert.equal(await Watchlist.countDocuments({user:user._id,title:title._id}),1);
  await Watchlist.create({user:admin._id,title:title._id});
  const removed=await call('DELETE',`/api/watchlist/${title._id}`,state);assert.equal(removed.status,200);
  assert.ok(await Watchlist.exists({user:admin._id,title:title._id}));
  state=await tokenFor(state.cookie);assert.equal((await call('DELETE',`/api/watchlist/${title._id}`,state)).status,200);
 });

 dbTest('parallel duplicate saves produce one compound-indexed link',async()=>{
  await Watchlist.deleteMany({user:user._id,title:title._id});
  for(let round=0;round<10;round++){
   await Watchlist.deleteMany({user:user._id,title:title._id});
   const results=await Promise.all(Array.from({length:12},()=>titleService.addTitleToWatchlist(user._id,title._id)));
   assert.equal(results.filter(item=>item.created).length,1);assert.equal(await Watchlist.countDocuments({user:user._id,title:title._id}),1);
  }
 });

 dbTest('title deletion and watchlist cleanup commit atomically',async()=>{
  await Watchlist.deleteMany({title:title._id});await Watchlist.create([{user:user._id,title:title._id},{user:admin._id,title:title._id}]);
  let state=await tokenFor();const login=await call('POST','/login',{cookie:state.cookie,token:state.token,body:{email:admin.email,password:`Integration${runId}A1!`},form:true});state={cookie:login.headers.get('set-cookie')?.split(';')[0]};state=await tokenFor(state.cookie);
  const response=await call('DELETE',`/api/admin/titles/${title._id}`,state);assert.equal(response.status,200);assert.equal(await Title.exists({_id:title._id}),null);
  assert.equal(await Watchlist.countDocuments({title:title._id}),0);
 });

 dbTest('a failed cleanup rolls back title deletion',async()=>{
  const rollbackTitle=await Title.create({title:`Rollback ${runId}`,slug:`rollback-${runId}`,type:'movie',description:'A title used to verify transaction rollback.',releaseYear:2024,genres:['Drama'],durationMinutes:91,posterPath:'/images/damsel.jpg'});createdSlugs.push(rollbackTitle.slug);
  await Watchlist.create({user:user._id,title:rollbackTitle._id});const original=Watchlist.deleteMany;
  Watchlist.deleteMany=async function(...args){await original.apply(this,args);throw new Error('forced rollback test failure after cleanup write');};
  try{await assert.rejects(titleService.deleteTitleAndWatchlistEntries(rollbackTitle._id));}finally{Watchlist.deleteMany=original;}
  assert.ok(await Title.exists({_id:rollbackTitle._id}));assert.equal(await Watchlist.countDocuments({title:rollbackTitle._id}),1);
 });

 dbTest('a save racing deletion leaves no orphaned watchlist entry',async()=>{
  for(let round=0;round<10;round++){
   const racing=await Title.create({title:`Race ${runId} ${round}`,slug:`race-${runId}-${round}`,type:'movie',description:'A title used for a concurrent save-delete check.',releaseYear:2024,genres:['Action'],durationMinutes:90,posterPath:'/images/damsel.jpg'});createdSlugs.push(racing.slug);
   const save=()=>titleService.addTitleToWatchlist(user._id,racing._id),remove=()=>titleService.deleteTitleAndWatchlistEntries(racing._id);
   await Promise.allSettled(round%2?[remove(),save()]:[save(),remove()]);
   assert.equal(await Title.exists({_id:racing._id}),null);assert.equal(await Watchlist.countDocuments({title:racing._id}),0);
  }
 });

 dbTest('course seed selection remains additive and exactly ten balanced titles',()=>{
  assert.equal(courseTitles.length,10);assert.equal(courseTitles.filter(item=>item.type==='movie').length,5);assert.equal(courseTitles.filter(item=>item.type==='tv').length,5);assert.equal(titles.length,17);
  assert.throws(()=>validateSeedTarget({NODE_ENV:'production'}));
 });
});
