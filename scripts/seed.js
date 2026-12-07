require('dotenv').config();
const crypto=require('node:crypto');
const bcrypt=require('bcryptjs');
const mongoose=require('mongoose');
const {connectDatabase,isLoopbackHost}=require('../config/db');
const User=require('../models/User');
const Title=require('../models/Title');
const Watchlist=require('../models/Watchlist');

const titles=[
 {title:'Extraction 2',slug:'extraction-2',type:'movie',description:'After barely surviving his previous mission, black-market mercenary Tyler Rake returns for a dangerous rescue operation involving an imprisoned family.',releaseYear:2023,genres:['Action','Thriller'],ageRating:'R',durationMinutes:122,posterPath:'/images/extraction_2.jpg',trailerVideoId:'Y274jZs5s7s',officialTrailerUrl:'https://www.youtube.com/watch?v=Y274jZs5s7s',trailerVerified:true,featured:true,trending:true},
 {title:'Damsel',slug:'damsel',type:'movie',description:'A young woman discovers that her royal marriage has a deadly condition and must rely on her own resolve to survive a dragon.',releaseYear:2024,genres:['Fantasy','Adventure'],ageRating:'PG-13',durationMinutes:110,posterPath:'/images/damsel.jpg',trailerVideoId:'iM150ZWovZM',officialTrailerUrl:'https://www.youtube.com/watch?v=iM150ZWovZM',trailerVerified:true,trending:true},
 {title:'Atlas',slug:'atlas',type:'movie',description:'A data analyst distrustful of artificial intelligence joins a mission to capture a renegade robot, then must rely on an AI system when the plan goes wrong.',releaseYear:2024,genres:['Science Fiction','Action'],ageRating:'PG-13',durationMinutes:118,posterPath:'/images/atlas.jpg',trailerVideoId:'Jokpt_LJpbw',officialTrailerUrl:'https://www.youtube.com/watch?v=Jokpt_LJpbw',trailerVerified:true},
 {title:'Spectral',slug:'spectral',type:'movie',description:'A special-operations team investigates mysterious, deadly apparitions appearing during a conflict in a European city.',releaseYear:2016,genres:['Science Fiction','Action'],ageRating:'PG-13',durationMinutes:107,posterPath:'/images/spectral.jpg',trailerVideoId:'rmC3ZhIHHi4',officialTrailerUrl:'https://www.youtube.com/watch?v=rmC3ZhIHHi4',trailerVerified:true},
 {title:'Venom',slug:'venom',type:'movie',description:'Journalist Eddie Brock becomes host to an alien symbiote whose powers complicate his pursuit of a powerful corporation.',releaseYear:2018,genres:['Action','Science Fiction'],ageRating:'PG-13',durationMinutes:112,posterPath:'/images/venom.jpg',trailerVideoId:'u9Mv98Gr5pY',officialTrailerUrl:'https://www.youtube.com/watch?v=u9Mv98Gr5pY',trailerVerified:true},
 {title:'Jumanji: Welcome to the Jungle',slug:'jumanji-welcome-to-the-jungle',type:'movie',description:'Four teenagers are pulled into a video game world and must work together as their chosen avatars to finish the game.',releaseYear:2017,genres:['Adventure','Comedy'],ageRating:'PG-13',durationMinutes:119,posterPath:'/images/jumanji.jpg',trailerVideoId:'2QKg5SZ_35I',officialTrailerUrl:'https://www.youtube.com/watch?v=2QKg5SZ_35I',trailerVerified:true},
 {title:'Anaconda',slug:'anaconda-2025',type:'movie',description:'Two longtime friends set out to make their own version of a favorite jungle creature film, and their production meets an actual giant snake.',releaseYear:2025,genres:['Comedy','Adventure'],ageRating:'PG-13',durationMinutes:99,posterPath:'/images/anaconda.jpg',trailerVideoId:'az8M5Mai0X4',officialTrailerUrl:'https://www.youtube.com/watch?v=az8M5Mai0X4',trailerVerified:true},
 {title:'Apex',slug:'apex-2026',type:'movie',description:'A grieving woman seeks solitude in the Australian wilderness and finds herself being hunted in a survival thriller.',releaseYear:2026,genres:['Thriller','Action'],ageRating:'R',durationMinutes:95,posterPath:'/images/apex.jpg',trailerVideoId:'kgv8jf_8dm0',officialTrailerUrl:'https://www.youtube.com/watch?v=kgv8jf_8dm0',trailerVerified:true},
 {title:'Stranger Things',slug:'stranger-things',type:'tv',description:'In a small Indiana town, a boy’s disappearance draws his friends and family into mysteries involving a nearby laboratory and a dangerous other world.',releaseYear:2016,genres:['Science Fiction','Drama','Horror'],ageRating:'TV-14',seasons:5,posterPath:'/images/stranger_things.jpg',trailerVideoId:'PssKpzB0Ah0',officialTrailerUrl:'https://www.youtube.com/watch?v=PssKpzB0Ah0',trailerVerified:true,trending:true},
 {title:'Wednesday',slug:'wednesday',type:'tv',description:'Wednesday Addams investigates a series of mysteries at Nevermore Academy while navigating new classmates and her unusual family legacy.',releaseYear:2022,genres:['Mystery','Comedy','Fantasy'],ageRating:'TV-14',seasons:2,posterPath:'/images/wednesday.jpg',trailerVideoId:'03u4xyj0TH4',officialTrailerUrl:'https://www.youtube.com/watch?v=03u4xyj0TH4',trailerVerified:true,trending:true},
 {title:'Breaking Bad',slug:'breaking-bad',type:'tv',description:'A high-school chemistry teacher facing a serious diagnosis turns to making illegal drugs with a former student to secure his family’s future.',releaseYear:2008,genres:['Crime','Drama','Thriller'],ageRating:'TV-MA',seasons:5,posterPath:'/images/breaking_bad.jpg',trailerVideoId:'XZ8daibM3AE',officialTrailerUrl:'https://www.youtube.com/watch?v=XZ8daibM3AE',trailerVerified:true},
 {title:'Money Heist',slug:'money-heist',type:'tv',description:'A criminal mastermind recruits a group of specialists for an ambitious plan to break into Spain’s Royal Mint and print money.',releaseYear:2017,genres:['Crime','Thriller','Drama'],ageRating:'TV-MA',seasons:5,posterPath:'/images/heist.jpg',trailerVideoId:'_InqQJRqGW4',officialTrailerUrl:'https://www.youtube.com/watch?v=_InqQJRqGW4',trailerVerified:true},
 {title:'Dark',slug:'dark',type:'tv',description:'A child’s disappearance in a German town exposes secrets across several families and a mystery that stretches across time.',releaseYear:2017,genres:['Mystery','Science Fiction','Drama'],ageRating:'TV-MA',seasons:3,posterPath:'/images/dark.jpg',trailerVideoId:'M4GIS5WoIIw',officialTrailerUrl:'https://www.youtube.com/watch?v=M4GIS5WoIIw',trailerVerified:true},
 {title:'Squid Game',slug:'squid-game',type:'tv',description:'People facing severe financial hardship accept an invitation to compete in a series of children’s games with a life-changing prize.',releaseYear:2021,genres:['Thriller','Drama'],ageRating:'TV-MA',seasons:3,posterPath:'/images/squid_game.jpg',trailerVideoId:'zgGTVaG2UiQ',officialTrailerUrl:'https://www.youtube.com/watch?v=zgGTVaG2UiQ',trailerVerified:true,trending:true},
 {title:'Peaky Blinders',slug:'peaky-blinders',type:'tv',description:'In postwar Birmingham, the Shelby family builds a criminal enterprise while its ambitious leader pursues influence and power.',releaseYear:2013,genres:['Crime','Drama'],ageRating:'TV-MA',seasons:6,posterPath:'/images/peaky_blinders.jpg',trailerVideoId:'2nsT9uQPIrk',officialTrailerUrl:'https://www.youtube.com/watch?v=2nsT9uQPIrk',trailerVerified:true},
 {title:'Better Call Saul',slug:'better-call-saul',type:'tv',description:'Small-time lawyer Jimmy McGill gradually transforms into the morally flexible attorney Saul Goodman.',releaseYear:2015,genres:['Crime','Drama'],ageRating:'TV-MA',seasons:6,posterPath:'/images/better_call_saul.jpg',trailerVideoId:'Qz3u06eXf0E',officialTrailerUrl:'https://www.youtube.com/watch?v=Qz3u06eXf0E',trailerVerified:true},
 {title:'The Witcher',slug:'the-witcher',type:'tv',description:'A monster hunter, a princess, and a powerful sorceress navigate intersecting destinies in a fantasy world at war.',releaseYear:2019,genres:['Fantasy','Action','Drama'],ageRating:'TV-MA',seasons:4,posterPath:'/images/witcher.jpg',trailerVideoId:'ndl1W4ltcmg',officialTrailerUrl:'https://www.youtube.com/watch?v=ndl1W4ltcmg',trailerVerified:true}
];

