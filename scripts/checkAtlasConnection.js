require('dotenv').config();
const mongoose=require('mongoose');

const expectedDatabase='netflix_clone_db';
const expectedClusterHost='netflix-clone-cluster.6aqw5kt.mongodb.net';
const expectedUsername='netflix_db_user';
const expectedAuthDatabase='admin';
const expectedRole={role:'readWrite',db:expectedDatabase};

async function checkAtlasConnection(){
 const uri=process.env.MONGODB_URI||'';
 let parsed;
 try{parsed=new URL(uri);}catch{throw new Error('MONGODB_URI is missing or invalid.');}
 const database=decodeURIComponent(parsed.pathname.replace(/^\//,''));
 if(!['mongodb:','mongodb+srv:'].includes(parsed.protocol)||database!==expectedDatabase||parsed.hostname.toLowerCase()!==expectedClusterHost){
  throw new Error('Refusing connection: configure the approved Netflix Clone Atlas URI for netflix_clone_db.');
 }

 await mongoose.connect(uri,{serverSelectionTimeoutMS:10000,autoIndex:false});
 const db=mongoose.connection.db;
 const [ping,hello,collections]=await Promise.all([
  db.admin().command({ping:1}),
  db.admin().command({hello:1}),
  db.listCollections({}, {nameOnly:true}).toArray()
 ]);
 const connectionStatus=await db.admin().command({connectionStatus:1,showPrivileges:true});
 const users=connectionStatus.authInfo?.authenticatedUsers||[];
 const roles=connectionStatus.authInfo?.authenticatedUserRoles||[];
 const databaseUserVerified=users.length===1&&users[0].user===expectedUsername&&users[0].db===expectedAuthDatabase;
 const databaseUserScopeVerified=roles.length===1&&roles[0].role===expectedRole.role&&roles[0].db===expectedRole.db;
 const names=new Set(collections.map(collection=>collection.name));
 const indexResults={};
 const expected={
  users:[{key:{email:1},unique:true}],
  titles:[{key:{slug:1},unique:true}],
  watchlists:[{key:{user:1,title:1},unique:true}]
 };
 for(const [collectionName,requirements] of Object.entries(expected)){
  if(!names.has(collectionName)){indexResults[collectionName]={collectionExists:false,missing:requirements.length};continue;}
  const indexes=await db.collection(collectionName).indexes();
  indexResults[collectionName]={collectionExists:true,missing:requirements.filter(required=>!indexes.some(index=>
   index.unique===required.unique&&Object.entries(required.key).every(([field,direction])=>index.key[field]===direction)
  )).length};
 }
 const session=await mongoose.startSession();await session.endSession();
 console.log(JSON.stringify({
  connected:ping.ok===1,
  database:mongoose.connection.name,
  databaseNameVerified:mongoose.connection.name===expectedDatabase,
  databaseUserVerified,
  databaseUserScopeVerified,
  readyState:mongoose.connection.readyState,
  replicaSet:Boolean(hello.setName),
  logicalSessions:hello.logicalSessionTimeoutMinutes!=null,
  writablePrimary:Boolean(hello.isWritablePrimary),
  transactionTopologyEligible:Boolean(hello.setName&&hello.logicalSessionTimeoutMinutes!=null),
  collections:[...names].sort(),
  requiredUniqueIndexes:indexResults,
  writesPerformed:false
 },null,2));
 if(mongoose.connection.name!==expectedDatabase)throw new Error('Connected database did not match netflix_clone_db.');
 if(!databaseUserVerified)throw new Error('Authenticated database user did not match netflix_db_user.');
 if(!databaseUserScopeVerified)throw new Error('Authenticated database user does not have exactly readWrite on netflix_clone_db.');
}

checkAtlasConnection().catch(error=>{
 console.error(JSON.stringify({connected:false,error:error.name||'ConnectionError',message:error.message==='MONGODB_URI is missing or invalid.'||error.message.startsWith('Refusing connection:')?error.message:'Connection failed. Check the URI locally, Atlas IP access list, database user, and network.'}));
 process.exitCode=1;
}).finally(()=>mongoose.disconnect().catch(()=>{}));
