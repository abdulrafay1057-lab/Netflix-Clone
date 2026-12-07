const router=require('express').Router();
const titles=require('../controllers/titleController');
const watchlist=require('../controllers/watchlistController');
const {requireAuth,requireAdmin}=require('../middleware/authMiddleware');
const {safeTitleInput}=require('../middleware/securityMiddleware');
const validateTitleApi=safeTitleInput({responseType:'json'});

router.get('/titles/search',titles.search);
router.get('/titles',titles.list);
router.get('/titles/:id',titles.get);
router.get('/watchlist',requireAuth,watchlist.list);
router.post('/watchlist',requireAuth,watchlist.add);
router.delete('/watchlist/:titleId',requireAuth,watchlist.remove);
router.post('/admin/titles',requireAdmin,validateTitleApi,titles.create);
router.put('/admin/titles/:id',requireAdmin,validateTitleApi,titles.update);
router.delete('/admin/titles/:id',requireAdmin,titles.remove);
module.exports=router;
