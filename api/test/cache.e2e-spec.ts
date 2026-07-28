import { Test, TestingModule } from '@nestjs/testing';
import {
  NestFastifyApplication,
  FastifyAdapter,
} from '@nestjs/platform-fastify';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { DbService } from '../src/infra/persistence/drizzle/drizzle.service';
import { sql, eq } from 'drizzle-orm';
import { users } from '../src/infra/persistence/drizzle/schema';
import Redis from 'ioredis';

describe('Caching Feature (e2e)', () => {
  let app: NestFastifyApplication;
  let dbService: DbService;
  let redisClient: Redis;

  let writerToken: string;
  let writerId: string;
  let readerToken: string;
  let readerId: string;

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
    redisClient = app.get<Redis>('REDIS_CLIENT');

    // Clean database before starting
    await dbService.db.execute(
      sql`TRUNCATE TABLE users, stories, chapters, follows, story_genres, comments, votes, reading_lists, reading_progress RESTART IDENTITY CASCADE;`,
    );

    // Ensure seed genres exist
    const genresTable = require('../src/infra/persistence/drizzle/schema').genres;
    const genres = [
      { name: 'Fantasy', slug: 'fantasy' },
      { name: 'Romance', slug: 'romance' },
      { name: 'Sci-Fi', slug: 'sci-fi' },
    ];
    await dbService.db.insert(genresTable).values(genres).onConflictDoNothing();

    // Flush Redis cache
    await redisClient.flushall();

    // Register Writer
    const writerCreds = {
      username: 'cache_writer',
      email: 'cache_writer@example.com',
      password: 'password123',
    };
    const writerReg = await request(app.getHttpServer())
      .post('/auth/register')
      .send(writerCreds)
      .expect(201);
    writerId = writerReg.body.id;

    await dbService.db
      .update(users)
      .set({ role: 'WRITER' })
      .where(eq(users.id, writerId));

    const writerLog = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: writerCreds.email, password: writerCreds.password })
      .expect(200);
    writerToken = writerLog.body.accessToken;

    // Register Reader
    const readerCreds = {
      username: 'cache_reader',
      email: 'cache_reader@example.com',
      password: 'password123',
    };
    const readerReg = await request(app.getHttpServer())
      .post('/auth/register')
      .send(readerCreds)
      .expect(201);
    readerId = readerReg.body.id;

    const readerLog = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: readerCreds.email, password: readerCreds.password })
      .expect(200);
    readerToken = readerLog.body.accessToken;
  });

  afterAll(async () => {
    await redisClient.flushall();
    await app.close();
  });

  describe('Cache-Aside and Eviction Lifecycle', () => {
    let storyId: string;
    let chapterId: string;

    it('should create an ongoing story with a chapter', async () => {
      const res = await request(app.getHttpServer())
        .post('/story')
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'Cached Story',
          description: 'A story that gets cached.',
          genres: ['fantasy'],
        })
        .expect(201);
      storyId = res.body.id;

      // Update to ONGOING
      await request(app.getHttpServer())
        .patch(`/story/${storyId}`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({ status: 'ONGOING' })
        .expect(200);

      // Add and publish chapter
      const chapterRes = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'Chapter 1',
          content: '<p>Some awesome static cached content.</p>',
        })
        .expect(201);
      chapterId = chapterRes.body.id;

      await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chapterId}/publish`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({})
        .expect(200);
    });

    it('should query details first time, hitting the database, then second time, hitting the cache', async () => {
      const storyRepo = app.get('IStoryRepository');
      const chapterRepo = app.get('IChapterRepository');

      const findByIdSpy = jest.spyOn(storyRepo, 'findById');
      const findManySpy = jest.spyOn(chapterRepo, 'findManyByStoryId');

      // Clear any prior call logs on the spies
      findByIdSpy.mockClear();
      findManySpy.mockClear();

      // 1. First request - Cache Miss
      const res1 = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);

      expect(res1.body.story.title).toBe('Cached Story');
      expect(findByIdSpy).toHaveBeenCalledTimes(1);
      expect(findManySpy).toHaveBeenCalledTimes(1);

      // Reset spies
      findByIdSpy.mockClear();
      findManySpy.mockClear();

      // 2. Second request - Cache Hit
      const res2 = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);

      expect(res2.body.story.title).toBe('Cached Story');
      expect(findByIdSpy).not.toHaveBeenCalled();
      expect(findManySpy).not.toHaveBeenCalled();

      // Restore original implementation
      findByIdSpy.mockRestore();
      findManySpy.mockRestore();
    });

    it('should not leak author private details to a reader via the cache', async () => {
      // 1. Get story detail as a Reader (should NOT contain readingListCount)
      const readerRes = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);

      expect(readerRes.body.readingListCount).toBeUndefined();

      // 2. Get story detail as the Author (should contain readingListCount, even when cache is hit)
      const authorRes = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${writerToken}`)
        .expect(200);

      expect(authorRes.body.readingListCount).toBeDefined();
      expect(authorRes.body.readingListCount).toBe(0);
    });

    it('should evict cache when story metadata is updated', async () => {
      const storyRepo = app.get('IStoryRepository');
      const findByIdSpy = jest.spyOn(storyRepo, 'findById');
      findByIdSpy.mockClear();

      // Update story description -> should trigger eviction
      await request(app.getHttpServer())
        .patch(`/story/${storyId}`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          description: 'An updated description that evicts the cache.',
        })
        .expect(200);

      // Clear spy after update command (since update itself calls findById)
      findByIdSpy.mockClear();

      // Subsequent query detail should hit DB again
      const res = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);

      expect(res.body.story.description).toBe('An updated description that evicts the cache.');
      expect(findByIdSpy).toHaveBeenCalledTimes(1);

      findByIdSpy.mockRestore();
    });

    it('should evict cache when a new chapter is added/published', async () => {
      const storyRepo = app.get('IStoryRepository');
      const findByIdSpy = jest.spyOn(storyRepo, 'findById');
      
      // Request again to populate the cache
      await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);

      findByIdSpy.mockClear();

      // Add a draft chapter
      const nextChapterRes = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'Chapter 2',
          content: '<p>Next chapter content.</p>',
        })
        .expect(201);
      const ch2Id = nextChapterRes.body.id;

      // Clear spy after add chapter command (since adding a chapter calls findById)
      findByIdSpy.mockClear();

      // Query detail should hit DB because adding a chapter evicts cache
      const resAfterAdd = await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);
      expect(findByIdSpy).toHaveBeenCalledTimes(1);

      // Request again to cache it
      findByIdSpy.mockClear();
      await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);
      expect(findByIdSpy).not.toHaveBeenCalled();

      // Publish the chapter -> should evict cache
      await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${ch2Id}/publish`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({})
        .expect(200);

      // Query detail should hit DB
      findByIdSpy.mockClear();
      await request(app.getHttpServer())
        .get(`/story/${storyId}`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);
      expect(findByIdSpy).toHaveBeenCalledTimes(1);

      findByIdSpy.mockRestore();
    });
  });
});
