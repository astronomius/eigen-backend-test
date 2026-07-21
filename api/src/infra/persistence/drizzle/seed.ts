import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import { randomUUID } from 'crypto';

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://eigen_user:eigen_password@localhost:5432/eigen_library_db';

const sql = postgres(connectionString, { max: 1 });
const db = drizzle(sql, { schema });

const genres = [
  { name: 'Fantasy', slug: 'fantasy' },
  { name: 'Romance', slug: 'romance' },
  { name: 'Sci-Fi', slug: 'sci-fi' },
  { name: 'Mystery', slug: 'mystery' },
  { name: 'Horror', slug: 'horror' },
  { name: 'Fanfiction', slug: 'fanfiction' },
  { name: 'Poetry', slug: 'poetry' },
  { name: 'Short Story', slug: 'short-story' },
  { name: 'Adventure', slug: 'adventure' },
  { name: 'Humor', slug: 'humor' },
];

const mockPasswordHash =
  '$2b$10$7E3m3D6P6x9p2uDkL/j9zOH7/bS2zGfe9/x9CugWn80M2sYfEw8Vq'; // 'password123'

async function main() {
  console.log('Seeding database...');

  try {
    // 1. Seed Genres
    await db.insert(schema.genres).values(genres).onConflictDoNothing();
    const dbGenres = await db.select().from(schema.genres);
    console.log(`Seeded ${dbGenres.length} genres.`);

    // 2. Seed Users
    const writerId1 = randomUUID();
    const writerId2 = randomUUID();
    const readerId1 = randomUUID();
    const readerId2 = randomUUID();
    const adminId = randomUUID();

    const usersData = [
      {
        id: writerId1,
        username: 'writer_jane',
        email: 'jane@example.com',
        passwordHash: mockPasswordHash,
        displayName: 'Jane Doe',
        bio: 'A passionate writer of fantasy adventures.',
        role: 'WRITER' as const,
      },
      {
        id: writerId2,
        username: 'writer_bob',
        email: 'bob@example.com',
        passwordHash: mockPasswordHash,
        displayName: 'Robert Smith',
        bio: 'I build science fiction worlds.',
        role: 'WRITER' as const,
      },
      {
        id: readerId1,
        username: 'reader_alice',
        email: 'alice@example.com',
        passwordHash: mockPasswordHash,
        displayName: 'Alice In Wonderland',
        bio: 'An avid reader of romance and sci-fi.',
        role: 'READER' as const,
      },
      {
        id: readerId2,
        username: 'reader_charlie',
        email: 'charlie@example.com',
        passwordHash: mockPasswordHash,
        displayName: 'Charlie Brown',
        bio: 'I read mystery novels.',
        role: 'READER' as const,
      },
      {
        id: adminId,
        username: 'admin_eve',
        email: 'eve@example.com',
        passwordHash: mockPasswordHash,
        displayName: 'Eve Administrator',
        bio: 'Backend moderator.',
        role: 'ADMIN' as const,
      },
    ];

    await db.insert(schema.users).values(usersData).onConflictDoNothing();
    console.log('Seeded users.');

    // 3. Seed Stories
    const storyId1 = randomUUID();
    const storyId2 = randomUUID();
    const storyId3 = randomUUID();

    const storiesData = [
      {
        id: storyId1,
        title: 'The Chronicles of Eldoria',
        description: 'An epic high fantasy journey across magical kingdoms.',
        coverUrl: 'https://example.com/eldoria.jpg',
        authorId: writerId1,
        status: 'ONGOING' as const,
        language: 'en',
        isMature: false,
        viewCount: 150,
        voteCount: 2, // will be updated by trigger or direct write in seed
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: storyId2,
        title: 'Neon Shadows',
        description:
          'A gritty cyberpunk detective story in a futuristic megalopolis.',
        coverUrl: 'https://example.com/neon.jpg',
        authorId: writerId2,
        status: 'COMPLETED' as const,
        language: 'en',
        isMature: true,
        viewCount: 300,
        voteCount: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: storyId3,
        title: 'Secrets in the Dark',
        description: 'A spooky thriller set in an abandoned mansion (Draft).',
        coverUrl: null,
        authorId: writerId1,
        status: 'DRAFT' as const,
        language: 'en',
        isMature: false,
        viewCount: 0,
        voteCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    await db.insert(schema.stories).values(storiesData).onConflictDoNothing();
    console.log('Seeded stories.');

    // Seed story genres relations
    const fantasyGenre = dbGenres.find((g) => g.slug === 'fantasy');
    const adventureGenre = dbGenres.find((g) => g.slug === 'adventure');
    const sciFiGenre = dbGenres.find((g) => g.slug === 'sci-fi');
    const mysteryGenre = dbGenres.find((g) => g.slug === 'mystery');

    const storyGenresData: { storyId: string; genreId: number }[] = [];
    if (fantasyGenre) {
      storyGenresData.push({ storyId: storyId1, genreId: fantasyGenre.id });
    }
    if (adventureGenre) {
      storyGenresData.push({ storyId: storyId1, genreId: adventureGenre.id });
    }
    if (sciFiGenre) {
      storyGenresData.push({ storyId: storyId2, genreId: sciFiGenre.id });
    }
    if (mysteryGenre) {
      storyGenresData.push({ storyId: storyId2, genreId: mysteryGenre.id });
    }

    if (storyGenresData.length > 0) {
      await db
        .insert(schema.storyGenres)
        .values(storyGenresData)
        .onConflictDoNothing();
      console.log('Seeded story genres relations.');
    }

    // 4. Seed Chapters
    const chapterId1 = randomUUID();
    const chapterId2 = randomUUID();
    const chapterId3 = randomUUID();
    const chapterId4 = randomUUID();

    const chaptersData = [
      {
        id: chapterId1,
        storyId: storyId1,
        title: 'Chapter 1: The Magic Awakens',
        content: '<p>The ancient crystal glowed with a sudden intensity...</p>',
        orderIndex: 1,
        wordCount: 8,
        viewCount: 90,
        status: 'PUBLISHED' as const,
        publishedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: chapterId2,
        storyId: storyId1,
        title: 'Chapter 2: The Journey Begins',
        content:
          '<p>We packed our bags and headed east into the wildwoods...</p>',
        orderIndex: 2,
        wordCount: 10,
        viewCount: 60,
        status: 'PUBLISHED' as const,
        publishedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: chapterId3,
        storyId: storyId1,
        title: 'Chapter 3: The Dark Portal',
        content: '<p>A draft chapter detailing the portal activation...</p>',
        orderIndex: 3,
        wordCount: 8,
        viewCount: 0,
        status: 'DRAFT' as const,
        publishedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: chapterId4,
        storyId: storyId2,
        title: 'Chapter 1: Neon and Rain',
        content:
          '<p>Rain water reflected the brilliant holographic billboards...</p>',
        orderIndex: 1,
        wordCount: 7,
        viewCount: 300,
        status: 'PUBLISHED' as const,
        publishedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    await db.insert(schema.chapters).values(chaptersData).onConflictDoNothing();
    console.log('Seeded chapters.');

    // 5. Seed Follows
    await db
      .insert(schema.follows)
      .values([
        {
          followerId: readerId1,
          followingId: writerId1,
          createdAt: new Date(),
        },
        {
          followerId: readerId2,
          followingId: writerId1,
          createdAt: new Date(),
        },
        {
          followerId: readerId1,
          followingId: writerId2,
          createdAt: new Date(),
        },
      ])
      .onConflictDoNothing();
    console.log('Seeded follows.');

    // 6. Seed Votes
    await db
      .insert(schema.votes)
      .values([
        {
          id: randomUUID(),
          storyId: storyId1,
          userId: readerId1,
          createdAt: new Date(),
        },
        {
          id: randomUUID(),
          storyId: storyId1,
          userId: readerId2,
          createdAt: new Date(),
        },
        {
          id: randomUUID(),
          storyId: storyId2,
          userId: readerId1,
          createdAt: new Date(),
        },
      ])
      .onConflictDoNothing();
    console.log('Seeded votes.');

    // 7. Seed Comments
    const commentId1 = randomUUID();
    const commentId2 = randomUUID();

    const commentsData = [
      {
        id: commentId1,
        chapterId: chapterId1,
        userId: readerId1,
        content:
          'Wow, what an incredible opening chapter! I loved the description of the magical crystal.',
        parentId: null,
        createdAt: new Date(Date.now() - 3600000 * 2), // 2 hours ago
        updatedAt: new Date(Date.now() - 3600000 * 2),
      },
      {
        id: commentId2,
        chapterId: chapterId1,
        userId: readerId2,
        content: 'Is this portal going to be dangerous?',
        parentId: null,
        createdAt: new Date(Date.now() - 3600000), // 1 hour ago
        updatedAt: new Date(Date.now() - 3600000),
      },
      {
        id: randomUUID(),
        chapterId: chapterId1,
        userId: writerId1,
        content: 'Thank you! The crystal has many secrets to reveal.',
        parentId: commentId1, // reply to comment 1
        createdAt: new Date(Date.now() - 1800000), // 30 mins ago
        updatedAt: new Date(Date.now() - 1800000),
      },
      {
        id: randomUUID(),
        chapterId: chapterId1,
        userId: readerId2,
        content: 'Agreed! I am hooked!',
        parentId: commentId1, // reply to comment 1 (collapsed sibling of reply 1)
        createdAt: new Date(Date.now() - 900000), // 15 mins ago
        updatedAt: new Date(Date.now() - 900000),
      },
    ];

    await db.insert(schema.comments).values(commentsData).onConflictDoNothing();
    console.log('Seeded comments.');

    // 8. Seed Reading Lists
    const readingListId1 = randomUUID();
    const readingListId2 = randomUUID();

    const readingListsData = [
      {
        id: readingListId1,
        userId: readerId1,
        name: 'Must Reads 2026',
        description:
          'My ultimate public collection of high-quality serialized stories.',
        isPublic: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: readingListId2,
        userId: readerId2,
        name: 'My Private Stash',
        description: 'Private collection.',
        isPublic: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    await db
      .insert(schema.readingLists)
      .values(readingListsData)
      .onConflictDoNothing();
    console.log('Seeded reading lists.');

    // Seed reading list stories relations
    await db
      .insert(schema.readingListStories)
      .values([
        {
          readingListId: readingListId1,
          storyId: storyId1,
          addedAt: new Date(),
        },
        {
          readingListId: readingListId1,
          storyId: storyId2,
          addedAt: new Date(),
        },
        {
          readingListId: readingListId2,
          storyId: storyId1,
          addedAt: new Date(),
        },
      ])
      .onConflictDoNothing();
    console.log('Seeded reading list stories.');

    // 9. Seed Reading Progress
    await db
      .insert(schema.readingProgress)
      .values([
        {
          id: randomUUID(),
          userId: readerId1,
          storyId: storyId1,
          lastChapterId: chapterId2,
          lastReadAt: new Date(),
        },
        {
          id: randomUUID(),
          userId: readerId2,
          storyId: storyId2,
          lastChapterId: chapterId4,
          lastReadAt: new Date(),
        },
      ])
      .onConflictDoNothing();
    console.log('Seeded reading progress.');

    console.log('Database seeded successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  }

  await sql.end();
}

main().catch((err) => {
  console.error('Seeding failed', err);
  process.exit(1);
});
