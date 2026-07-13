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
import multipart from '@fastify/multipart';

describe('File Upload Feature (e2e)', () => {
  let app: NestFastifyApplication;
  let dbService: DbService;

  let writerToken: string;
  let writerId: string;
  let readerToken: string;
  let readerId: string;

  // Create valid magic byte buffers
  const pngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x00,
  ]);
  const jpegBuffer = Buffer.from([
    0xff, 0xd8, 0xff, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  ]);
  
  const webpBuffer = Buffer.alloc(12);
  webpBuffer.write('RIFF', 0);
  webpBuffer.write('WEBP', 8);

  const invalidMagicBytesBuffer = Buffer.from('echo "malicious script content"');

  // 5MB + 100 bytes buffer with valid PNG signature
  const largeBuffer = Buffer.alloc(5 * 1024 * 1024 + 100);
  largeBuffer[0] = 0x89;
  largeBuffer[1] = 0x50;
  largeBuffer[2] = 0x4e;
  largeBuffer[3] = 0x47;
  largeBuffer[4] = 0x0d;
  largeBuffer[5] = 0x0a;
  largeBuffer[6] = 0x1a;
  largeBuffer[7] = 0x0a;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );

    // Register multipart plugin in E2E tests exactly as in main.ts
    await app.register(multipart, {
      limits: {
        fieldNameSize: 100,
        fieldSize: 1000000,
        fields: 10,
        fileSize: 5 * 1024 * 1024, // 5MB Limit
        files: 1,
      },
    });

    await app.init();
    await app.getHttpAdapter().getInstance().ready();

    dbService = app.get<DbService>(DbService);

    // Clean database before starting
    await dbService.db.execute(
      sql`TRUNCATE TABLE users, stories, chapters, follows, story_genres, comments, votes, reading_lists, reading_progress RESTART IDENTITY CASCADE;`,
    );

    // Register Writer
    const writerCreds = {
      username: 'upload_writer',
      email: 'upload_writer@example.com',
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
      username: 'upload_reader',
      email: 'upload_reader@example.com',
      password: 'password123',
    };
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(readerCreds)
      .expect(201);

    const readerLog = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: readerCreds.email, password: readerCreds.password })
      .expect(200);
    readerToken = readerLog.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Upload cover image endpoint (POST /upload/cover)', () => {
    it('should reject reader role from uploading cover', async () => {
      await request(app.getHttpServer())
        .post('/upload/cover')
        .set('Authorization', `Bearer ${readerToken}`)
        .attach('file', pngBuffer, 'cover.png')
        .expect(403);
    });

    it('should allow writer to upload valid PNG cover and return url', async () => {
      const res = await request(app.getHttpServer())
        .post('/upload/cover')
        .set('Authorization', `Bearer ${writerToken}`)
        .attach('file', pngBuffer, 'cover.png')
        .expect(201);

      expect(res.body).toHaveProperty('url');
      expect(res.body.url).toContain('http://localhost:9000/covers/');
      expect(res.body.url).toMatch(/\.png$/);
    });

    it('should reject files larger than 5MB', async () => {
      const res = await request(app.getHttpServer())
        .post('/upload/cover')
        .set('Authorization', `Bearer ${writerToken}`)
        .attach('file', largeBuffer, 'big_cover.png')
        .expect(400);

      expect(res.body.message).toBe('File size exceeds the 5MB limit');
    });

    it('should reject cover upload with invalid magic bytes (spoofed shell script)', async () => {
      const res = await request(app.getHttpServer())
        .post('/upload/cover')
        .set('Authorization', `Bearer ${writerToken}`)
        .attach('file', invalidMagicBytesBuffer, 'normal_image.jpg')
        .expect(400);

      expect(res.body.message).toBe('Only JPEG, PNG, and WebP images are allowed');
    });
  });

  describe('Upload avatar image endpoint (POST /upload/avatar)', () => {
    it('should allow reader to upload valid JPEG avatar and return url', async () => {
      const res = await request(app.getHttpServer())
        .post('/upload/avatar')
        .set('Authorization', `Bearer ${readerToken}`)
        .attach('file', jpegBuffer, 'avatar.jpeg')
        .expect(201);

      expect(res.body).toHaveProperty('url');
      expect(res.body.url).toContain('http://localhost:9000/avatars/');
      expect(res.body.url).toMatch(/\.jpg$/);
    });

    it('should allow reader to upload valid WebP avatar and return url', async () => {
      const res = await request(app.getHttpServer())
        .post('/upload/avatar')
        .set('Authorization', `Bearer ${readerToken}`)
        .attach('file', webpBuffer, 'avatar.webp')
        .expect(201);

      expect(res.body).toHaveProperty('url');
      expect(res.body.url).toContain('http://localhost:9000/avatars/');
      expect(res.body.url).toMatch(/\.webp$/);
    });

    it('should reject avatar upload with invalid magic bytes', async () => {
      const res = await request(app.getHttpServer())
        .post('/upload/avatar')
        .set('Authorization', `Bearer ${readerToken}`)
        .attach('file', invalidMagicBytesBuffer, 'spoofed.png')
        .expect(400);

      expect(res.body.message).toBe('Only JPEG, PNG, and WebP images are allowed');
    });
  });
});
