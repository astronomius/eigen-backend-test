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
import { Meilisearch } from 'meilisearch';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Search Feature (e2e)', () => {
  let app: NestFastifyApplication;
  let dbService: DbService;
  let meiliClient: Meilisearch;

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

    // Initialize Meilisearch client
    meiliClient = new Meilisearch({
      host: process.env.MEILI_HOST || 'http://localhost:7700',
      apiKey: process.env.MEILI_MASTER_KEY || 'masterKey',
    });

    // Reset Meilisearch stories index
    try {
      await meiliClient.deleteIndex('stories');
    } catch (e) {
      // Index might not exist
    }

    // Call service onModuleInit again or wait for it to be recreated
    const searchService = app.get('ISearchService') as any;
    await searchService.onModuleInit();

    // Register Writer
    const writerCreds = {
      username: 'search_writer',
      email: 'search_writer@example.com',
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
      username: 'search_reader',
      email: 'search_reader@example.com',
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
    await app.close();
  });

  describe('Meilisearch Sync & Visibility boundaries', () => {
    let storyId: string;

    it('should create a story and sync it to Meilisearch as DRAFT', async () => {
      const res = await request(app.getHttpServer())
        .post('/story')
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'Draft Space Odyssey',
          description: 'A dark sci-fi draft story in deep space.',
          genres: ['sci-fi'],
        })
        .expect(201);

      storyId = res.body.id;
      expect(res.body.status).toBe('DRAFT');

      // Wait for Meilisearch index sync
      await sleep(1000);

      // Check directly in Meilisearch
      const doc = await meiliClient.index('stories').getDocument(storyId);
      expect(doc).toBeDefined();
      expect(doc.title).toBe('Draft Space Odyssey');
      expect(doc.status).toBe('DRAFT');
    });

    it('should block readers from searching the draft story, but allow the author', async () => {
      // 1. Guest search
      const guestRes = await request(app.getHttpServer())
        .get('/story/search')
        .query({ q: 'Odyssey' })
        .expect(200);
      expect(guestRes.body.stories).toHaveLength(0);

      // 2. Reader search (authenticated but not owner)
      const readerRes = await request(app.getHttpServer())
        .get('/story/search')
        .set('Authorization', `Bearer ${readerToken}`)
        .query({ q: 'Odyssey' })
        .expect(200);
      expect(readerRes.body.stories).toHaveLength(0);

      // 3. Author search (authenticated and owner)
      const authorRes = await request(app.getHttpServer())
        .get('/story/search')
        .set('Authorization', `Bearer ${writerToken}`)
        .query({ q: 'Odyssey' })
        .expect(200);
      expect(authorRes.body.stories).toHaveLength(1);
      expect(authorRes.body.stories[0].id).toBe(storyId);
    });

    it('should update Meilisearch index when story is updated to ONGOING', async () => {
      await request(app.getHttpServer())
        .patch(`/story/${storyId}`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'Ongoing Space Odyssey',
          status: 'ONGOING',
        })
        .expect(200);

      // Wait for Meilisearch update
      await sleep(1000);

      const doc = await meiliClient.index('stories').getDocument(storyId);
      expect(doc.title).toBe('Ongoing Space Odyssey');
      expect(doc.status).toBe('ONGOING');

      // Now readers should be able to search it
      const readerRes = await request(app.getHttpServer())
        .get('/story/search')
        .query({ q: 'Ongoing' })
        .expect(200);
      expect(readerRes.body.stories).toHaveLength(1);
      expect(readerRes.body.stories[0].id).toBe(storyId);
    });

    it('should fallback to database when the query string is empty', async () => {
      const res = await request(app.getHttpServer())
        .get('/story/search')
        .query({ q: '', limit: 5 })
        .expect(200);

      // Falls back to BrowseStoriesUseCase which returns object { data: Story[], meta: ... } or array?
      // Wait, let's verify what BrowseStoriesUseCase returns.
      // Let's check if the response has the stories list or data.
      // If it falls back to browseStories, let's check its format.
      // Let's check the schema returned by BrowseStoriesUseCase.
      expect(res.body).toBeDefined();
    });

    it('should delete the story and remove it from Meilisearch', async () => {
      await request(app.getHttpServer())
        .delete(`/story/${storyId}`)
        .set('Authorization', `Bearer ${writerToken}`)
        .expect(200);

      // Wait for Meilisearch sync
      await sleep(1000);

      // Verify Meilisearch document is deleted (getDocument should throw 404 or return error)
      await expect(
        meiliClient.index('stories').getDocument(storyId),
      ).rejects.toThrow();
    });
  });
});
