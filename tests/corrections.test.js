const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const session=require('express-session');
const path=require('node:path');
const {safeTitleInput}=require('../middleware/securityMiddleware');
const {errorHandler}=require('../middleware/errorMiddleware');
const {buildTitleSearchFilter}=require('../utils/titleSearch');
const {validateSeedTarget,courseTitles,titles}=require('../scripts/seed');
const {connectDatabase,validateDatabaseTarget}=require('../config/db');
const {createAdmin}=require('../scripts/createAdmin');

test('title search safely combines text, genre, and allowlisted type filters',()=>{
 const filter=buildTitleSearchFilter({q:'  sci.*  ',genre:'Science Fiction',type:'movie'});
 assert.equal(filter.type,'movie');
 assert.equal(filter.genres,'Science Fiction');
 assert.equal(filter.$or.length,2);
 assert.equal(filter.$or[0].title.$regex,'sci\\.\\*');
 assert.equal(buildTitleSearchFilter({q:'x'.repeat(100)}).$or[0].title.$regex.length,80);
 const action=buildTitleSearchFilter({q:'Action'});
 const matches=record=>action.$or.some(clause=>Object.entries(clause).some(([field,pattern])=>new RegExp(pattern.$regex,pattern.$options).test(Array.isArray(record[field])?record[field].join(' '):record[field]||'')));
 assert.equal(matches({title:'Venom',genres:['Action','Science Fiction']}),true);
 assert.equal(matches({title:'Some comedy',genres:['Comedy']}),false);
 assert.deepEqual(buildTitleSearchFilter({q:'   '}),{});
});

test('development seed requires an explicit development database confirmation',()=>{
 const base={NODE_ENV:'development',MONGODB_URI:'mongodb://localhost:27017/screen_shelf_dev',SEED_DATABASE_NAME:'screen_shelf_dev'};
 assert.equal(validateSeedTarget({...base,CONFIRM_DEVELOPMENT_SEED:'I_AM_SEEDING_screen_shelf_dev'}),'screen_shelf_dev');
 for(const env of [{...base,CONFIRM_DEVELOPMENT_SEED:'wrong'},{...base,MONGODB_URI:'mongodb://localhost:27017/prod'},{...base,NODE_ENV:'production',CONFIRM_DEVELOPMENT_SEED:'I_AM_SEEDING_screen_shelf_dev'}])assert.throws(()=>validateSeedTarget(env));
 assert.throws(()=>validateSeedTarget({...base,MONGODB_URI:'mongodb+srv://user:pass@other.mongodb.net/screen_shelf_dev?retryWrites=true&w=majority',CONFIRM_DEVELOPMENT_SEED:'I_AM_SEEDING_screen_shelf_dev'}),/local-only/);
 assert.equal(titles.length,17);
 assert.equal(courseTitles.length,10);
 assert.equal(courseTitles.filter(title=>title.type==='movie').length,5);
 assert.equal(courseTitles.filter(title=>title.type==='tv').length,5);
 assert.deepEqual(courseTitles.map(title=>title.title),['Extraction 2','Damsel','Atlas','Venom','Jumanji: Welcome to the Jungle','Stranger Things','Wednesday','Squid Game','Peaky Blinders','The Witcher']);
 for(const title of titles){assert.equal(title.trailerVerified,true);assert.match(title.trailerVideoId,/^[A-Za-z0-9_-]{11}$/);assert.equal(title.officialTrailerUrl,`https://www.youtube.com/watch?v=${title.trailerVideoId}`);}
});

test('database target guard isolates remote connections to the confirmed Netflix Clone Atlas endpoint',()=>{
 for(const name of ['screen_shelf_test','screen_shelf_dev','screen_shelf_seed_dev','screen_shelf_expanded_dev']) {
  assert.equal(validateDatabaseTarget(`mongodb://127.0.0.1:27017/${name}`).databaseName,name);
 }
 assert.equal(validateDatabaseTarget('mongodb+srv://netflix_db_user:pass@netflix-clone-cluster.6aqw5kt.mongodb.net/netflix_clone_db?retryWrites=true&w=majority').databaseName,'netflix_clone_db');
 assert.throws(()=>validateDatabaseTarget('mongodb+srv://netflix_app_user:pass@netflix-clone-cluster.6aqw5kt.mongodb.net/netflix_clone_db'),/Refusing Atlas database user/);
 assert.throws(()=>validateDatabaseTarget('mongodb+srv://other_user:pass@netflix-clone-cluster.6aqw5kt.mongodb.net/netflix_clone_db'),/Refusing Atlas database user/);
 assert.throws(()=>validateDatabaseTarget('mongodb+srv://netflix_db_user:pass@netflix-clone-cluster.6aqw5kt.mongodb.net/netflix_clone_db?authSource=wrong'),/Refusing Atlas authentication database/);
 assert.throws(()=>validateDatabaseTarget('mongodb+srv://user:pass@netflix-clone-cluster.6aqw5kt.mongodb.net/screen_shelf_course'),/Refusing Atlas database/);
 assert.throws(()=>validateDatabaseTarget('mongodb+srv://user:pass@netflix-clone-cluster.6aqw5kt.mongodb.net/screen_shelf_seed_dev'),/Refusing Atlas database/);
 assert.throws(()=>validateDatabaseTarget('mongodb+srv://user:pass@netflix-clone-cluster.otherhash.mongodb.net/netflix_clone_db'),/Refusing Atlas cluster host/);
 assert.throws(()=>validateDatabaseTarget('mongodb+srv://user:pass@hostel-cluster.abc123.mongodb.net/netflix_clone_db'),/Refusing Atlas cluster host/);
 assert.throws(()=>validateDatabaseTarget('mongodb://remote.example.net/netflix_clone_db'),/Refusing remote database host/);
});

