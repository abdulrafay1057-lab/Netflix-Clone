require('dotenv').config();
const bcrypt=require('bcryptjs');
const mongoose=require('mongoose');
const {connectDatabase}=require('../config/db');
const User=require('../models/User');

async function createAdmin(){
  const {ADMIN_NAME,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env;
  if(!ADMIN_NAME||!ADMIN_EMAIL||!ADMIN_PASSWORD)throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in your private environment before provisioning.');
  if(ADMIN_NAME.trim().length<2||!/^\S+@\S+\.\S+$/.test(ADMIN_EMAIL)||ADMIN_PASSWORD.length<16||!/[A-Za-z]/.test(ADMIN_PASSWORD)||!/[0-9]/.test(ADMIN_PASSWORD))throw new Error('Use a valid email, 2+ character name and a password of 16+ characters containing letters and numbers.');
  await connectDatabase();
  const email=ADMIN_EMAIL.trim().toLowerCase();
  const existing=await User.findOne({email});
  if(existing){existing.name=ADMIN_NAME.trim();existing.role='admin';existing.passwordHash=await bcrypt.hash(ADMIN_PASSWORD,12);await existing.save();console.log('Existing account updated to administrator.');}
  else{await User.create({name:ADMIN_NAME.trim(),email,passwordHash:await bcrypt.hash(ADMIN_PASSWORD,12),role:'admin'});console.log('Administrator account created.');}
  await mongoose.disconnect();
}
createAdmin().catch(async error=>{console.error(`Admin provisioning failed: ${error.message}`);await mongoose.disconnect().catch(()=>{});process.exitCode=1;});
