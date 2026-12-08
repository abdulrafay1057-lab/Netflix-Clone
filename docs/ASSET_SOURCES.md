# Poster and trailer sources

Poster files came with the starter project. Their original source credits and redistribution licenses were not supplied, so their provenance and public-repository permission remain unverified. Do not publish the poster files publicly until you obtain permission or replace them with licensed assets. The original instructor requirement photographs stay local and are excluded by `.gitignore`. Screen Shelf does not download or host video.

Trailer IDs below were checked against the linked official studio/distributor channel or its official title page on 2026-12-07. The title-specific trailer, season, and publisher are recorded so a new season trailer is not mistaken for an earlier season. `trailerVerified` means the reference and channel were checked; it does not mean the YouTube player was tested or that embedding is enabled. Milestone G tested the ten titles present in Atlas on 2026-12-08; playback observations for those records are listed below. The UI offers the official YouTube link if an embed is unavailable.

| Catalogue title | Video ID | Official channel / publisher | Reference checked | Player |
|---|---|---|---|---|
| Extraction 2 | `Y274jZs5s7s` | Netflix | [Netflix trailer](https://www.youtube.com/watch?v=Y274jZs5s7s) | Modal/fallback verified; playback unconfirmed |
| Damsel | `iM150ZWovZM` | Netflix | [Netflix official trailer](https://www.youtube.com/watch?v=iM150ZWovZM) | Modal/fallback verified; playback unconfirmed |
| Atlas | `Jokpt_LJpbw` | Netflix | [Netflix official trailer](https://www.youtube.com/watch?v=Jokpt_LJpbw) | Player loaded; controls and official video title shown; progress unconfirmed |
| Spectral | `rmC3ZhIHHi4` | Netflix | [Netflix official trailer](https://www.youtube.com/watch?v=rmC3ZhIHHi4) | Untested |
| Venom | `u9Mv98Gr5pY` | Sony Pictures Entertainment | [Sony Pictures trailer](https://www.youtube.com/watch?v=u9Mv98Gr5pY) | Modal/fallback verified; playback unconfirmed |
| Jumanji: Welcome to the Jungle | `2QKg5SZ_35I` | Sony Pictures | [Sony Pictures trailer](https://www.youtube.com/watch?v=2QKg5SZ_35I) | Modal/fallback verified; playback unconfirmed |
| Anaconda (2025) | `az8M5Mai0X4` | Sony Pictures | [Sony Pictures trailer](https://www.youtube.com/watch?v=az8M5Mai0X4) | Untested |
| Apex (2026) | `kgv8jf_8dm0` | Netflix | [Netflix trailer](https://www.youtube.com/watch?v=kgv8jf_8dm0) | Untested |
| Stranger Things | `PssKpzB0Ah0` | Netflix | [Netflix Season 5 official trailer](https://www.youtube.com/watch?v=PssKpzB0Ah0) | Modal/fallback verified; playback unconfirmed |
| Wednesday | `03u4xyj0TH4` | Netflix | [Netflix Season 2 official trailer](https://www.youtube.com/watch?v=03u4xyj0TH4) | Modal/fallback verified; playback unconfirmed |
| Breaking Bad | `XZ8daibM3AE` | Sony Pictures At Home UK | [Official Seasons 1–5 trailer](https://www.youtube.com/watch?v=XZ8daibM3AE) | Untested |
| Money Heist | `_InqQJRqGW4` | Netflix | [Netflix series trailer](https://www.youtube.com/watch?v=_InqQJRqGW4) | Untested |
| Dark | `M4GIS5WoIIw` | Netflix Germany | [Netflix Season 1 official trailer](https://www.youtube.com/watch?v=M4GIS5WoIIw) | Untested |
| Squid Game | `zgGTVaG2UiQ` | Netflix | [Netflix Season 3 official trailer](https://www.youtube.com/watch?v=zgGTVaG2UiQ) | Modal/fallback verified; playback unconfirmed |
| Peaky Blinders | `2nsT9uQPIrk` | BBC | [BBC Series 6 official trailer](https://www.youtube.com/watch?v=2nsT9uQPIrk) | Modal/fallback verified; playback unconfirmed |
| Better Call Saul | `Qz3u06eXf0E` | Breaking Bad & Beyond, official Sony Pictures Television channel | [Season 6 trailer](https://www.youtube.com/watch?v=Qz3u06eXf0E) | Untested |
| The Witcher | `ndl1W4ltcmg` | Netflix | [Netflix main trailer](https://www.youtube.com/watch?v=ndl1W4ltcmg) | Modal/fallback verified; playback unconfirmed |

**Milestone G.1 playback status:** none of the ten Atlas titles has playback confirmed by advancing player time. The earlier Atlas observation showed a player UI but did not establish playback. G.1 implements player state/error reporting, but the browser automation bridge and localhost listener were unavailable during the correction, so no live player result is claimed. See `docs/TESTING.md`.

The `Stranger Things` value was corrected from a video unrelated to that title to the official Season 5 trailer. No catalogue title was substituted. The [Breaking Bad & Beyond channel](https://www.youtube.com/channel/UCc0YbtMkRdhcqwhu3Oad-lw) identifies itself as official and includes Sony Pictures Television content; Sony's [Better Call Saul page](https://www.sonypictures.com/tv/bettercallsaul) confirms Sony Pictures Television produces the series. `Spectral` runtime is 107 minutes, matching the [Google Play storefront listing](https://play.google.com/store/movies/details/Spectral?hl=en-US&id=6D5381C077D6192FMV); other listings report 108 or 109 minutes, so sources disagree.

Poster identity cross-checks: [Apex (Netflix Tudum)](https://www.netflix.com/tudum/articles/apex-release-date-cast-news), [Anaconda (Sony Pictures)](https://www.sonypictures.com/movies/anaconda), [Jumanji: Welcome to the Jungle (Sony Pictures)](https://www.sonypictures.com/movies/jumanjiwelcometothejungle). The local Better Call Saul poster filename is normalized to `better_call_saul.jpg`.