test('database connection rejects an unintended remote target before connecting',async()=>{
 const mongoose=require('mongoose');const original=mongoose.connect;let called=false;
 mongoose.connect=async()=>{called=true;};
 try {
  await assert.rejects(connectDatabase('mongodb+srv://user:pass@netflix-clone-cluster.6aqw5kt.mongodb.net/screen_shelf_course'),/Refusing Atlas database/);
  assert.equal(called,false);
 } finally { mongoose.connect=original; }
});

test('administrator provisioning rejects an existing email without modifying that account',async()=>{
 const existing={name:'Course Reader One',role:'user',passwordHash:'keep-this-hash'};
 let saved=false,created=false;
 existing.save=async()=>{saved=true;};
 await assert.rejects(createAdmin({
  env:{ADMIN_NAME:'New Administrator',ADMIN_EMAIL:'course-reader-01@example.edu',ADMIN_PASSWORD:'NotARealPassword12345'},
  connect:async()=>{},
  userModel:{findOne:async()=>existing,create:async()=>{created=true;}}
 }),/already registered/);
 assert.deepEqual({name:existing.name,role:existing.role,passwordHash:existing.passwordHash},{name:'Course Reader One',role:'user',passwordHash:'keep-this-hash'});
 assert.equal(saved,false);
 assert.equal(created,false);
});

test('Compass samples contain balanced titles, users, and linked entries',()=>{
 const fs=require('node:fs');const root=require('node:path').join(__dirname,'../docs/compass');
 const titles=JSON.parse(fs.readFileSync(require('node:path').join(root,'titles.sample.json'),'utf8'));
 const users=JSON.parse(fs.readFileSync(require('node:path').join(root,'users.sample.json'),'utf8'));
 const links=JSON.parse(fs.readFileSync(require('node:path').join(root,'watchlists.sample.json'),'utf8'));
 assert.equal(titles.length,10);assert.equal(titles.filter(title=>title.type==='movie').length,5);assert.equal(titles.filter(title=>title.type==='tv').length,5);
 assert.equal(users.length,5);assert.equal(links.length,5);
 const userIds=new Set(users.map(user=>user._id.$oid));const titleIds=new Set(titles.map(title=>title._id.$oid));
 for(const link of links){assert.ok(userIds.has(link.user.$oid));assert.ok(titleIds.has(link.title.$oid));}
 for(const title of titles){assert.ok(title.createdAt.$date&&Number.isFinite(Date.parse(title.createdAt.$date)));assert.ok(title.updatedAt.$date&&Number.isFinite(Date.parse(title.updatedAt.$date)));assert.match(title.posterPath,/^\/images\/[a-z0-9_-]+\.jpg$/i);assert.match(title.trailerVideoId,/^[A-Za-z0-9_-]{11}$/);}
 for(const user of users){assert.match(user.email,/^course-reader-0[1-5]@example\.edu$/);assert.match(user.passwordHash,/^\$2[aby]\$12\$/);}
 for(const link of links)assert.ok(link.addedAt.$date&&Number.isFinite(Date.parse(link.addedAt.$date)));
});

test('public registration ignores a submitted admin role',async()=>{
 const User=require('../models/User');const originalExists=User.exists,originalCreate=User.create;let created;
 User.exists=async()=>null;User.create=async data=>{created=data;return data;};
 const req={body:{name:'Course Student',email:'student@example.edu',password:'StrongPassword123',confirmPassword:'StrongPassword123',role:'admin'}};
 const res={redirect(url){this.location=url;return this;}};
 try{await require('../controllers/authController').register(req,res,error=>{throw error;});assert.equal(created.role,'user');assert.notEqual(created.passwordHash,req.body.password);assert.match(created.passwordHash,/^\$2[aby]\$/);}
 finally{User.exists=originalExists;User.create=originalCreate;}
});

test('invalid credentials are rejected without creating an authenticated session',async()=>{
 const User=require('../models/User');const original=User.findOne;User.findOne=()=>({select:async()=>null});
 let rendered;const req={body:{email:'nobody@example.edu',password:'wrong'},session:{}};const res={status(code){this.code=code;return this;},render(view,data){rendered={view,data};return this;}};
 try{await require('../controllers/authController').login(req,res,error=>{throw error;});assert.equal(res.code,401);assert.equal(rendered.view,'login');assert.equal(req.session.userId,undefined);}
 finally{User.findOne=original;}
});

