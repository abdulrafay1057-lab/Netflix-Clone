const path=require('node:path');
const express=require('express');
const session=require('express-session');
const MongoStore=require('connect-mongo');
const helmet=require('helmet');
const {attachUser}=require('./middleware/authMiddleware');
const {csrfProtection}=require('./middleware/securityMiddleware');
const {notFound,errorHandler}=require('./middleware/errorMiddleware');
const {RELEASE_YEAR_MIN,RELEASE_YEAR_MAX}=require('./config/catalogueRules');

function createApp(options={}){
  if(!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length<32) throw new Error('SESSION_SECRET must contain at least 32 characters. Set it in .env.');
  if(!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required. Set it in .env.');
  const app=express();
  app.disable('x-powered-by');
  if(process.env.TRUST_PROXY==='1') app.set('trust proxy',1);
  app.set('view engine','ejs');app.set('views',path.join(__dirname,'views'));
  const cspDirectives={defaultSrc:["'self'"],scriptSrc:["'self'","https://www.youtube.com"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","data:"],frameSrc:["https://www.youtube-nocookie.com"],connectSrc:["'self'"],objectSrc:["'none'"]};
  if(process.env.NODE_ENV==='production') cspDirectives.upgradeInsecureRequests=[];
  app.use(helmet({contentSecurityPolicy:{directives:cspDirectives},referrerPolicy:{policy:'strict-origin-when-cross-origin'}}));
  app.use(express.urlencoded({extended:false,limit:'20kb'}));app.use(express.json({limit:'20kb'}));
  app.use(express.static(path.join(__dirname,'public'),{maxAge:process.env.NODE_ENV==='production'?'1d':0}));
  const sessionStore=options.sessionStore || MongoStore.create({mongoUrl:process.env.MONGODB_URI,collectionName:'sessions',ttl:14*24*60*60});
  app.use(session({name:'screen-shelf.sid',secret:process.env.SESSION_SECRET,resave:false,saveUninitialized:false,store:sessionStore,cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:14*24*60*60*1000}}));
  app.use(attachUser);
  app.use(csrfProtection);
  app.use((req,res,next)=>{res.locals.notice=req.query.notice||'';res.locals.formError='';res.locals.formData=null;res.locals.releaseYearMin=RELEASE_YEAR_MIN;res.locals.releaseYearMax=RELEASE_YEAR_MAX;next();});
  app.use('/',require('./routes/pageRoutes'));
  app.use('/',require('./routes/authRoutes'));
  app.use('/api',require('./routes/apiRoutes'));
  app.use('/admin',require('./routes/adminRoutes'));
  app.use(notFound);app.use(errorHandler);
  return app;
}
module.exports={createApp};
