import { pgTable, uuid, varchar, text, integer, boolean, timestamp, serial, primaryKey, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const roleEnum = pgEnum('role', ['READER', 'WRITER', 'ADMIN']);
export const storyStatusEnum = pgEnum('story_status', ['DRAFT', 'ONGOING', 'COMPLETED']);
export const chapterStatusEnum = pgEnum('chapter_status', ['DRAFT', 'PUBLISHED']);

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
  authorId: uuid('author_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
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
  storyId: uuid('story_id').references(() => stories.id, { onDelete: 'cascade' }).notNull(),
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

export const storyGenres = pgTable('story_genres', {
  storyId: uuid('story_id').references(() => stories.id, { onDelete: 'cascade' }).notNull(),
  genreId: integer('genre_id').references(() => genres.id, { onDelete: 'cascade' }).notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.storyId, t.genreId] }),
}));

export const follows = pgTable('follows', {
  followerId: uuid('follower_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  followingId: uuid('following_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.followerId, t.followingId] }),
}));

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  stories: many(stories),
  followers: many(follows, { relationName: 'followedUsers' }), // follows where followingId matches user.id
  following: many(follows, { relationName: 'followingUsers' }), // follows where followerId matches user.id
}));

export const storiesRelations = relations(stories, ({ one, many }) => ({
  author: one(users, {
    fields: [stories.authorId],
    references: [users.id],
  }),
  chapters: many(chapters),
  storyGenres: many(storyGenres),
}));

export const chaptersRelations = relations(chapters, ({ one }) => ({
  story: one(stories, {
    fields: [chapters.storyId],
    references: [stories.id],
  }),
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
