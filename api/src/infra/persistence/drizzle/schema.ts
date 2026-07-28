import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  serial,
  primaryKey,
  pgEnum,
  unique,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const roleEnum = pgEnum('role', ['READER', 'WRITER', 'ADMIN']);
export const storyStatusEnum = pgEnum('story_status', [
  'DRAFT',
  'ONGOING',
  'COMPLETED',
]);
export const chapterStatusEnum = pgEnum('chapter_status', [
  'DRAFT',
  'PUBLISHED',
]);
export const notificationTypeEnum = pgEnum('notification_type', [
  'NEW_CHAPTER',
  'NEW_VOTE',
  'NEW_COMMENT',
  'NEW_FOLLOWER',
  'COMMENT_REPLY',
]);

// Tables
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  username: varchar('username', { length: 255 }).unique().notNull(),
  email: varchar('email', { length: 255 }).unique().notNull(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  displayName: varchar('display_name', { length: 255 }),
  bio: text('bio'),
  avatarUrl: varchar('avatar_url', { length: 255 }),
  role: roleEnum('role').default('READER').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const stories = pgTable('stories', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  coverUrl: varchar('cover_url', { length: 255 }),
  authorId: uuid('author_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  status: storyStatusEnum('status').default('DRAFT').notNull(),
  language: varchar('language', { length: 50 }).default('en').notNull(),
  isMature: boolean('is_mature').default(false).notNull(),
  viewCount: integer('view_count').default(0).notNull(),
  voteCount: integer('vote_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const chapters = pgTable('chapters', {
  id: uuid('id').defaultRandom().primaryKey(),
  storyId: uuid('story_id')
    .references(() => stories.id, { onDelete: 'cascade' })
    .notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  content: text('content').notNull(),
  orderIndex: integer('order_index').notNull(),
  wordCount: integer('word_count').default(0).notNull(),
  viewCount: integer('view_count').default(0).notNull(),
  status: chapterStatusEnum('status').default('DRAFT').notNull(),
  publishedAt: timestamp('published_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const genres = pgTable('genres', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).unique().notNull(),
  slug: varchar('slug', { length: 255 }).unique().notNull(),
});

export const storyGenres = pgTable(
  'story_genres',
  {
    storyId: uuid('story_id')
      .references(() => stories.id, { onDelete: 'cascade' })
      .notNull(),
    genreId: integer('genre_id')
      .references(() => genres.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.storyId, t.genreId] }),
  }),
);

export const follows = pgTable(
  'follows',
  {
    followerId: uuid('follower_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    followingId: uuid('following_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.followerId, t.followingId] }),
  }),
);

// Phase 2 Social Feature Tables
export const comments = pgTable('comments', {
  id: uuid('id').defaultRandom().primaryKey(),
  chapterId: uuid('chapter_id')
    .references(() => chapters.id, { onDelete: 'cascade' })
    .notNull(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  content: text('content').notNull(),
  parentId: uuid('parent_id').references((): any => comments.id, {
    onDelete: 'cascade',
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const votes = pgTable(
  'votes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    storyId: uuid('story_id')
      .references(() => stories.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => ({
    storyUserUnique: unique('votes_story_user_unique').on(t.storyId, t.userId),
  }),
);

export const readingLists = pgTable('reading_lists', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  isPublic: boolean('is_public').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const readingListStories = pgTable(
  'reading_list_stories',
  {
    readingListId: uuid('reading_list_id')
      .references(() => readingLists.id, { onDelete: 'cascade' })
      .notNull(),
    storyId: uuid('story_id')
      .references(() => stories.id, { onDelete: 'cascade' })
      .notNull(),
    addedAt: timestamp('added_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.readingListId, t.storyId] }),
  }),
);

export const readingProgress = pgTable(
  'reading_progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    storyId: uuid('story_id')
      .references(() => stories.id, { onDelete: 'cascade' })
      .notNull(),
    lastChapterId: uuid('last_chapter_id')
      .references(() => chapters.id, { onDelete: 'cascade' })
      .notNull(),
    lastReadAt: timestamp('last_read_at').defaultNow().notNull(),
  },
  (t) => ({
    userStoryUnique: unique('progress_user_story_unique').on(
      t.userId,
      t.storyId,
    ),
  }),
);

export const notifications = pgTable('notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  type: notificationTypeEnum('type').notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  body: text('body').notNull(),
  referenceId: uuid('reference_id').notNull(),
  referenceType: varchar('reference_type', { length: 50 }).notNull(), // 'story' | 'chapter' | 'comment' | 'user'
  isRead: boolean('is_read').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  stories: many(stories),
  followers: many(follows, { relationName: 'followedUsers' }), // follows where followingId matches user.id
  following: many(follows, { relationName: 'followingUsers' }), // follows where followerId matches user.id
  comments: many(comments),
  votes: many(votes),
  readingLists: many(readingLists),
  readingProgress: many(readingProgress),
  notifications: many(notifications),
}));

export const storiesRelations = relations(stories, ({ one, many }) => ({
  author: one(users, {
    fields: [stories.authorId],
    references: [users.id],
  }),
  chapters: many(chapters),
  storyGenres: many(storyGenres),
  votes: many(votes),
  readingListStories: many(readingListStories),
  readingProgress: many(readingProgress),
}));

export const chaptersRelations = relations(chapters, ({ one, many }) => ({
  story: one(stories, {
    fields: [chapters.storyId],
    references: [stories.id],
  }),
  comments: many(comments),
}));

export const genresRelations = relations(genres, ({ many }) => ({
  storyGenres: many(storyGenres),
}));

export const storyGenresRelations = relations(storyGenres, ({ one }) => ({
  story: one(stories, {
    fields: [storyGenres.storyId],
    references: [stories.id],
  }),
  genre: one(genres, {
    fields: [storyGenres.genreId],
    references: [genres.id],
  }),
}));

export const followsRelations = relations(follows, ({ one }) => ({
  follower: one(users, {
    fields: [follows.followerId],
    references: [users.id],
    relationName: 'followingUsers',
  }),
  following: one(users, {
    fields: [follows.followingId],
    references: [users.id],
    relationName: 'followedUsers',
  }),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  chapter: one(chapters, {
    fields: [comments.chapterId],
    references: [chapters.id],
  }),
  user: one(users, { fields: [comments.userId], references: [users.id] }),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
    relationName: 'replies',
  }),
  replies: many(comments, { relationName: 'replies' }),
}));

export const votesRelations = relations(votes, ({ one }) => ({
  story: one(stories, { fields: [votes.storyId], references: [stories.id] }),
  user: one(users, { fields: [votes.userId], references: [users.id] }),
}));

export const readingListsRelations = relations(
  readingLists,
  ({ one, many }) => ({
    user: one(users, { fields: [readingLists.userId], references: [users.id] }),
    readingListStories: many(readingListStories),
  }),
);

export const readingListStoriesRelations = relations(
  readingListStories,
  ({ one }) => ({
    readingList: one(readingLists, {
      fields: [readingListStories.readingListId],
      references: [readingLists.id],
    }),
    story: one(stories, {
      fields: [readingListStories.storyId],
      references: [stories.id],
    }),
  }),
);

export const readingProgressRelations = relations(
  readingProgress,
  ({ one }) => ({
    user: one(users, {
      fields: [readingProgress.userId],
      references: [users.id],
    }),
    story: one(stories, {
      fields: [readingProgress.storyId],
      references: [stories.id],
    }),
    lastChapter: one(chapters, {
      fields: [readingProgress.lastChapterId],
      references: [chapters.id],
    }),
  }),
);

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));
