# PRD: Phase 4 — Async Processing (RabbitMQ, Notifications)

## Problem Statement

After Phases 1–3, the platform has search indexing, caching, real-time WebSockets, and rate limiting — but all event-driven side effects (notifying followers of a new chapter, syncing the search index, computing trending scores) are executed synchronously within the request lifecycle. This means a Writer publishing a chapter must wait for every follower's notification to be persisted and every search index update to complete before receiving a response. As the platform grows, this synchronous coupling creates latency spikes, risks cascading failures (if Meilisearch is temporarily down, chapter publishing fails), and makes it impossible to add new side effects without modifying core use cases.

## Solution

Introduce RabbitMQ as the message broker to decouple event producers (use cases) from event consumers (notification persistence, search indexing, trending computation). When a domain event occurs (chapter published, user followed, comment posted, story voted), the use case publishes a lightweight message to a RabbitMQ exchange. Independent consumer workers process these messages asynchronously, handling retries and failures without impacting the original request. A persistent Notification entity is introduced so users can view their notification history even when they were offline.

## User Stories

### Notification Delivery
1. As a Reader following a Writer, I want to receive a notification when they publish a new chapter, so that I never miss an update from my favorite authors.
2. As a Writer, I want to receive a notification when someone votes on my story, so that I feel reader engagement.
3. As a Writer, I want to receive a notification when someone comments on my chapter, so that I can read and respond to feedback.
4. As a User, I want to receive a notification when someone follows me, so that I know my audience is growing.
5. As a User, I want to receive a notification when someone replies to my comment, so that I can continue the conversation.
6. As a User, I want to view all my notifications in a paginated list, so that I can catch up on what I missed.
7. As a User, I want to mark a notification as read, so that I can track which ones I've already seen.
8. As a User, I want to mark all notifications as read at once, so that I can clear my notification tray quickly.
9. As a User, I want to see an unread notification count, so that I know at a glance if there's something new.
10. As a User, I want notifications to be delivered both via WebSocket (if I'm online) and persisted to the database (if I'm offline), so that I never lose an alert.

### Async Search Indexing
11. As a Writer, I want my chapter publish request to complete instantly, so that I'm not blocked while the search index updates.
12. As a platform operator, I want search index updates to retry automatically if Meilisearch is temporarily unavailable, so that the index stays consistent without manual intervention.

### Async Trending Computation
13. As a Reader, I want the trending stories list to reflect recent activity (votes, views, comments), so that I can discover what's popular right now.
14. As a platform operator, I want trending score computation to happen asynchronously, so that it doesn't add latency to read/write endpoints.

## Implementation Decisions

### RabbitMQ Topology

RabbitMQ runs as a Docker Compose service (with the management plugin for a monitoring dashboard at port 15672).

Three topic exchanges, each with dedicated queues:

1. **`notifications` exchange** (topic)
   - Queue `notification.new-chapter` bound with routing key `notification.chapter.published`
   - Queue `notification.new-vote` bound with routing key `notification.story.voted`
   - Queue `notification.new-comment` bound with routing key `notification.chapter.commented`
   - Queue `notification.new-follower` bound with routing key `notification.user.followed`
   - Queue `notification.comment-reply` bound with routing key `notification.comment.replied`

2. **`search-indexing` exchange** (topic)
   - Queue `search.story-sync` bound with routing key `search.story.*`
   - Handles `search.story.created`, `search.story.updated`, `search.story.deleted`

3. **`analytics` exchange** (topic)
   - Queue `analytics.trending` bound with routing key `analytics.event.*`
   - Consumes view events, vote events, and comment events to compute trending scores

### Message Payload Shape

All messages follow a consistent envelope:

```typescript
// Encodes the message contract decision (from prototype)
interface DomainEvent<T> {
  eventType: string;       // e.g., "chapter.published"
  timestamp: string;       // ISO 8601
  payload: T;              // Event-specific data
  metadata: {
    correlationId: string; // For distributed tracing
    producerId: string;    // Which use case emitted this
  };
}

// Example: chapter.published payload
interface ChapterPublishedPayload {
  storyId: string;
  chapterId: string;
  authorId: string;
  chapterTitle: string;
  storyTitle: string;
}
```

### Notification Domain Model

A new `Notification` entity is added to the domain:

```typescript
// Schema decision (from prototype)
notifications: {
  id: uuid PK,
  user_id: uuid FK→users,       // The recipient
  type: enum('NEW_CHAPTER', 'NEW_VOTE', 'NEW_COMMENT', 'NEW_FOLLOWER', 'COMMENT_REPLY'),
  title: varchar,                // e.g., "New chapter in 'The Lost Kingdom'"
  body: text,                    // e.g., "Chapter 12: The Final Battle is now available"
  reference_id: uuid,            // Points to the relevant entity (storyId, commentId, userId)
  reference_type: varchar,       // 'story', 'chapter', 'comment', 'user'
  is_read: boolean DEFAULT false,
  created_at: timestamp
}
```

