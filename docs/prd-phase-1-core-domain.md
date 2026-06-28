# PRD: Phase 1 — Core Domain (User, Story, Chapter, Auth, RBAC)

## Problem Statement

The current API is a library management system with Book, Member, and BorrowRecord entities that model a physical book lending workflow. This domain model cannot support a serialized fiction platform where users create accounts, write multi-chapter stories, and read content from other authors. There is no authentication, no authorization, no concept of user-generated content, and no support for the reader/writer dynamic that defines platforms like Wattpad.

## Solution

Replace the library domain with a serialized fiction domain. Introduce User accounts with secure JWT-based authentication, Role-Based Access Control (Reader, Writer, Admin), Story and Chapter entities for content creation, Genre tagging for discoverability, and a Follow system for social connections between users. The existing DDD architecture (Domain → Application → Infrastructure layers) and Drizzle ORM will be preserved. The old library entities, use cases, repositories, and controllers will be removed and replaced entirely.

## User Stories

1. As a new visitor, I want to register an account with a username, email, and password, so that I can access the platform.
2. As a registered user, I want to log in with my email and password, so that I receive an access token to make authenticated requests.
3. As an authenticated user, I want my access token to expire after 15 minutes and be silently refreshed using a refresh token, so that my session feels seamless without compromising security.
4. As an authenticated user, I want to log out, so that my refresh token is invalidated and no one can impersonate my session.
5. As an authenticated user, I want to view my own profile, so that I can see my display name, bio, avatar, and role.
6. As an authenticated user, I want to update my display name, bio, and avatar URL, so that I can personalize my public presence.
7. As a Reader, I want to browse a paginated list of stories, so that I can discover content to read.
8. As a Reader, I want to filter stories by genre, status (ongoing/completed), and language, so that I can find exactly what interests me.
9. As a Reader, I want to view a story's detail page including its title, description, cover, author info, genres, and chapter list, so that I can decide whether to start reading.
10. As a Reader, I want to read individual chapters of a story in order, so that I can consume serialized fiction.
11. As a Reader, I want to follow another user, so that I can stay updated on their new stories.
12. As a Reader, I want to unfollow a user, so that I can curate who I follow.
13. As a Reader, I want to see how many followers and following counts a user has, so that I can gauge their popularity.
14. As a Writer, I want to create a new story with a title, description, and genre tags, so that I can start publishing my fiction.
15. As a Writer, I want to set my story's status to Draft, Ongoing, or Completed, so that readers know the publication state.
16. As a Writer, I want to add chapters to my story with a title and rich text content, so that I can serialize my narrative.
17. As a Writer, I want chapters to have Draft and Published statuses, so that I can prepare content before making it public.
18. As a Writer, I want the system to auto-compute word count for each chapter, so that readers can estimate reading time.
19. As a Writer, I want to edit my existing chapters, so that I can fix typos or improve content after publishing.
20. As a Writer, I want to update my story's metadata (title, description, cover URL, genres), so that I can refine how it appears in listings.
21. As a Writer, I want to delete my own story, so that I can remove content I no longer want published.
22. As an Admin, I want to delete any story on the platform, so that I can moderate content that violates guidelines.
23. As an unauthenticated visitor, I want to browse stories and read chapters without logging in, so that I can sample content before committing to an account.
24. As a developer, I want all API endpoints documented via Swagger/OpenAPI, so that frontend teams can integrate easily.

## Implementation Decisions

### Domain Model Replacement

The existing `Book`, `Member`, and `BorrowRecord` entities will be deleted entirely. The new domain is organized into two bounded contexts:
- **User Context** (`domain/user/`): `User` entity with role enum (READER, WRITER, ADMIN) and `Follow` entity representing directed social connections.
- **Story Context** (`domain/story/`): `Story` entity with lifecycle status (DRAFT → ONGOING → COMPLETED), `Chapter` entity with sequential ordering and auto-computed word count, and `Genre` entity with a many-to-many join to Story.

### Authentication Architecture

- **Access Token**: JWT signed with HS256, 15-minute expiry, contains `userId` and `role` in payload.
- **Refresh Token**: Opaque UUID stored in Redis with a 7-day TTL, keyed by `refresh:<userId>:<tokenId>`.
- **Token Rotation**: On refresh, the old refresh token is invalidated and a new pair is issued. This prevents replay attacks.
- **Password Storage**: bcrypt with salt rounds of 12.

### Authorization (RBAC)

Three roles with hierarchical permissions:
- **Reader**: Browse stories, read chapters, follow users, manage own profile.
- **Writer**: All Reader permissions + create/edit/delete own stories and chapters.
- **Admin**: All Writer permissions + delete any story, moderate content.

Implemented via a custom `@Roles()` decorator and a `RolesGuard` that reads the role from the JWT payload.

### Database Schema

The Drizzle schema will define the following PostgreSQL tables:

