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

describe('Notification & RabbitMQ Integration (e2e)', () => {
  let app: NestFastifyApplication;
  let dbService: DbService;

  let writerToken: string;
  let readerToken: string;
  let writerId: string;
  let readerId: string;

  let storyId: string;
  let chapterId: string;
  let notificationId: string;

  beforeAll(async () => {
    console.log('starting beforeAll...');
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    console.log('module compiled');
    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );
    app.enableShutdownHooks();
    
    console.log('app init...');
    await app.init();
    
    console.log('adapter ready...');
    await app.getHttpAdapter().getInstance().ready();

    console.log('dbservice...');
    dbService = app.get<DbService>(DbService);

    // Clean database before starting
    console.log('truncate...');
    await dbService.db.execute(
      sql`TRUNCATE TABLE users, stories, chapters, follows, story_genres, comments, votes, reading_lists, reading_list_stories, reading_progress, notifications RESTART IDENTITY CASCADE;`,
    );

    // Ensure seed genres exist
    console.log('genres...');
    const genresData = [{ name: 'Fantasy', slug: 'fantasy' }];
    await dbService.db.insert(genres).values(genresData).onConflictDoNothing();

    // Register Users
    console.log('register...');
    const writerRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        username: 'writer_notif',
        email: 'writer_notif@example.com',
        password: 'Password123!',
      });
    writerId = writerRes.body.id;
    await dbService.db
      .update(users)
      .set({ role: 'WRITER' })
      .where(eq(users.id, writerId));

    const readerRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        username: 'reader_notif',
        email: 'reader_notif@example.com',
        password: 'Password123!',
      });
    readerId = readerRes.body.id;

    // Login Users to get Tokens
    const writerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'writer_notif@example.com', password: 'Password123!' });
    writerToken = writerLogin.body.accessToken;

    const readerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'reader_notif@example.com', password: 'Password123!' });
    readerToken = readerLogin.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('RabbitMQ Trigger & Notification Generation', () => {
    it('should allow reader to follow writer', async () => {
      await request(app.getHttpServer())
        .post(`/user/${writerId}/follow`)
        .set('Authorization', `Bearer ${readerToken}`)
        .send({})
        .expect(201); // Or 200 depending on your controller setup
    });

    it('writer creates a story and a chapter', async () => {
      const storyRes = await request(app.getHttpServer())
        .post('/story')
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'Notif Test Story',
          description: 'Testing notifications',
          genres: ['fantasy'],
        });
      storyId = storyRes.body.id;

      const chapterRes = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'Notif Chapter 1',
          content: '<p>Content</p>',
        });
      chapterId = chapterRes.body.id;
    });

    it('writer publishes a chapter, emitting a RabbitMQ event and generating a notification for the follower', async () => {
      await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chapterId}/publish`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({})
        .expect(200);

      // Wait for RabbitMQ consumer to process the event
      await new Promise((resolve) => setTimeout(resolve, 1000));
    });
  });

  describe('Notification API', () => {
    it('should return unread count for reader', async () => {
      const res = await request(app.getHttpServer())
        .get('/notifications/unread-count')
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);

      expect(res.body.count).toBeGreaterThan(0);
    });

    it('should return paginated notifications for reader', async () => {
      const res = await request(app.getHttpServer())
        .get('/notifications?page=1&limit=10')
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);

      expect(res.body.data).toBeDefined();
      expect(res.body.data.length).toBeGreaterThan(0);

      const notif = res.body.data[0];
      expect(notif.type).toBe('NEW_CHAPTER');
      expect(notif.isRead).toBe(false);
      
      notificationId = notif.id;
    });

    it('should prevent writer from reading or marking readers notification', async () => {
      // Writer tries to read it? They can't query by ID directly unless they have an endpoint,
      // but they can try to mark it as read.
      await request(app.getHttpServer())
        .patch(`/notifications/${notificationId}/read`)
        .set('Authorization', `Bearer ${writerToken}`)
        .expect(403); // Expected forbidden or not found
    });

    it('should mark a single notification as read', async () => {
      await request(app.getHttpServer())
        .patch(`/notifications/${notificationId}/read`)
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);

      const res = await request(app.getHttpServer())
        .get('/notifications/unread-count')
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);

      // Assuming they only have 1 notification, count should be 0 now.
      expect(res.body.count).toBe(0);
    });

    it('should mark all notifications as read', async () => {
      // For this, let's publish another chapter to get a new notification
      const chapterRes = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({
          title: 'Notif Chapter 2',
          content: '<p>Content</p>',
        });
      const chap2Id = chapterRes.body.id;

      await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chap2Id}/publish`)
        .set('Authorization', `Bearer ${writerToken}`)
        .send({})
        .expect(200);

      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Verify unread count is 1
      const countRes = await request(app.getHttpServer())
        .get('/notifications/unread-count')
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);
      expect(countRes.body.count).toBe(1);

      // Mark all as read
      await request(app.getHttpServer())
        .patch('/notifications/read-all')
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);

      // Verify unread count is 0
      const countResAfter = await request(app.getHttpServer())
        .get('/notifications/unread-count')
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(200);
      expect(countResAfter.body.count).toBe(0);
    });
  });
});
