require('dotenv').config();
const {connectDatabase}=require('./config/db');
const {createApp}=require('./app');

async function start(){
  try{
    if(!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length<32) throw new Error('SESSION_SECRET must contain at least 32 characters. Set it in .env.');
    await connectDatabase();
    const app=createApp(),port=Number(process.env.PORT)||3000;
    const server=app.listen(port,()=>console.log(`Netflix Clone is listening on http://localhost:${port}`));
    const shutdown=()=>server.close(async()=>{await require('mongoose').connection.close();process.exit(0);});
    process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
  }catch(error){console.error(`Startup failed: ${error.message}`);await require('mongoose').disconnect().catch(()=>{});process.exitCode=1;}
}
if(require.main===module)start();
module.exports={start};