### Consumer Architecture

Each consumer is a NestJS injectable service decorated with `@RabbitSubscribe()` (from `@golevelup/nestjs-rabbitmq`).

- **NotificationConsumer**: Receives events from the `notifications` exchange. For each event:
  1. Determines the recipient(s) (e.g., for `chapter.published`, query all followers of the author).
  2. Creates Notification records in the database (bulk insert for efficiency).
  3. For each recipient who is currently connected via WebSocket, pushes a real-time event through the WebSocket Gateway.

- **SearchIndexConsumer**: Receives events from the `search-indexing` exchange. Calls the Meilisearch client to add, update, or remove the story from the search index. Retries on failure with exponential backoff.

- **TrendingConsumer**: Receives events from the `analytics` exchange. Maintains a Redis sorted set (`trending:scores`) where each story's score is incremented based on weighted events (vote = 3 points, view = 1 point, comment = 2 points). The trending endpoint reads from this sorted set.

### Decoupling Phase 3 Synchronous Calls

The Phase 3 synchronous Meilisearch calls in Story use cases are replaced with message publishing:
- `create-story.use-case.ts`: Instead of calling Meilisearch directly, publishes `search.story.created`.
- `update-story.use-case.ts`: Publishes `search.story.updated`.
- `delete-story.use-case.ts`: Publishes `search.story.deleted`.

Similarly, vote and view tracking use cases publish to `analytics.event.*` instead of updating trending scores inline.

### Error Handling and Dead-Letter Queues

- Each queue has a dead-letter exchange (DLX) configured. Messages that fail after 3 retry attempts are routed to a `*.dlq` dead-letter queue for manual inspection.
- Retry strategy: Exponential backoff (1s, 4s, 16s) using message TTL and re-queuing.
- The dead-letter queue can be monitored via the RabbitMQ management dashboard.

### API Contract (Notifications)

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/notification` | Yes | Any | List notifications (paginated, newest first) |
| GET | `/notification/unread-count` | Yes | Any | Get unread count |
| PATCH | `/notification/:id/read` | Yes | Owner | Mark one as read |
| PATCH | `/notification/read-all` | Yes | Any | Mark all as read |

### Docker Compose Updates

New service added:
- `rabbitmq` (port 5672 AMQP, port 15672 management UI)
  - Image: `rabbitmq:3-management`
  - Default credentials for development: `guest:guest`

## Testing Decisions

A good test for async processing verifies that messages are published with the correct payload and that consumers produce the correct side effects, without requiring a live RabbitMQ instance for unit tests.

### Message Publishing Tests
- Unit test each use case to verify it publishes the correct event type and payload shape to the correct exchange. Mock the RabbitMQ client.
- Prior art: The existing use-case test pattern (mock repositories, assert behavior) extends naturally to mocking the message publisher.

### Consumer Tests
- Unit test each consumer in isolation by feeding it a message payload and mocking the downstream services (repository, Meilisearch client, WebSocket gateway).
- Verify that the `NotificationConsumer` creates the correct number of Notification records for the correct recipients.
- Verify that the `SearchIndexConsumer` calls the correct Meilisearch method (addDocuments, updateDocuments, deleteDocument).
- Verify that the `TrendingConsumer` increments Redis sorted set scores with the correct weights.

### Integration Tests
- Spin up a test RabbitMQ instance (via Docker or testcontainers). Publish a message and verify that the consumer processes it end-to-end.
- Verify dead-letter routing by publishing a message that triggers a processing error.

### E2E Tests
- Publish a chapter, then poll `GET /notification` for a follower and verify the notification appears.
- Verify `GET /notification/unread-count` returns accurate counts.
- Verify `PATCH /notification/read-all` sets all `is_read` to true.

## Out of Scope

- Email or SMS notification delivery (platform is API + WebSocket only).
- User notification preferences (e.g., muting specific authors or event types).
- Notification grouping or batching (e.g., "Author X published 3 new chapters" collapsed into one).
- Event sourcing or CQRS patterns (the system uses simple domain events, not a full event store).
- Saga/orchestration patterns for cross-service transactions.
- Scheduled/cron-based trending recomputation (trending is event-driven via the analytics consumer).
- RabbitMQ clustering or high-availability configuration.

## Further Notes

- The `@golevelup/nestjs-rabbitmq` package provides a declarative, decorator-based approach to RabbitMQ that fits naturally with NestJS's dependency injection. It supports automatic connection recovery and channel management.
- The correlation ID in the message envelope enables distributed tracing across the async pipeline. Logging should include the correlation ID so that a single user action can be traced from the HTTP request through message publishing, consumption, and WebSocket delivery.
- The trending score formula (vote=3, view=1, comment=2) is a starting point. The weights can be tuned without changing architecture — only the TrendingConsumer's scoring logic needs updating.
- Dead-letter queue monitoring is critical for production. The RabbitMQ management UI provides visibility, but in a real deployment, alerts should fire when DLQ depth exceeds a threshold.
