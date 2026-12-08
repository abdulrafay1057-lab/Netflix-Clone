require('dotenv').config();
const bcrypt=require('bcryptjs');
const mongoose=require('mongoose');
const {connectDatabase}=require('../config/db');
const User=require('../models/User');

async function createAdmin({env=process.env,connect=connectDatabase,userModel=User}={}){
  const {ADMIN_NAME,ADMIN_EMAIL,ADMIN_PASSWORD}=env;
  if(!ADMIN_NAME||!ADMIN_EMAIL||!ADMIN_PASSWORD)throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in your private environment before provisioning.');
  if(ADMIN_NAME.trim().length<2||!/^\S+@\S+\.\S+$/.test(ADMIN_EMAIL)||ADMIN_PASSWORD.length<16||!/[A-Za-z]/.test(ADMIN_PASSWORD)||!/[0-9]/.test(ADMIN_PASSWORD))throw new Error('Use a valid email, 2+ character name and a password of 16+ characters containing letters and numbers.');
  await connect();
  const email=ADMIN_EMAIL.trim().toLowerCase();
  const existing=await userModel.findOne({email});
  if(existing)throw new Error('That email is already registered. Refusing to modify an existing account; choose a new unused email.');
  await userModel.create({name:ADMIN_NAME.trim(),email,passwordHash:await bcrypt.hash(ADMIN_PASSWORD,12),role:'admin'});
  console.log('Administrator account created.');
  await mongoose.disconnect();
}

if(require.main===module){
  createAdmin().catch(async error=>{console.error(`Admin provisioning failed: ${error.message}`);await mongoose.disconnect().catch(()=>{});process.exitCode=1;});
}

module.exports={createAdmin};
