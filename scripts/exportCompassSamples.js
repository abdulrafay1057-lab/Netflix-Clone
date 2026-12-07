require('dotenv').config();
const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
const bcrypt=require('bcryptjs');
const {courseTitles}=require('./seed');

async function main(){
 const base=0x665000000000000000000000n;
 const oid=n=>({$oid:(base+BigInt(n)).toString(16).padStart(24,'0')});
 const now={$date:new Date().toISOString()};
 const titles=courseTitles.map((record,i)=>({_id:oid(i+1),...record,createdAt:now,updatedAt:now,__v:0}));
 const users=[];
 for(let i=1;i<=5;i++)users.push({_id:oid(100+i),name:`Course Reader ${String(i).padStart(2,'0')}`,email:`course-reader-${String(i).padStart(2,'0')}@example.edu`,passwordHash:await bcrypt.hash(crypto.randomBytes(32).toString('base64url'),12),role:'user',createdAt:now,updatedAt:now,__v:0});
 const watchlists=users.map((user,i)=>({_id:oid(200+i),user:user._id,title:titles[(i*2)%titles.length]._id,addedAt:now}));
 const directory=path.join(__dirname,'../docs/compass');
 await fs.mkdir(directory,{recursive:true});
 for(const [name,documents] of Object.entries({titles,users,watchlists}))await fs.writeFile(path.join(directory,`${name}.sample.json`),`${JSON.stringify(documents,null,2)}\n`,'utf8');
 console.log('Wrote sanitized Compass samples: 10 titles, 5 users, and 5 watchlist links. Random sample-user password hashes cannot be used to sign in.');
}
if(require.main===module)main().catch(error=>{console.error(`Sample export failed: ${error.message}`);process.exitCode=1;});
module.exports={main};
