# MongoDB and Mongoose query examples

Use the following in `mongosh` after selecting the `screenshelf` database, or adapt the Mongoose examples in a Node.js script.

```javascript
db.titles.find({ type: "movie" })
db.titles.find({ type: "tv" })
db.titles.find({ genres: "Drama" })
db.titles.find({ featured: true })
db.titles.find({ trending: true })
db.titles.find({ title: /witcher/i })
db.titles.find({ $or: [{ title: /action/i }, { genres: /action/i }] })
db.titles.find({ type: "movie", genres: "Action" })
db.titles.find({ type: "movie" }).sort({ releaseYear: -1 })
db.titles.findOne({ _id: ObjectId("665000000000000000000010") })
db.watchlists.find({ user: ObjectId("665000000000000000000001") }).toArray()
db.titles.insertOne({ title: "Sample Film", slug: "sample-film", type: "movie", description: "A sufficiently detailed description.", releaseYear: 2024, genres: ["Drama"], durationMinutes: 100, posterPath: "/images/sample.jpg" })
db.titles.updateOne({ slug: "sample-film" }, { $set: { trending: true } })
db.titles.deleteOne({ slug: "sample-film" })
db.titles.countDocuments({ type: "movie" })
db.titles.countDocuments({ type: "tv" })
```

Mongoose equivalents:

```javascript
const movies = await Title.find({ type: 'movie' });
const shows = await Title.find({ type: 'tv' });
const drama = await Title.find({ genres: 'Drama' });
const featured = await Title.find({ featured: true });
const trending = await Title.find({ trending: true });
const matches = await Title.find({ title: { $regex: 'witcher', $options: 'i' } });
const titleOrGenre = await Title.find({ $or: [{ title: { $regex: 'action', $options: 'i' } }, { genres: { $regex: 'action', $options: 'i' } }] });
const actionMovies = await Title.find({ type: 'movie', genres: 'Action' });
const newestFirst = await Title.find({ type: 'movie' }).sort({ releaseYear: -1 });
const oneTitle = await Title.findById(id);
const saved = await Watchlist.find({ user: userId }).populate('title');
const created = await Title.create(validTitleObject);
const updated = await Title.findByIdAndUpdate(id, { $set: changes }, { new: true, runValidators: true });
await Watchlist.deleteMany({ title: id });
await Title.findByIdAndDelete(id);
const [movieCount, showCount] = await Promise.all([Title.countDocuments({ type: 'movie' }), Title.countDocuments({ type: 'tv' })]);
```

In Compass, open the collection, enter a MongoDB filter in **Filter**, enter sort JSON in **Options → Sort**, and use **Aggregations** or the collection document count to verify counts. For a watchlist ownership query, filter by the logged-in user's actual ObjectId; never copy an example ObjectId as if it were a real account. Capture genuine Compass screenshots only after connecting your own database.