```typescript
// Core shape (not a working demo — encodes the schema decision)
users: { id: uuid PK, username: varchar UNIQUE, email: varchar UNIQUE, password_hash: varchar, display_name: varchar, bio: text, avatar_url: varchar, role: enum('READER','WRITER','ADMIN'), created_at: timestamp, updated_at: timestamp }
stories: { id: uuid PK, title: varchar, description: text, cover_url: varchar, author_id: uuid FK→users, status: enum('DRAFT','ONGOING','COMPLETED'), language: varchar, is_mature: boolean, view_count: integer, vote_count: integer, created_at: timestamp, updated_at: timestamp }
chapters: { id: uuid PK, story_id: uuid FK→stories, title: varchar, content: text, order_index: integer, word_count: integer, status: enum('DRAFT','PUBLISHED'), published_at: timestamp, created_at: timestamp, updated_at: timestamp }
genres: { id: serial PK, name: varchar UNIQUE, slug: varchar UNIQUE }
story_genres: { story_id: uuid FK→stories, genre_id: integer FK→genres, PK(story_id, genre_id) }
follows: { follower_id: uuid FK→users, following_id: uuid FK→users, created_at: timestamp, PK(follower_id, following_id), CHECK(follower_id != following_id) }
```

Primary keys use UUIDs (via `gen_random_uuid()`) for all user-facing entities.

### API Contract

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| POST | `/auth/register` | No | — | Create account |
| POST | `/auth/login` | No | — | Get tokens |
| POST | `/auth/refresh` | No | — | Rotate tokens |
| POST | `/auth/logout` | Yes | Any | Invalidate refresh |
| GET | `/user/:id` | No | — | Public profile |
| PATCH | `/user/me` | Yes | Any | Update own profile |
| POST | `/user/:id/follow` | Yes | Any | Toggle follow |
| GET | `/story` | No | — | List stories (paginated) |
| POST | `/story` | Yes | Writer+ | Create story |
| GET | `/story/:id` | No | — | Story detail |
| PATCH | `/story/:id` | Yes | Writer+ (owner) | Update story |
| DELETE | `/story/:id` | Yes | Writer+ (owner) or Admin | Delete story |
| GET | `/story/:id/chapter` | No | — | List chapters |
| POST | `/story/:id/chapter` | Yes | Writer+ (owner) | Add chapter |
| GET | `/story/:id/chapter/:chapterId` | No | — | Read chapter |
| PATCH | `/story/:id/chapter/:chapterId` | Yes | Writer+ (owner) | Edit chapter |
| POST | `/story/:id/chapter/:chapterId/publish` | Yes | Writer+ (owner) | Publish chapter |

### Architectural Seams (DDD Layers)

The existing layered architecture is preserved:
- **Domain Layer**: Pure TypeScript classes with no framework imports. Business invariants enforced here.
- **Application Layer**: Use cases depend on port interfaces (repository contracts). No direct Drizzle/NestJS imports.
- **Infrastructure Layer**: NestJS controllers, Drizzle repository implementations, JWT/bcrypt service implementations, guards, and decorators.

Dependency injection binds ports to implementations via NestJS module providers using string tokens (e.g., `'IUserRepository'`).

## Testing Decisions

A good test for this project verifies externally observable behavior through the established architectural seams, not internal wiring.

### Domain Entity Tests
- Test `User`, `Story`, `Chapter`, `Follow` business rules in isolation (no mocks needed — pure logic).
- Example: `Member.canBorrow()` tests already exist as prior art; the same pattern applies to `Story.canPublish()`, `Chapter.computeWordCount()`, `User.canFollow()`.

### Use Case Tests
- Test each use case by mocking the port interfaces (repository, token service, hash service).
- Verify correct orchestration: "given these repository responses, the use case should return/throw X."
- Prior art: the existing `book.service.spec.ts` and `member.service.spec.ts` test patterns.

### E2E / Controller Tests
- Test the full HTTP request/response cycle through NestJS's testing module with a real (in-memory or test) database.
- Verify status codes, response shapes, auth guard behavior, and role restrictions.
- Prior art: the existing `app.e2e-spec.ts`.

## Out of Scope

- Social features (Comments, Votes, ReadingLists, ReadingProgress) — deferred to Phase 2.
- Search, caching, real-time, rate limiting, file uploads — deferred to Phase 3.
- Async processing, RabbitMQ, notifications — deferred to Phase 4.
- Frontend/client application.
- Email verification or password reset flows.
- Story cover image upload (only URL for now; actual upload in Phase 3).
- Soft-delete implementation details (may use a `deleted_at` column or hard delete depending on Phase 2 needs).

## Further Notes

- The migration from the old library schema to the new Wattpad schema is destructive. A new Drizzle migration will drop the old tables and create new ones. No data migration is needed since the old seed data is irrelevant.
- Genre seed data should be included in the migration/seed script (e.g., Fantasy, Romance, Sci-Fi, Mystery, Horror, Fanfiction, Poetry, Short Story, Adventure, Humor).
- The `view_count` on Story and Chapter is a denormalized counter. In Phase 3, this will be moved to Redis for atomic increments, but for Phase 1 it will be a simple database UPDATE.
