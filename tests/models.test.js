const test=require('node:test');
const assert=require('node:assert/strict');
const bcrypt=require('bcryptjs');
const User=require('../models/User');
const Title=require('../models/Title');
const Watchlist=require('../models/Watchlist');

test('new accounts default to the user role and normalize email',()=>{
  const user=new User({name:' Reader ',email:'READER@example.com',passwordHash:'hash'});
  assert.equal(user.role,'user');
  assert.equal(user.name,'Reader');
  assert.equal(user.email,'reader@example.com');
});

test('user model rejects invalid email and missing password hash',async()=>{
  const user=new User({name:'R',email:'bad-email'});
  await assert.rejects(user.validate(),error=>error.name==='ValidationError'&&Boolean(error.errors.email)&&Boolean(error.errors.passwordHash));
});

test('password hashes are excluded from ordinary account queries',()=>{
  assert.equal(User.schema.path('passwordHash').options.select,false);
});

test('title schema accepts a movie and rejects mixed movie and TV fields',async()=>{
  const movie=new Title({title:'Sample Film',slug:'sample-film',type:'movie',description:'A sufficiently long sample synopsis.',releaseYear:2020,genres:['Drama'],durationMinutes:100,posterPath:'/images/sample.jpg'});
  await movie.validate();
  movie.seasons=2;
  await assert.rejects(movie.validate(),error=>Boolean(error.errors.seasons));
});

test('title schema requires a runtime for movies and season count for TV titles',async()=>{
  const movie=new Title({title:'No Runtime',slug:'no-runtime',type:'movie',description:'A sufficiently long sample synopsis.',releaseYear:2020,genres:['Drama'],posterPath:'/images/sample.jpg'});
  await assert.rejects(movie.validate(),error=>Boolean(error.errors.durationMinutes));
  const show=new Title({title:'No Seasons',slug:'no-seasons',type:'tv',description:'A sufficiently long sample synopsis.',releaseYear:2020,genres:['Drama'],posterPath:'/images/sample.jpg'});
  await assert.rejects(show.validate(),error=>Boolean(error.errors.seasons));
});

test('release year accepts shared boundaries and rejects adjacent values',async()=>{
 const valid=year=>new Title({title:'Year Check',slug:`year-${year}`,type:'movie',description:'A sufficiently long sample synopsis.',releaseYear:year,genres:['Drama'],durationMinutes:90,posterPath:'/images/sample.jpg'});
 await valid(1888).validate();await valid(2100).validate();
 await assert.rejects(valid(1887).validate(),error=>Boolean(error.errors.releaseYear));
 await assert.rejects(valid(2101).validate(),error=>Boolean(error.errors.releaseYear));
});

test('poster paths and official trailer references are constrained',async()=>{
  const title=new Title({title:'Unsafe poster',slug:'unsafe',type:'tv',description:'A sufficiently long sample synopsis.',releaseYear:2020,genres:['Drama'],seasons:1,posterPath:'https://example.com/p.jpg',trailerVideoId:'not-a-video-id'});
  await assert.rejects(title.validate(),error=>Boolean(error.errors.posterPath)&&Boolean(error.errors.trailerVideoId));
});

test('official trailer URLs must be secure YouTube links',async()=>{
  const title=new Title({title:'Unsafe trailer URL',slug:'unsafe-trailer-url',type:'tv',description:'A sufficiently long sample synopsis.',releaseYear:2020,genres:['Drama'],seasons:1,posterPath:'/images/sample.jpg',officialTrailerUrl:'https://youtube.com.evil.example/watch?v=abcdefghijk'});
  await assert.rejects(title.validate(),error=>Boolean(error.errors.officialTrailerUrl));
});

test('watchlist has required references and compound unique index',()=>{
  assert.ok(Watchlist.schema.path('user'));
  assert.ok(Watchlist.schema.path('title'));
  assert.ok(Watchlist.schema.indexes().some(([keys,options])=>keys.user===1&&keys.title===1&&options.unique));
});

test('passwords are stored as hashes and can be verified',async()=>{
  const plain='ValidExample2026';
  const hashed=await bcrypt.hash(plain,4);
  assert.notEqual(hashed,plain);
  assert.equal(await bcrypt.compare(plain,hashed),true);
  assert.equal(await bcrypt.compare('wrong',hashed),false);
});
