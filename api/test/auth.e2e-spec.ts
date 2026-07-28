import { Test, TestingModule } from '@nestjs/testing';
import {
  NestFastifyApplication,
  FastifyAdapter,
} from '@nestjs/platform-fastify';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { DbService } from '../src/infra/persistence/drizzle/drizzle.service';
import {
  users,
  stories,
  chapters,
  follows,
} from '../src/infra/persistence/drizzle/schema';
import { sql, eq } from 'drizzle-orm';

describe('Serialized Fiction Backend E2E Tests', () => {
  let app: NestFastifyApplication;
  let dbService: DbService;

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

    // Clean database before starting E2E test runs
    await dbService.db.execute(
      sql`TRUNCATE TABLE users, stories, chapters, follows, story_genres RESTART IDENTITY CASCADE;`,
    );

    // Ensure seed genres exist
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
    const genresTable =
      require('../src/infra/persistence/drizzle/schema').genres;
    await dbService.db.insert(genresTable).values(genres).onConflictDoNothing();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Auth Flow', () => {
    let accessToken: string;
    let refreshToken: string;
    let userId: string;

    const userCredentials = {
      username: 'auth_flow_user',
      email: 'auth_flow@example.com',
      password: 'strongpassword123',
      displayName: 'Auth Flow User',
      bio: 'E2E Testing user',
    };

    it('should register a new user successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userCredentials)
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body.username).toBe(userCredentials.username);
      expect(res.body.email).toBe(userCredentials.email);
      expect(res.body.role).toBe('READER');
      userId = res.body.id;
    });

    it('should fail to register user with duplicate email', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'another_user',
          email: userCredentials.email,
          password: 'anotherpassword123',
        })
        .expect(409);
    });

    it('should login successfully and return access and refresh tokens', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: userCredentials.email,
          password: userCredentials.password,
        })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.user.email).toBe(userCredentials.email);

      accessToken = res.body.accessToken;
      refreshToken = res.body.refreshToken;
    });

    it('should fetch the profile using the access token', async () => {
      const res = await request(app.getHttpServer())
        .get(`/user/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.username).toBe(userCredentials.username);
      expect(res.body.followersCount).toBe(0);
      expect(res.body.followingCount).toBe(0);
    });

    it('should perform silent token refresh and rotate tokens', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({
          userId,
          refreshToken,
        })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.refreshToken).not.toBe(refreshToken);

      // Rotate tokens
      accessToken = res.body.accessToken;
      const oldRefreshToken = refreshToken;
      refreshToken = res.body.refreshToken;

      // Invalidation verification: check that reusing old refresh token fails
      await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({
          userId,
          refreshToken: oldRefreshToken,
        })
        .expect(401);
    });

    it('should log out successfully and invalidate the current refresh token', async () => {
      await request(app.getHttpServer())
        .post('/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          refreshToken,
        })
        .expect(200);

      // Verify refresh token is no longer valid
      await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({
          userId,
          refreshToken,
        })
        .expect(401);
    });
  });

  describe('RBAC Guards', () => {
    let readerToken: string;
    let writerToken: string;
    let adminToken: string;
    let writerId: string;
    let adminId: string;

    beforeAll(async () => {
      // 1. Register reader
      const readerCreds = {
        username: 'reader_rbac',
        email: 'reader_rbac@example.com',
        password: 'password123',
      };
      const readerReg = await request(app.getHttpServer())
        .post('/auth/register')
        .send(readerCreds);
      const readerLog = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: readerCreds.email, password: readerCreds.password });
      readerToken = readerLog.body.accessToken;

      // 2. Register writer
      const writerCreds = {
        username: 'writer_rbac',
        email: 'writer_rbac@example.com',
        password: 'password123',
      };
      const writerReg = await request(app.getHttpServer())
        .post('/auth/register')
        .send(writerCreds);
      writerId = writerReg.body.id;
      await dbService.db
        .update(users)
        .set({ role: 'WRITER' })
        .where(eq(users.id, writerId));
      const writerLog = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: writerCreds.email, password: writerCreds.password });
      writerToken = writerLog.body.accessToken;

      // 3. Register admin
      const adminCreds = {
        username: 'admin_rbac',
        email: 'admin_rbac@example.com',
        password: 'password123',
      };
      const adminReg = await request(app.getHttpServer())
        .post('/auth/register')
        .send(adminCreds);
      adminId = adminReg.body.id;
      await dbService.db
        .update(users)
        .set({ role: 'ADMIN' })
        .where(eq(users.id, adminId));
      const adminLog = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: adminCreds.email, password: adminCreds.password });
      adminToken = adminLog.body.accessToken;
    });

    it('should reject story creation from a READER', async () => {
      await request(app.getHttpServer())
        .post('/story')
        .set('Authorization', `Bearer ${readerToken}`)
        .send({
          title: 'Reader Story Draft',
          description: 'A story attempt by a reader.',
          genres: ['fantasy'],
        })
        .expect(403);
    });

    it('should allow story creation from a WRITER', async () => {
      const res = await request(app.getHttpServer())
        .post('/story')
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'Writer Story Title',
          description: 'A masterpiece created by a writer.',
          genres: ['fantasy'],
        })
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body.status).toBe('DRAFT'); console.log("RES BODY ID:", res.body.id, "RES BODY:", res.body);
    });

    it('should allow ADMIN to delete any story bypass ownership', async () => {
      // Create a story by writer
      const storyRes = await request(app.getHttpServer())
        .post('/story')
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'To Be Deleted By Admin',
          description: 'This will be deleted.',
          genres: ['fantasy'],
        })
        .expect(201);
      const storyId = storyRes.body.id;

      // Reader try delete -> 403
      await request(app.getHttpServer())
        .delete(`/story/${storyId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(403);

      // Admin try delete -> 200
      await request(app.getHttpServer())
        .delete(`/story/${storyId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Verify it is deleted
      await request(app.getHttpServer()).get(`/story/${storyId}`).expect(404);
    });
  });

  describe('Story & Chapter Lifecycles', () => {
    let writerToken: string;
    let readerToken: string;
    let storyId: string;
    let chapterId: string;

    beforeAll(async () => {
      // Register and prepare WRITER
      const writerCreds = {
        username: 'writer_lifecycle',
        email: 'writer_lifecycle@example.com',
        password: 'password123',
      };
      const writerReg = await request(app.getHttpServer())
        .post('/auth/register')
        .send(writerCreds);
      await dbService.db
        .update(users)
        .set({ role: 'WRITER' })
        .where(eq(users.id, writerReg.body.id));
      const writerLog = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: writerCreds.email, password: writerCreds.password });
      writerToken = writerLog.body.accessToken;

      // Register READER
      const readerCreds = {
        username: 'reader_lifecycle',
        email: 'reader_lifecycle@example.com',
        password: 'password123',
      };
      await request(app.getHttpServer())
        .post('/auth/register')
        .send(readerCreds);
      const readerLog = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: readerCreds.email, password: readerCreds.password });
      readerToken = readerLog.body.accessToken;
    });

    it('should create a story in DRAFT status', async () => {
      const res = await request(app.getHttpServer())
        .post('/story')
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'My Epic Novella',
          description: 'A story of grand scale.',
          genres: ['sci-fi', 'adventure'],
        })
        .expect(201);

      storyId = res.body.id;
      expect(res.body.status).toBe('DRAFT'); console.log("RES BODY ID:", res.body.id, "RES BODY:", res.body);
    });

    it('should reject reading/getting draft story detail for public/non-owner', async () => {
      // Unauthenticated
      await request(app.getHttpServer()).get(`/story/${storyId}`).expect(404);

      // Authenticated reader
      await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(404);
    });

    it('should add a chapter in DRAFT status and calculate word counts', async () => {
      const res = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'Chapter 1: The New Beginning',
          content:
            '<h1>Title</h1><p>The space voyager stepped onto the red planet.</p><span>It was cold.</span>',
        })
        .expect(201);

      chapterId = res.body.id;
      expect(res.body.status).toBe('DRAFT'); console.log("RES BODY ID:", res.body.id, "RES BODY:", res.body);
      expect(res.body.wordCount).toBe(12);
    });

    it('should reject reading a draft chapter while story itself is DRAFT', async () => {
      // Unauthenticated
      await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}`)
        .expect(404);

      // Reader
      await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(404);
    });

    it('should publish the story draft', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/story/${storyId}`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          status: 'ONGOING',
        })
        .expect(200);

      expect(res.body.status).toBe('ONGOING');
    });

    it('should now reject reading the chapter as 403 Forbidden because chapter itself is still DRAFT', async () => {
      // Unauthenticated
      await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}`)
        .expect(403);

      // Reader
      await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(403);
    });

    it('should publish the chapter', async () => {
      const res = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chapterId}/publish`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({})
        .expect(200);

      expect(res.body.status).toBe('PUBLISHED');
      expect(res.body.publishedAt).not.toBeNull();
    });

    it('should allow public/non-owner to read details and chapter now', async () => {
      // Get detail
      const detailRes = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .expect(200);

      expect(detailRes.body.story.status).toBe('ONGOING');
      expect(detailRes.body.chapters).toHaveLength(1);

      // Read chapter
      const chapterRes = await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}`)
        .expect(200);

      expect(chapterRes.body.title).toBe('Chapter 1: The New Beginning');
    });

    it('should track view counts on chapter reading', async () => {
      // Initial views (the previous test did 1 read)
      const storyBefore = await dbService.db
        .select()
        .from(stories)
        .where(eq(stories.id, storyId));
      const chapterBefore = await dbService.db
        .select()
        .from(chapters)
        .where(eq(chapters.id, chapterId));

      const initialStoryViews = storyBefore[0].viewCount;
      const initialChapterViews = chapterBefore[0].viewCount;

      // Perform a read
      await request(app.getHttpServer())
        .get(`/story/${storyId}/chapter/${chapterId}`)
        .expect(200);

      const storyAfter = await dbService.db
        .select()
        .from(stories)
        .where(eq(stories.id, storyId));
      const chapterAfter = await dbService.db
        .select()
        .from(chapters)
        .where(eq(chapters.id, chapterId));

      expect(storyAfter[0].viewCount).toBe(initialStoryViews + 1);
      expect(chapterAfter[0].viewCount).toBe(initialChapterViews + 1);
    });
  });

  describe('Toggle Follow', () => {
    let userAToken: string;
    let userAId: string;
    let userBId: string;

    beforeAll(async () => {
      // User A
      const userACreds = {
        username: 'user_a',
        email: 'user_a@example.com',
        password: 'password123',
      };
      const userAReg = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userACreds);
      userAId = userAReg.body.id;
      const userALog = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: userACreds.email, password: userACreds.password });
      userAToken = userALog.body.accessToken;

      // User B
      const userBCreds = {
        username: 'user_b',
        email: 'user_b@example.com',
        password: 'password123',
      };
      const userBReg = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userBCreds);
      userBId = userBReg.body.id;
    });

    it('should reject self-follow request', async () => {
      await request(app.getHttpServer())
        .post(`/user/${userAId}/follow`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({})
        .expect(400);
    });

    it('should follow user B successfully and update follower counts', async () => {
      // Follow User B
      const followRes = await request(app.getHttpServer())
        .post(`/user/${userBId}/follow`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({})
        .expect(201);

      expect(followRes.body.isFollowing).toBe(true);

      // Verify profile counts
      const profileB = await request(app.getHttpServer())
        .get(`/user/${userBId}`)
        .expect(200);

      expect(profileB.body.followersCount).toBe(1);

      const profileA = await request(app.getHttpServer())
        .get(`/user/${userAId}`)
        .expect(200);

      expect(profileA.body.followingCount).toBe(1);
    });

    it('should unfollow user B on toggle and update follower counts', async () => {
      // Toggle follow again (should unfollow)
      const followRes = await request(app.getHttpServer())
        .post(`/user/${userBId}/follow`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({})
        .expect(201);

      expect(followRes.body.isFollowing).toBe(false);

      // Verify profile counts
      const profileB = await request(app.getHttpServer())
        .get(`/user/${userBId}`)
        .expect(200);

      expect(profileB.body.followersCount).toBe(0);

      const profileA = await request(app.getHttpServer())
        .get(`/user/${userAId}`)
        .expect(200);

      expect(profileA.body.followingCount).toBe(0);
    });
  });
});
