const Title = require('../models/Title');
const Watchlist = require('../models/Watchlist');

exports.home = async (req,res,next) => {
  try {
    const [featured, trending, movies, shows, genres] = await Promise.all([
      Title.findOne({featured:true}), Title.find({trending:true}).limit(12), Title.find({type:'movie'}).sort({releaseYear:-1}).limit(12), Title.find({type:'tv'}).sort({releaseYear:-1}).limit(12), Title.distinct('genres')
    ]);
    const genreRows=await Promise.all(genres.slice(0,4).map(async genre=>({name:genre,titles:await Title.find({genres:genre}).limit(10)})));
    res.render('index',{pageTitle:'Discover',featured:featured || trending[0] || movies[0] || shows[0],trending,movies,shows,genreRows});
  } catch(e){next(e);}
};
exports.catalogue = type => async (req,res,next) => {
  try {
    const [titles, genres] = await Promise.all([Title.find({type}).sort({title:1}), Title.distinct('genres',{type})]);
    res.render(type === 'movie' ? 'movies' : 'tv-shows',{pageTitle:type === 'movie'?'Movies':'TV Shows',titles,genres,type});
  }catch(e){next(e);}
};
exports.details = async (req,res,next) => {
  try {
    if (!Title.db.base.isValidObjectId(req.params.id)) return res.status(400).render('errors/404',{pageTitle:'Invalid title'});
    const title = await Title.findById(req.params.id);
    if (!title) return res.status(404).render('errors/404',{pageTitle:'Title not found'});
    const [related, saved] = await Promise.all([
      Title.find({_id:{$ne:title._id},$or:[{genres:{$in:title.genres}},{type:title.type}]}).limit(6),
      req.user ? Watchlist.exists({user:req.user._id,title:title._id}) : false
    ]);
    res.render('details',{pageTitle:title.title,title,related,isSaved:Boolean(saved)});
  }catch(e){next(e);}
};
exports.searchPage = (req,res) => res.render('search',{pageTitle:'Search'});
exports.myList = async (req,res,next) => {
  try { const entries=await Watchlist.find({user:req.user._id}).populate('title').sort({addedAt:-1}); res.render('my-list',{pageTitle:'My List',entries:entries.filter(x=>x.title)}); }
  catch(e){next(e);}
};
exports.profile = async (req,res,next) => {
  try { const savedCount=await Watchlist.countDocuments({user:req.user._id}); res.render('profile',{pageTitle:'Your profile',savedCount}); }
  catch(e){next(e);}
};
