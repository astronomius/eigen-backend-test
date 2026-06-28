# PRD: Phase 3 — Infrastructure (Search, Caching, Real-time, Rate Limiting, File Upload)

## Problem Statement

After Phases 1 and 2, the platform has a functional domain with stories, chapters, social features, and auth. However, it lacks the infrastructure needed to operate at scale and deliver a premium user experience. Stories are hard to discover without full-text search. Every database query hits PostgreSQL directly with no caching layer, meaning popular stories create hot-path bottlenecks. Users get no real-time feedback when new chapters drop or when someone interacts with their content. The API is unprotected against abuse (no rate limiting). And media uploads (story covers, user avatars) require pasting external URLs instead of uploading files directly.

## Solution

Introduce five infrastructure capabilities that make the platform production-grade:
1. **Meilisearch** — Instant, typo-tolerant full-text search for stories by title, author, genre, and description.
2. **Redis Caching** — Cache frequently accessed data (hot stories, trending lists, user profiles) to reduce database load.
3. **WebSocket Gateway** — Push real-time notifications to connected clients when events occur (new chapters, comments, follows, votes).
4. **Custom Rate Limiter** — A points-based, sliding-window rate limiter backed by Redis that protects every API endpoint.
5. **MinIO File Storage** — S3-compatible object storage for uploading and serving story covers and user avatars.

## User Stories

### Search
1. As a Reader, I want to search for stories by typing keywords, so that I can find stories by title, author name, or description.
2. As a Reader, I want search results to tolerate typos, so that I don't get zero results for minor spelling mistakes.
3. As a Reader, I want to filter search results by genre, so that I can narrow down to my preferred category.
4. As a Reader, I want search results to appear instantly (under 50ms), so that the experience feels responsive.
5. As a Writer, I want my newly published story to appear in search results within seconds, so that readers can discover it immediately.

### Caching
6. As a Reader, I want popular story pages to load instantly, so that I'm not waiting for database queries on viral content.
7. As a platform operator, I want trending story lists to be served from cache, so that the database isn't overwhelmed by repeated aggregation queries.
8. As a Reader, I want to see accurate data even when caching is active, so that stale vote counts or chapter lists don't mislead me.

### Real-time
9. As a Reader following a Writer, I want to receive a real-time notification when they publish a new chapter, so that I can read it immediately.
10. As a Reader, I want to see new comments appear on a chapter I'm currently reading without refreshing, so that the discussion feels alive.
11. As a Writer, I want to receive a real-time notification when someone votes on my story, so that I feel the engagement.
12. As a User, I want to receive a real-time notification when someone follows me, so that I know my audience is growing.

### Rate Limiting
13. As a platform operator, I want to limit authentication endpoints to 5 requests per minute per IP, so that brute-force attacks are mitigated.
14. As a platform operator, I want to limit read endpoints to 100 requests per minute per user, so that scraping is discouraged.
15. As a platform operator, I want to limit write endpoints to 30 requests per minute per user, so that spam content creation is prevented.
16. As a user, I want to receive a clear `429 Too Many Requests` response with a `Retry-After` header when I'm rate limited, so that I know when to retry.

### File Upload
17. As a Writer, I want to upload a cover image for my story, so that it looks professional in listings.
18. As a User, I want to upload an avatar image, so that my profile has a personal touch.
19. As a User, I want uploaded images to be served via a public URL, so that they load quickly in any client.
20. As a platform operator, I want to restrict uploads to image formats (JPEG, PNG, WebP) under 5MB, so that storage isn't abused.

## Implementation Decisions

### Meilisearch Integration

- Meilisearch runs as a Docker Compose service alongside PostgreSQL and Redis.
- A dedicated `MeilisearchModule` wraps the `meilisearch` npm client.
- Stories are indexed on create, update, and delete via a synchronous call from the Story use cases. In Phase 4, this will be decoupled via RabbitMQ.
- Search index schema: `id`, `title`, `description`, `authorName`, `genres[]`, `status`, `language`, `voteCount`, `viewCount`.
- Searchable attributes: `title`, `description`, `authorName`. Filterable attributes: `genres`, `status`, `language`. Sortable attributes: `voteCount`, `viewCount`, `createdAt`.
- API endpoint: `GET /search?q=<query>&genre=<genre>&sort=<field>&page=<n>&limit=<n>`

### Redis Caching Strategy

- Redis runs as a Docker Compose service. The same instance is shared with JWT refresh token storage, the rate limiter, and caching.
- Cache layers and TTLs:
  - **Story detail**: Keyed `story:<id>`, TTL 5 minutes. Invalidated on story update/delete.
  - **Trending stories list**: Keyed `trending:stories`, TTL 1 hour. Recomputed by a scheduled job or on-demand.
  - **User profile**: Keyed `user:<id>`, TTL 10 minutes. Invalidated on profile update.
