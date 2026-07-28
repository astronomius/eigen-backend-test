import { Test, TestingModule } from '@nestjs/testing';
import {
  NestFastifyApplication,
  FastifyAdapter,
} from '@nestjs/platform-fastify';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { DbService } from '../src/infra/persistence/drizzle/drizzle.service';
import { sql, eq } from 'drizzle-orm';
import { users, genres } from '../src/infra/persistence/drizzle/schema';

interface IdBody {
  id: string;
}

interface RegisterResponse {
  id: string;
  username: string;
  email: string;
  role: string;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
}

interface CommentResponse {
  id: string;
  content: string;
  parentId: string | null;
  replies: CommentResponse[];
}

interface CommentsFeedResponse {
  data: CommentResponse[];
}

interface StoryDetailResponse {
  voteCount: number;
  hasVoted: boolean;
}

interface ReadingProgressResponse {
  lastChapterId: string;
  storyTitle: string;
  lastChapterTitle: string;
}

describe('Social Features (e2e)', () => {
  let app: NestFastifyApplication;
  let dbService: DbService;

  // Test data state
  let writerToken: string;
  let reader1Token: string;
  let reader2Token: string;
  let adminToken: string;

  let writerId: string;
  let reader1Id: string;

  let storyId: string;
  let chapterId: string;
  let draftChapterId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );
    await app.init();
    await app.getHttpAdapter().getInstance().ready();

    dbService = app.get<DbService>(DbService);

    // Clean database before starting
    await dbService.db.execute(
      sql`TRUNCATE TABLE users, stories, chapters, follows, story_genres, comments, votes, reading_lists, reading_list_stories, reading_progress RESTART IDENTITY CASCADE;`,
    );

    // Ensure seed genres exist
    const genresData = [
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
    await dbService.db.insert(genres).values(genresData).onConflictDoNothing();

    // 1. Register Users
    const writerRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        username: 'writer_test',
        email: 'writer@example.com',
        password: 'Password123!',
      });
    const writerData = writerRes.body as RegisterResponse;
    writerId = writerData.id;
    await dbService.db
      .update(users)
      .set({ role: 'WRITER' })
      .where(eq(users.id, writerId));

    const reader1Res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        username: 'reader_1',
        email: 'reader1@example.com',
        password: 'Password123!',
      });
    const reader1Data = reader1Res.body as RegisterResponse;
    reader1Id = reader1Data.id;

    await request(app.getHttpServer()).post('/auth/register').send({
      username: 'reader_2',
      email: 'reader2@example.com',
      password: 'Password123!',
    });

    const adminRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        username: 'admin_test',
        email: 'admin@example.com',
        password: 'Password123!',
      });
    const adminData = adminRes.body as RegisterResponse;
    await dbService.db
      .update(users)
      .set({ role: 'ADMIN' })
      .where(eq(users.id, adminData.id));

    // 2. Login Users to get Tokens
    const writerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'writer@example.com', password: 'Password123!' });
    const writerLoginData = writerLogin.body as LoginResponse;
    writerToken = writerLoginData.accessToken;

    const reader1Login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'reader1@example.com', password: 'Password123!' });
    const reader1LoginData = reader1Login.body as LoginResponse;
    reader1Token = reader1LoginData.accessToken;

    const reader2Login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'reader2@example.com', password: 'Password123!' });
    const reader2LoginData = reader2Login.body as LoginResponse;
    reader2Token = reader2LoginData.accessToken;

    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@example.com', password: 'Password123!' });
    const adminLoginData = adminLogin.body as LoginResponse;
    adminToken = adminLoginData.accessToken;

    // 3. Create Story and Chapters
    const storyRes = await request(app.getHttpServer())
      .post('/story')
      .set('Authorization', `Bearer ${writerToken}`)
      .send({
        title: 'E2E Test Story',
        description: 'Story for testing social features',
        genres: ['fantasy'],
      });
    const storyData = storyRes.body as IdBody;
    storyId = storyData.id;

    // Add Chapter 1
    const chapter1Res = await request(app.getHttpServer())
      .post(`/story/${storyId}/chapter`)
      .set('Authorization', `Bearer ${writerToken}`)
      .send({
        title: 'Chapter 1: The Outset',
        content: '<p>The first chapter body content.</p>',
      });
    const chapter1Data = chapter1Res.body as IdBody;
    chapterId = chapter1Data.id;

    // Add Chapter 2 (Draft)
    const chapter2Res = await request(app.getHttpServer())
      .post(`/story/${storyId}/chapter`)
      .set('Authorization', `Bearer ${writerToken}`)
      .send({
        title: 'Chapter 2: The Portal (Draft)',
        content: '<p>Under production...</p>',
      });
    const chapter2Data = chapter2Res.body as IdBody;
    draftChapterId = chapter2Data.id;

    // Publish Chapter 1
    await request(app.getHttpServer())
      .post(`/story/${storyId}/chapter/${chapterId}/publish`)
      .set('Authorization', `Bearer ${writerToken}`)
      .send({})
      .expect(200);

    // Publish Story (Transition status to ONGOING)
    await request(app.getHttpServer())
      .patch(`/story/${storyId}`)
      .set('Authorization', `Bearer ${writerToken}`)
      .send({ status: 'ONGOING' });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Threaded Chapter Comments (US-1 to US-6)', () => {
    let rootCommentId: string;
    let reply1Id: string;

    it('should prevent commenting unauthenticated', async () => {
      await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chapterId}/comment`)
        .send({ content: 'Unauthenticated comment' })
        .expect(401);
    });

    it('should fail to comment on non-existent chapter', async () => {
      await request(app.getHttpServer())
        .post(
          `/story/${storyId}/chapter/00000000-0000-0000-0000-000000000000/comment`,
        )
        .set('Authorization', `Bearer ${reader1Token}`)
        .send({ content: 'Invalid chapter comment' })
        .expect(404);
    });

    it('should fail to comment on draft chapter if not owner or admin', async () => {
      await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${draftChapterId}/comment`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .send({ content: 'Attempting to comment on draft' })
        .expect(403);
    });

    it('should allow author to comment on draft chapter', async () => {
      await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${draftChapterId}/comment`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({ content: 'Author commenting on draft' })
        .expect(201);
    });

    it('should create root comment on published chapter successfully and strip HTML', async () => {
      const res = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chapterId}/comment`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .send({ content: '<p>Love this story <b>so much!</b></p>' })
        .expect(201);

      const data = res.body as CommentResponse;
      expect(data).toHaveProperty('id');
      expect(data.content).toBe('Love this story so much!'); // Stripped HTML
      rootCommentId = data.id;
    });

    it('should create nested reply to root comment', async () => {
      const res = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chapterId}/comment`)
        .set('Authorization', `Bearer ${reader2Token}`)
        .send({ content: 'Replying to you!', parentId: rootCommentId })
        .expect(201);

      const data = res.body as CommentResponse;
      expect(data.parentId).toBe(rootCommentId);
      reply1Id = data.id;
    });

    it('should flatten nested reply to parent root ID if replying to another reply (Nesting depth limit <= 1)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chapterId}/comment`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({ content: 'Replying to your reply!', parentId: reply1Id })
        .expect(201);

      const data = res.body as CommentResponse;
      expect(data.parentId).toBe(rootCommentId);
    });

    it('should fail to edit other readers comment', async () => {
      await request(app.getHttpServer())
        .patch(`/comment/${rootCommentId}`)
        .set('Authorization', `Bearer ${reader2Token}`)
        .send({ content: 'Trying to edit' })
        .expect(403);
    });

    it('should edit own comment successfully', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/comment/${rootCommentId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .send({ content: 'Love this story so much! (Edited)' })
        .expect(200);

      const data = res.body as CommentResponse;
      expect(data.content).toBe('Love this story so much! (Edited)');
    });

    it('should fetch comments feed with paginated roots and embedded replies', async () => {
      const res = await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}/comment?limit=10`)
        .expect(200);

      const feed = res.body as CommentsFeedResponse;
      expect(feed).toHaveProperty('data');
      expect(feed.data.length).toBeGreaterThanOrEqual(1);

      const rootInFeed = feed.data.find((c) => c.id === rootCommentId);
      expect(rootInFeed).toBeDefined();
      if (rootInFeed) {
        expect(rootInFeed.replies.length).toBe(2);
      }
    });

    it('should verify comment pagination and sorting by creation date', async () => {
      // Create second root comment
      const root2Res = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chapterId}/comment`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .send({ content: 'Second root comment' })
        .expect(201);
      const root2Id = (root2Res.body as CommentResponse).id;

      // Small delay to ensure timestamp difference
      await new Promise((resolve) => setTimeout(resolve, 50));

      // Create third root comment
      const root3Res = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chapterId}/comment`)
        .set('Authorization', `Bearer ${reader2Token}`)
        .send({ content: 'Third root comment' })
        .expect(201);
      const root3Id = (root3Res.body as CommentResponse).id;

      // Get page 1 (limit = 2)
      const page1Res = await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}/comment?limit=2`)
        .expect(200);

      const page1 = page1Res.body as {
        data: CommentResponse[];
        pagination: { nextCursor: string | null; hasNextPage: boolean };
      };
      expect(page1.data.length).toBe(2);
      // Sorting check: rootCommentId should be first, then root2Id
      expect(page1.data[0].id).toBe(rootCommentId);
      expect(page1.data[1].id).toBe(root2Id);
      expect(page1.pagination.hasNextPage).toBe(true);
      expect(page1.pagination.nextCursor).toBeDefined();

      const cursor = page1.pagination.nextCursor;

      // Get page 2 with cursor
      const page2Res = await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}/comment?limit=2&cursor=${cursor}`)
        .expect(200);

      const page2 = page2Res.body as {
        data: CommentResponse[];
        pagination: { nextCursor: string | null; hasNextPage: boolean };
      };
      expect(page2.data.length).toBe(1);
      expect(page2.data[0].id).toBe(root3Id);
      expect(page2.pagination.hasNextPage).toBe(false);

      // Clean up root2 and root3
      await request(app.getHttpServer())
        .delete(`/comment/${root2Id}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      await request(app.getHttpServer())
        .delete(`/comment/${root3Id}`)
        .set('Authorization', `Bearer ${reader2Token}`)
        .expect(200);
    });

    it('should enforce comment deletion authorization boundaries', async () => {
      // Create a temporary comment by reader1
      const tempCommentRes = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chapterId}/comment`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .send({ content: 'Temp comment to test delete boundaries' })
        .expect(201);
      const tempCommentId = (tempCommentRes.body as CommentResponse).id;

      // 1. Reader 2 tries to delete Reader 1's comment -> 403 Forbidden
      await request(app.getHttpServer())
        .delete(`/comment/${tempCommentId}`)
        .set('Authorization', `Bearer ${reader2Token}`)
        .expect(403);

      // 2. Admin deletes Reader 1's comment -> 200 OK
      await request(app.getHttpServer())
        .delete(`/comment/${tempCommentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // 3. Reader 1 tries to delete non-existent comment -> 404 Not Found
      await request(app.getHttpServer())
        .delete(`/comment/00000000-0000-0000-0000-000000000000`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(404);
    });

    it('should cascade delete replies when deleting root comment', async () => {
      await request(app.getHttpServer())
        .delete(`/comment/${rootCommentId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      // Verify root comment is gone
      await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}/comment?limit=10`)
        .expect((res) => {
          const feed = res.body as CommentsFeedResponse;
          const found = feed.data.find((c) => c.id === rootCommentId);
          expect(found).toBeUndefined();
        });
    });
  });

  describe('Story Votes & Metadata (US-7 to US-10)', () => {
    it('should fetch story detail showing initial counts', async () => {
      const res = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .expect(200);

      const data = res.body as StoryDetailResponse;
      expect(data.voteCount).toBe(0);
      expect(data.hasVoted).toBe(false);
    });

    it('should cast vote idempotently and increment story voteCount', async () => {
      // First vote
      await request(app.getHttpServer())
        .post(`/story/${storyId}/vote`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(201);

      // Second vote (idempotent, should not error or increment again)
      await request(app.getHttpServer())
        .post(`/story/${storyId}/vote`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(201);

      const res = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      const data = res.body as StoryDetailResponse;
      expect(data.voteCount).toBe(1);
      expect(data.hasVoted).toBe(true);
    });

    it('should remove vote idempotently and decrement story voteCount', async () => {
      // First unvote
      await request(app.getHttpServer())
        .delete(`/story/${storyId}/vote`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      // Second unvote (idempotent)
      await request(app.getHttpServer())
        .delete(`/story/${storyId}/vote`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      const res = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      const data = res.body as StoryDetailResponse;
      expect(data.voteCount).toBe(0);
      expect(data.hasVoted).toBe(false);
    });
  });

  describe('Reading Lists Curation (US-11 to US-15)', () => {
    let publicListId: string;
    let privateListId: string;

    it('should create public and private reading lists', async () => {
      const pubRes = await request(app.getHttpServer())
        .post('/reading-list')
        .set('Authorization', `Bearer ${reader1Token}`)
        .send({
          name: 'Sci-fi Classics',
          description: 'My public sci-fi list',
          isPublic: true,
        })
        .expect(201);
      publicListId = (pubRes.body as IdBody).id;

      const privRes = await request(app.getHttpServer())
        .post('/reading-list')
        .set('Authorization', `Bearer ${reader1Token}`)
        .send({
          name: 'My Private Reads',
          description: 'Secret stash',
          isPublic: false,
        })
        .expect(201);
      privateListId = (privRes.body as IdBody).id;
    });

    it('should add published story to list, but prevent adding draft story', async () => {
      // Add published story
      await request(app.getHttpServer())
        .post(`/reading-list/${publicListId}/story/${storyId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      // Create a draft story to test rejection
      const draftStory = await request(app.getHttpServer())
        .post('/story')
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'Draft Story',
          description: 'A draft story description',
          genres: ['fantasy'],
        });
      const draftStoryId = (draftStory.body as IdBody).id;

      await request(app.getHttpServer())
        .post(`/reading-list/${publicListId}/story/${draftStoryId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(400); // Rejects draft stories
    });

    it('should update reading list name, description and visibility', async () => {
      const updateRes = await request(app.getHttpServer())
        .patch(`/reading-list/${publicListId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .send({
          name: 'Updated Sci-fi',
          description: 'Updated description',
          isPublic: false,
        })
        .expect(200);

      const updated = updateRes.body as { name: string; description: string; isPublic: boolean };
      expect(updated.name).toBe('Updated Sci-fi');
      expect(updated.description).toBe('Updated description');
      expect(updated.isPublic).toBe(false);

      // Revert back to public for subsequent tests
      await request(app.getHttpServer())
        .patch(`/reading-list/${publicListId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .send({
          isPublic: true,
        })
        .expect(200);
    });

    it('should block non-owners from modifying reading lists', async () => {
      // 1. Non-owner tries to update list
      await request(app.getHttpServer())
        .patch(`/reading-list/${publicListId}`)
        .set('Authorization', `Bearer ${reader2Token}`)
        .send({ name: 'Hacked name' })
        .expect(403);

      // 2. Non-owner tries to delete list
      await request(app.getHttpServer())
        .delete(`/reading-list/${publicListId}`)
        .set('Authorization', `Bearer ${reader2Token}`)
        .expect(403);

      // 3. Non-owner tries to add story
      await request(app.getHttpServer())
        .post(`/reading-list/${publicListId}/story/${storyId}`)
        .set('Authorization', `Bearer ${reader2Token}`)
        .expect(403);

      // 4. Non-owner tries to remove story
      await request(app.getHttpServer())
        .delete(`/reading-list/${publicListId}/story/${storyId}`)
        .set('Authorization', `Bearer ${reader2Token}`)
        .expect(403);
    });

    it('should verify readingListCount is visible only to the story author', async () => {
      // 1. Non-author (reader1) gets story detail
      const readerDetailRes = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      expect(readerDetailRes.body.readingListCount).toBeUndefined();

      // 2. Author (writer) gets story detail
      const authorDetailRes = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${writerToken}`)
        .expect(200);

      // We added the story to publicListId in the previous test, so readingListCount should be 1
      expect(authorDetailRes.body.readingListCount).toBe(1);
    });

    it('should enforce that only public lists of other users are accessible', async () => {
      // Getting own lists returns both
      const ownRes = await request(app.getHttpServer())
        .get('/reading-list')
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      const ownLists = ownRes.body as IdBody[];
      expect(ownLists.length).toBe(2);

      // Getting other users reading list returns only public ones
      const otherRes = await request(app.getHttpServer())
        .get(`/user/${reader1Id}/reading-list`)
        .expect(200);

      const otherLists = otherRes.body as IdBody[];
      expect(otherLists.length).toBe(1);
      expect(otherLists[0].id).toBe(publicListId);
    });

    it('should allow owner to delete a list', async () => {
      await request(app.getHttpServer())
        .delete(`/reading-list/${privateListId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);
    });
  });

  describe('Automatic Progress Tracking & Resume (US-16 & US-17)', () => {
    it('should record progress asynchronously upon reading a chapter', async () => {
      // Read published Chapter 1
      await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      // Small delay to ensure non-blocking background promise completes
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Get user reading progress
      const progressRes = await request(app.getHttpServer())
        .get(`/reading-progress/${storyId}`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      const progressData = progressRes.body as ReadingProgressResponse;
      expect(progressData.lastChapterId).toBe(chapterId);
    });

    it('should return 404 for unread story progress', async () => {
      await request(app.getHttpServer())
        .get(`/reading-progress/00000000-0000-0000-0000-000000000000`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(404);
    });

    it('should list started stories on continue reading endpoint', async () => {
      const res = await request(app.getHttpServer())
        .get('/reading-progress')
        .set('Authorization', `Bearer ${reader1Token}`)
        .expect(200);

      const progressList = res.body as ReadingProgressResponse[];
      expect(progressList.length).toBe(1);
      expect(progressList[0].storyTitle).toBe('E2E Test Story');
      expect(progressList[0].lastChapterTitle).toBe('Chapter 1: The Outset');
    });

    it('should allow unauthenticated read-chapter and not record progress', async () => {
      // Read published Chapter 1 unauthenticated
      await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}`)
        .expect(200);

      // Verify no progress recorded for unauthenticated request (it shouldn't throw error and shouldn't appear in progress list)
      const res = await request(app.getHttpServer())
        .get('/reading-progress')
        .set('Authorization', `Bearer ${reader2Token}`)
        .expect(200);

      const progressList = res.body as ReadingProgressResponse[];
      // reader2 should have 0 progress entries because they haven't read anything while authenticated
      expect(progressList.length).toBe(0);
    });
  });
});
