const bcrypt = require('bcryptjs');
const User = require('../models/User');
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.loginForm = (req,res) => res.render('login',{pageTitle:'Sign in',notice:req.query.notice || ''});
exports.registerForm = (req,res) => res.render('register',{pageTitle:'Create account'});
exports.register = async (req,res,next) => {
  try {
    const name=String(req.body.name||'').trim(), email=String(req.body.email||'').trim().toLowerCase(), password=String(req.body.password||''), confirm=String(req.body.confirmPassword||'');
    const error = name.length<2 || name.length>60 ? 'Name must be 2–60 characters.' : !emailPattern.test(email) ? 'Enter a valid email address.' : password.length<10 || !/[A-Za-z]/.test(password) || !/\d/.test(password) ? 'Password must be at least 10 characters and include a letter and a number.' : password!==confirm ? 'Passwords do not match.' : '';
    if (error) return res.status(400).render('register',{pageTitle:'Create account',formError:error,formData:{name,email}});
    if (await User.exists({email})) return res.status(409).render('register',{pageTitle:'Create account',formError:'An account with that email already exists.',formData:{name,email}});
    await User.create({name,email,passwordHash:await bcrypt.hash(password,12),role:'user'});
    res.redirect('/login?notice=Account+created.+Please+sign+in.');
  }catch(e){next(e);}
};
exports.login = async (req,res,next) => {
  try {
    const email=String(req.body.email||'').trim().toLowerCase(), password=String(req.body.password||'');
    if (!emailPattern.test(email) || !password) return res.status(400).render('login',{pageTitle:'Sign in',formError:'Enter a valid email and password.'});
    const user=await User.findOne({email}).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password,user.passwordHash))) return res.status(401).render('login',{pageTitle:'Sign in',formError:'Email or password was not accepted.'});
    await new Promise((resolve,reject)=>req.session.regenerate(error=>error?reject(error):resolve()));
    req.session.userId=user._id.toString();
    await new Promise((resolve,reject)=>req.session.save(error=>error?reject(error):resolve()));
    res.redirect(user.role==='admin'?'/admin':'/profile');
  }catch(e){next(e);}
};
exports.logout = (req,res,next) => req.session.destroy(error=>{
  if(error)return next(error);
  res.clearCookie('screen-shelf.sid',{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'});
  res.redirect('/?notice=You+have+signed+out.');
});
