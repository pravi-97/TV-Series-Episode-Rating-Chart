# Plotline

Explore TMDB episode ratings and TV shows in its weekly trending feed.

## Local setup

1. Install dependencies with `npm ci`.
2. Run `npm run dev` and open the URL printed by Vite.

`npm run build` builds the frontend. `npm run preview` serves that build locally. Both the local app and the deployed frontend use the API Gateway URL in `src/series.js` for search, episode ratings, and trending.

## Enable trending in the existing Lambda

Add `server/trending.mjs` to the Lambda bundle alongside its current handler and add this import to the handler file:

```js
import { trendingResponse } from './trending.mjs';
```

Insert this branch at the start of the handler's `try` block, before the existing `search` branch:

```js
if (param1 === 'trending') {
    return trendingResponse(headers, API_KEY);
}
```

Deploy the updated Lambda to the existing API Gateway integration. `GET /prod?param1=trending` returns `{ shows, stale }`. The handler passes the existing `API_KEY` authorization value to TMDB, keeps the weekly trending list in memory per warm Lambda instance for an hour, and serves that list with `stale: true` if a refresh fails. The homepage uses local featured picks when the feed is unavailable.

The homepage carousel shows every valid item returned by the trending API and advances every two seconds. Using the arrows or slide dots lets autoplay continue. Hovering over a show description or interacting with the episode chart pauses rotation. The carousel starts paused for visitors who prefer reduced motion.

[TMDB weekly TV trending endpoint](https://developer.themoviedb.org/reference/trending-tv)

## Recent series premieres

Discover shares the carousel’s weekly trending feed and shows up to three series that premiered in the past 90 days, newest first.
