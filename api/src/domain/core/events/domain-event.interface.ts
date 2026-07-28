export interface DomainEvent<T> {
  eventType: string;       // e.g. "chapter.published", "story.voted"
  timestamp: string;       // ISO 8601 string
  payload: T;              // Specific typed payload
  metadata: {
    correlationId: string; // UUID for tracing
    producerId: string;    // E.g., "PublishChapterUseCase"
  };
}
