# PRD: Phase 2 — Social Features (Comments, Votes, ReadingList, ReadingProgress)

## Problem Statement

After Phase 1, the platform supports account creation, story publishing, and content consumption, but lacks the social engagement layer that makes Wattpad addictive. Readers cannot react to what they read (no voting/liking), cannot discuss chapters with other readers (no comments), cannot save stories for later (no reading lists), and lose their place when returning to a story (no reading progress tracking). Without these features, the platform is a content repository rather than a community.

## Solution

Add four social domain concepts that transform passive reading into active engagement:
1. **Comments** — Threaded, chapter-level discussions where readers can leave feedback and reply to each other.
2. **Votes** — A one-per-user-per-story upvote system (Wattpad's "star") that signals quality and drives trending rankings.
3. **Reading Lists** — User-curated, named collections of stories (public or private) that allow readers to organize their library.
4. **Reading Progress** — Automatic tracking of the last chapter a reader accessed per story, enabling seamless "continue reading" functionality.

## User Stories

1. As a Reader, I want to leave a comment on a chapter, so that I can share my reaction with the author and other readers.
2. As a Reader, I want to reply to another reader's comment, so that I can have threaded discussions about the chapter.
3. As a Reader, I want to edit my own comment, so that I can fix typos or refine my thoughts.
4. As a Reader, I want to delete my own comment, so that I can remove something I no longer want visible.
5. As an Admin, I want to delete any comment, so that I can moderate inappropriate content.
6. As a Reader, I want to see all comments on a chapter in a paginated, threaded view, so that I can follow the discussion flow.
7. As a Reader, I want to vote (star) a story once, so that I can signal that I enjoyed it.
8. As a Reader, I want to remove my vote from a story, so that I can change my mind.
9. As a Reader, I want to see the total vote count on a story, so that I can gauge its popularity.
10. As a Reader, I want to see whether I have already voted on a story, so that the UI can reflect my state.
11. As a Reader, I want to create a named reading list (e.g., "Favorites", "To Read Later"), so that I can organize stories.
12. As a Reader, I want to add a story to one of my reading lists, so that I can save it for later.
13. As a Reader, I want to remove a story from a reading list, so that I can curate my collection.
14. As a Reader, I want to make a reading list public or private, so that I can control who sees my collections.
15. As a Reader, I want to view another user's public reading lists, so that I can discover stories through curation.
16. As a Reader, I want the system to automatically track which chapter I last read in a story, so that I can resume where I left off.
17. As a Reader, I want to see a "Continue Reading" indicator on stories I've started, so that I know my progress.
18. As a Writer, I want to see the comment count per chapter, so that I know which chapters sparked the most discussion.
19. As a Writer, I want to see the total vote count on my story, so that I can track reader appreciation over time.
20. As a Writer, I want to see how many users have my story in their reading lists, so that I can understand its reach.

## Implementation Decisions

### Comment Domain Model

- Comments belong to a specific Chapter (not a Story directly). This matches Wattpad's model where discussion happens at the chapter level.
- Comments support one level of nesting via a nullable `parentId` field. A reply's `parentId` points to a top-level comment. Replies to replies are flattened under the same parent (no deep nesting).
- Comments are ordered by `createdAt` ascending within a chapter.
- Pagination uses cursor-based pagination (keyed on `createdAt` + `id`) to handle high-volume comment threads efficiently.

### Vote Domain Model

- A Vote is a unique `(storyId, userId)` pair — one vote per user per story.
- Voting is idempotent: POST to vote, DELETE to unvote. A second POST does nothing.
- The `vote_count` on the Story entity is a denormalized counter, incremented/decremented via a database transaction alongside the Vote insert/delete.

### Reading List Domain Model

- A ReadingList is owned by a User and has a name, optional description, and a visibility flag (`isPublic`).
- Stories are added to a ReadingList via a join table `reading_list_stories(reading_list_id, story_id)`.
- A story can appear in multiple reading lists, and a reading list can contain multiple stories.

### Reading Progress Domain Model

- ReadingProgress is a unique `(userId, storyId)` pair that tracks the `lastChapterId` and `lastReadAt` timestamp.
- Progress is updated automatically when a user opens a chapter via the "get chapter" endpoint (no explicit user action required).
- The upsert pattern (INSERT ON CONFLICT UPDATE) ensures atomic updates.

### Database Schema Additions

```typescript
// Core shape (encodes schema decisions from design)
comments: { id: uuid PK, chapter_id: uuid FK→chapters, user_id: uuid FK→users, content: text, parent_id: uuid FK→comments NULLABLE, created_at: timestamp, updated_at: timestamp }
votes: { id: uuid PK, story_id: uuid FK→stories, user_id: uuid FK→users, created_at: timestamp, UNIQUE(story_id, user_id) }
reading_lists: { id: uuid PK, user_id: uuid FK→users, name: varchar, description: text NULLABLE, is_public: boolean DEFAULT true, created_at: timestamp }
reading_list_stories: { reading_list_id: uuid FK→reading_lists, story_id: uuid FK→stories, added_at: timestamp, PK(reading_list_id, story_id) }
reading_progress: { id: uuid PK, user_id: uuid FK→users, story_id: uuid FK→stories, last_chapter_id: uuid FK→chapters, last_read_at: timestamp, UNIQUE(user_id, story_id) }
```

### API Contract

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/story/:storyId/chapter/:chapterId/comment` | No | — | List comments (paginated, threaded) |
| POST | `/story/:storyId/chapter/:chapterId/comment` | Yes | Any | Add comment |
| PATCH | `/comment/:id` | Yes | Owner | Edit comment |
| DELETE | `/comment/:id` | Yes | Owner or Admin | Delete comment |
| POST | `/story/:id/vote` | Yes | Any | Vote for story |
| DELETE | `/story/:id/vote` | Yes | Any | Remove vote |
| GET | `/reading-list` | Yes | Any | List own reading lists |
| POST | `/reading-list` | Yes | Any | Create reading list |
| PATCH | `/reading-list/:id` | Yes | Owner | Update reading list |
| DELETE | `/reading-list/:id` | Yes | Owner | Delete reading list |
| POST | `/reading-list/:id/story/:storyId` | Yes | Owner | Add story to list |
| DELETE | `/reading-list/:id/story/:storyId` | Yes | Owner | Remove story from list |
| GET | `/user/:id/reading-list` | No | — | View user's public lists |
| GET | `/reading-progress` | Yes | Any | List all in-progress stories |
| GET | `/reading-progress/:storyId` | Yes | Any | Get progress for a story |

### Interaction with Phase 1 Entities

- The "get chapter" use case from Phase 1 will be extended to automatically upsert ReadingProgress.
- The Story entity gains a relationship to Votes and a denormalized `voteCount`.
- Chapter entity gains a relationship to Comments.

## Testing Decisions

A good test verifies externally observable behavior. For social features, this means testing through the use-case seam (mocking repositories) and through the HTTP controller seam (E2E).

### Domain Entity Tests
- `Comment`: Test that replies must reference an existing parent, content cannot be empty.
- `Vote`: Test uniqueness constraint logic, idempotent behavior.
- `ReadingList`: Test visibility rules, story add/remove.
- `ReadingProgress`: Test upsert semantics.

### Use Case Tests
- Comment CRUD: Verify ownership checks, admin override for deletion, threaded query shape.
- Vote toggle: Verify counter increment/decrement logic, idempotency.
- ReadingList management: Verify authorization (only owner can modify), public vs. private visibility.
- ReadingProgress: Verify auto-update on chapter read, correct "continue reading" data.

### E2E Tests
- Full HTTP lifecycle for each endpoint: create, read, update, delete.
- Verify that unauthorized users cannot modify others' comments/lists.
- Verify that vote count is accurate after multiple vote/unvote cycles.

## Out of Scope

- Real-time comment updates via WebSocket (deferred to Phase 3).
- Notification when someone comments on your story or replies to your comment (deferred to Phase 4).
- Comment reporting/flagging system.
- Rich text or inline comments (comments are plain text for now).
- Vote analytics or vote-over-time charts.
- Smart recommendations based on reading history.

## Further Notes

- The `vote_count` denormalization on Story introduces a consistency concern. For Phase 2, a database transaction wrapping the Vote insert + Story counter update is sufficient. In Phase 3, this counter will be moved to Redis for atomic operations at scale.
- Comment pagination should use cursor-based pagination from day one to avoid the performance cliff of OFFSET-based pagination on large threads.
- ReadingProgress updates should be fire-and-forget from the reader's perspective — the chapter content is returned immediately, and progress is updated asynchronously within the same request (no separate API call needed).