- Cache-aside pattern: Check Redis first → if miss, query PostgreSQL → populate Redis → return.
- Write-through invalidation: On any mutation (update/delete), the corresponding cache key is explicitly deleted.

### WebSocket Gateway

- Implemented using NestJS `@WebSocketGateway()` with the `socket.io` adapter.
- Authentication: JWT token passed in the WebSocket handshake query parameter. Validated on connection; unauthorized connections are rejected.
- Event channels:
  - `new-chapter`: Emitted to all followers of the story's author when a chapter is published.
  - `new-comment`: Emitted to all users currently viewing the same chapter.
  - `new-vote`: Emitted to the story's author.
  - `new-follower`: Emitted to the followed user.
- Users are assigned to rooms based on their `userId` and any `chapterId` they are actively viewing.

### Custom Points-Based Rate Limiter

- Algorithm: Sliding window log, backed by Redis sorted sets.
- Each request consumes points from a user's budget. When the budget is exhausted, the request is rejected with `429`.
- Point budgets per endpoint tier:
  - **Auth tier** (login, register): 5 points/minute per IP
  - **Read tier** (GET endpoints): 100 points/minute per authenticated user (or per IP if unauthenticated)
  - **Write tier** (POST, PATCH, DELETE): 30 points/minute per authenticated user
- Implemented as a NestJS Guard with a custom `@RateLimit({ tier: 'read' })` decorator.
- Response headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `Retry-After`.
- Redis key pattern: `ratelimit:<tier>:<identifier>` with sorted set members being request timestamps.

### MinIO File Storage

- MinIO runs as a Docker Compose service, exposing an S3-compatible API.
- A `StorageModule` wraps the `@aws-sdk/client-s3` npm package configured to point at the local MinIO instance.
- Two buckets: `covers` (story cover images) and `avatars` (user profile pictures).
- Upload flow: Client sends `multipart/form-data` to `POST /upload/cover` or `POST /upload/avatar` → server validates file type and size → uploads to MinIO → returns the public URL.
- Validation: Only `image/jpeg`, `image/png`, `image/webp` MIME types. Max size 5MB.
- Serving: MinIO is configured with a public read policy on both buckets, so images are served directly via MinIO's HTTP endpoint.

### Docker Compose Updates

New services added to `docker-compose.yml`:
- `redis` (port 6379)
- `meilisearch` (port 7700)
- `minio` (port 9000 API, 9001 console)

RabbitMQ is not added until Phase 4.

## Testing Decisions

A good test for infrastructure features verifies that the integration contract is met, not the internal mechanics of the third-party service.

### Search Tests
- Integration test: Verify that creating a story results in it being findable via the search endpoint.
- Unit test: Verify that the Meilisearch service correctly transforms domain entities into index documents.

### Caching Tests
- Integration test: Verify that a cached story is returned without hitting the database on the second request (mock the repository to assert call count).
- Unit test: Verify cache invalidation logic — mutations must clear the relevant cache keys.

### WebSocket Tests
- Integration test: Connect a test client, authenticate, trigger a chapter publish event, verify the client receives the `new-chapter` message.
- Unit test: Verify that the gateway correctly determines which rooms to emit to.

### Rate Limiter Tests
- Unit test: Verify point consumption, budget exhaustion, and reset timing logic.
- E2E test: Send N+1 requests to a rate-limited endpoint and verify the last one returns `429` with correct headers.

### File Upload Tests
- Integration test: Upload a valid image, verify MinIO stores it, verify the returned URL is accessible.
- Unit test: Verify rejection of invalid MIME types and oversized files.

## Out of Scope

- RabbitMQ-based decoupling of search indexing (deferred to Phase 4 — currently synchronous).
- Push notifications to mobile devices (platform is API-only).
- CDN integration for serving uploaded images (MinIO serves directly for now).
- Image resizing, thumbnailing, or format conversion.
- Full-text search on chapter content (only story metadata is indexed).
- Rate limit customization per user role or subscription tier.
- WebSocket reconnection and offline message queuing.

## Further Notes

- The rate limiter uses Redis sorted sets with ZRANGEBYSCORE to implement the sliding window. This is more accurate than fixed-window counters and handles burst traffic better.
- Meilisearch's default ranking rules (words, typo, proximity, attribute, sort, exactness) are suitable for story search without customization.
- WebSocket connections should be limited to authenticated users only. Unauthenticated clients attempting to connect are disconnected immediately.
- MinIO's console UI (port 9001) is useful during development for inspecting uploaded files. It should be disabled or network-restricted in production.