const courseTitleIndexes=[0,1,2,4,5,8,9,13,14,16];
function validateSeedTarget(env=process.env){
 if(env.NODE_ENV!=='development')throw new Error('Refusing to seed unless NODE_ENV=development.');
 const uri=env.MONGODB_URI||'';
 if(!uri||uri.includes('<')||uri.includes('>'))throw new Error('Set a real development-only MONGODB_URI before seeding.');
 let databaseName;
 let parsedUri;
 try{parsedUri=new URL(uri);databaseName=decodeURIComponent(parsedUri.pathname.replace(/^\//,''));}catch{throw new Error('MONGODB_URI must be a valid MongoDB URL.');}
 if(!['mongodb:','mongodb+srv:'].includes(parsedUri.protocol)||!databaseName||!/^[-a-z0-9_]+$/i.test(databaseName))throw new Error('MONGODB_URI must name one MongoDB database.');
 if(!isLoopbackHost(parsedUri.hostname))throw new Error('Refusing to seed a remote database; development seeding is local-only.');
 if(!/(?:^|[-_])dev(?:[-_]|$)/i.test(databaseName))throw new Error('Database name must visibly include dev (for example screen_shelf_dev).');
 if(!env.SEED_DATABASE_NAME||env.SEED_DATABASE_NAME!==databaseName)throw new Error('SEED_DATABASE_NAME must be explicitly set and match the database name in MONGODB_URI.');
 if(env.CONFIRM_DEVELOPMENT_SEED!==`I_AM_SEEDING_${databaseName}`)throw new Error(`Set CONFIRM_DEVELOPMENT_SEED=I_AM_SEEDING_${databaseName} to confirm this development database.`);
 return databaseName;
}
async function seed(mode='course'){
 const databaseName=validateSeedTarget();
 const selectedTitles=mode==='expanded'?titles:courseTitleIndexes.map(index=>titles[index]);
 await connectDatabase();
 const createdTitles=[];
 for(const record of selectedTitles){const existing=await Title.findOne({slug:record.slug});if(existing){createdTitles.push(existing);continue;}createdTitles.push(await Title.create(record));}
 let createdUsers=0;
 for(let index=1;index<=5;index++){
   const email=`demo-reader-${String(index).padStart(2,'0')}@screen-shelf.local`;
   if(await User.exists({email}))continue;
   const password=crypto.randomBytes(18).toString('base64url');
   await User.create({name:`Demo Reader ${String(index).padStart(2,'0')}`,email,passwordHash:await bcrypt.hash(password,12),role:'user'});
   createdUsers++;
 }
 const users=await User.find({email:/^demo-reader-0[1-5]@screen-shelf\.local$/}).sort({email:1});
 let createdEntries=0;
 for(let index=0;index<users.length;index++){
   const selected=createdTitles[(index*3)%createdTitles.length];
   const result=await Watchlist.updateOne({user:users[index]._id,title:selected._id},{$setOnInsert:{user:users[index]._id,title:selected._id}}, {upsert:true});
   if(result.upsertedCount)createdEntries++;
 }
 const totalTitles=await Title.countDocuments();
 const totalUsers=await User.countDocuments({email:/^demo-reader-0[1-5]@screen-shelf\.local$/});
 const totalEntries=await Watchlist.countDocuments({user:{$in:users.map(user=>user._id)}});
 console.log(`Seed complete for ${databaseName}; no existing records were deleted or overwritten. Selected titles: ${createdTitles.length}; total demo titles available: ${totalTitles}; demo users: ${totalUsers} (${createdUsers} new); demo watchlist links: ${totalEntries} (${createdEntries} new).`);
 if(totalTitles!==selectedTitles.length)console.log('The database already contains other titles, so its catalogue size differs from this selected seed set.');
 await mongoose.disconnect();
}
if(require.main===module){seed(process.argv.includes('--expanded')?'expanded':'course').catch(async error=>{console.error(`Seed failed: ${error.message}`);await mongoose.disconnect().catch(()=>{});process.exitCode=1;});}
module.exports={titles,courseTitles:courseTitleIndexes.map(index=>titles[index]),validateSeedTarget,seed};