test('CSRF validation accepts a session-bound token and rejects a mismatch',()=>{
 const {csrfProtection}=require('../middleware/securityMiddleware');
 const run=token=>{let passed=false;const req={method:'POST',path:'/api/write',originalUrl:'/api/write',session:{csrfToken:'a'.repeat(64)},body:{},get:()=>token};const res={locals:{},status(code){this.code=code;return this;},json(data){this.data=data;return this;}};csrfProtection(req,res,()=>{passed=true;});return {passed,res};};
 assert.equal(run('a'.repeat(64)).passed,true);const invalid=run('b'.repeat(64));assert.equal(invalid.passed,false);assert.equal(invalid.res.code,403);
});

test('watchlist add maps new, repeated, and missing-title outcomes to stable statuses',async()=>{
 const service=require('../services/titleService');const controller=require('../controllers/watchlistController');const original=service.addTitleToWatchlist;
 const id='665000000000000000000001';let nextResult;
 service.addTitleToWatchlist=async()=>nextResult;
 const call=async()=>{const res={status(code){this.code=code;return this;},json(data){this.data=data;return this;}};await controller.add({body:{titleId:id},user:{_id:'665000000000000000000002'}},res,error=>{throw error;});return res;};
 try{
  nextResult={created:true,entry:{addedAt:new Date('2026-12-07T00:00:00Z')}};assert.equal((await call()).code,201);
  nextResult={created:false,entry:{addedAt:new Date('2026-12-07T00:00:00Z')}};const repeated=await call();assert.equal(repeated.code,200);assert.match(repeated.data.message,/already/i);
  nextResult={notFound:true};assert.equal((await call()).code,404);
  assert.equal(require('../services/titleService').isWatchlistDuplicateKey({code:11000,keyPattern:{user:1,title:1}}),true);
  assert.equal(require('../services/titleService').isWatchlistDuplicateKey({code:11000,keyPattern:{email:1}}),false);
 }finally{service.addTitleToWatchlist=original;}
});

test('mounted admin API validation returns JSON while the form returns HTML',async t=>{
 const app=express();app.set('view engine','ejs');app.set('views',path.join(__dirname,'../views'));
 app.use(express.urlencoded({extended:false}));app.use(express.json());
 app.use(session({secret:'test-only-secret-that-is-long-enough',resave:false,saveUninitialized:true,store:new session.MemoryStore()}));
 app.use((req,res,next)=>{req.user={_id:'665000000000000000000001',role:req.get('x-test-role')||'admin'};res.locals.currentUser=req.user;res.locals.csrfToken='';res.locals.notice='';res.locals.formError='';res.locals.releaseYearMin=1888;res.locals.releaseYearMax=2100;next();});
 app.use('/api',require('../routes/apiRoutes'));app.use('/admin',require('../routes/adminRoutes'));app.use(errorHandler);
 const server=app.listen(0);t.after(()=>server.close());const base=`http://127.0.0.1:${server.address().port}`;
 const json=await fetch(`${base}/api/admin/titles`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({title:'X',type:'invalid'})});
 assert.equal(json.status,400);assert.match(json.headers.get('content-type'),/application\/json/);assert.ok(Array.isArray((await json.json()).errors));
 const invalidUpdate=await fetch(`${base}/api/admin/titles/665000000000000000000001`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({title:'X',type:'invalid'})});
 assert.equal(invalidUpdate.status,400);assert.match(invalidUpdate.headers.get('content-type'),/application\/json/);
 const standardUser=await fetch(`${base}/api/admin/titles`,{method:'POST',headers:{'x-test-role':'user','content-type':'application/json'},body:'{}'});
 assert.equal(standardUser.status,403);
 const form=await fetch(`${base}/admin/titles`,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'title=X&type=invalid'});
 assert.equal(form.status,400);assert.match(form.headers.get('content-type'),/text\/html/);assert.match(await form.text(),/Check title details/);
});

test('malformed and oversized JSON bodies return safe API errors',async t=>{
 const app=express();app.use(express.json({limit:'1kb'}));app.post('/api/example',(req,res)=>res.json({success:true}));app.use(errorHandler);
 const server=app.listen(0);t.after(()=>server.close());const base=`http://127.0.0.1:${server.address().port}/api/example`;
 const malformed=await fetch(base,{method:'POST',headers:{'content-type':'application/json'},body:'{' });
 assert.equal(malformed.status,400);assert.match((await malformed.json()).message,/invalid JSON/i);
 const large=await fetch(base,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({payload:'x'.repeat(2000)})});
 assert.equal(large.status,413);assert.match((await large.json()).message,/too large/i);
});

test('unexpected API errors do not expose server exception details',async t=>{
 const original=console.error;console.error=()=>{};t.after(()=>{console.error=original;});
 const app=express();app.get('/api/fail',(req,res,next)=>next(new Error('private database password')));app.use(errorHandler);
 const server=app.listen(0);t.after(()=>server.close());const response=await fetch(`http://127.0.0.1:${server.address().port}/api/fail`);
 assert.equal(response.status,500);const body=await response.text();assert.doesNotMatch(body,/private database password/);assert.match(body,/Something went wrong/);
});
