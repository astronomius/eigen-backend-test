import { pgTable, varchar, integer, timestamp, serial, date } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const members = pgTable('members', {
  code: varchar('code', { length: 255 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  penaltyEndDate: timestamp('penalty_end_date'),
});

export const books = pgTable('books', {
  code: varchar('code', { length: 255 }).primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  author: varchar('author', { length: 255 }).notNull(),
  stock: integer('stock').notNull().default(1),
});

export const borrowRecords = pgTable('borrow_records', {
  id: serial('id').primaryKey(),
  memberCode: varchar('member_code').references(() => members.code).notNull(),
  bookCode: varchar('book_code').references(() => books.code).notNull(),
  borrowedAt: timestamp('borrowed_at').notNull().defaultNow(),
  returnedAt: timestamp('returned_at'),
});

export const membersRelations = relations(members, ({ many }) => ({
  borrowRecords: many(borrowRecords),
}));

export const booksRelations = relations(books, ({ many }) => ({
  borrowRecords: many(borrowRecords),
}));

export const borrowRecordsRelations = relations(borrowRecords, ({ one }) => ({
  member: one(members, {
    fields: [borrowRecords.memberCode],
    references: [members.code],
  }),
  book: one(books, {
    fields: [borrowRecords.bookCode],
    references: [books.code],
  }),
}));
