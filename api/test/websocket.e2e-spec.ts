import { Test, TestingModule } from '@nestjs/testing';
import {
  NestFastifyApplication,
  FastifyAdapter,
} from '@nestjs/platform-fastify';
import { IoAdapter } from '@nestjs/platform-socket.io';
import request from 'supertest';
import { io, Socket as ClientSocket } from 'socket.io-client';
import { AppModule } from './../src/app.module';
import { DbService } from '../src/infra/persistence/drizzle/drizzle.service';
import { sql, eq } from 'drizzle-orm';
import { users } from '../src/infra/persistence/drizzle/schema';

describe('WebSocket Gateway (e2e)', () => {
  let app: NestFastifyApplication;
  let dbService: DbService;
  let port: number;

  let writerToken: string;
  let writerId: string;
  let reader1Token: string;
  let reader1Id: string;
  let reader2Token: string;
  let reader2Id: string;

  let storyId: string;
  let chapterId: string;

  const sockets: ClientSocket[] = [];

  const connectSocket = (token?: string): Promise<ClientSocket> => {
    return new Promise((resolve, reject) => {
      const query = token ? { token } : {};
      const socket = io(`http://127.0.0.1:${port}`, {
        query,
        transports: ['websocket'],
        forceNew: true,
        reconnection: false,
      });

      sockets.push(socket);

      let resolved = false;

      socket.on('connect', () => {
        setTimeout(() => {
          if (!resolved) {
            if (socket.connected) {
              resolved = true;
              resolve(socket);
            } else {
              resolved = true;
              reject(new Error('Disconnected immediately after connection'));
            }
          }
        }, 250);
      });

      socket.on('connect_error', (error) => {
        if (!resolved) {
          resolved = true;
          reject(error);
        }
      });

      socket.on('disconnect', (reason) => {
        if (!resolved) {
          resolved = true;
          reject(new Error(`Disconnected: ${reason}`));
        }
      });
    });
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );
    app.useWebSocketAdapter(new IoAdapter(app));
    await app.init();
    await app.listen(0, '127.0.0.1');

    const address = app.getHttpServer().address();
    port = typeof address === 'string' ? 0 : address.port;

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

    // Register Writer
    const writerCreds = {
      username: 'ws_writer',
      email: 'ws_writer@example.com',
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

    // Register Reader 1
    const reader1Creds = {
      username: 'ws_reader1',
      email: 'ws_reader1@example.com',
      password: 'password123',
    };
    const reader1Reg = await request(app.getHttpServer())
      .post('/auth/register')
      .send(reader1Creds)
      .expect(201);
    reader1Id = reader1Reg.body.id;

    const reader1Log = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: reader1Creds.email, password: reader1Creds.password })
      .expect(200);
    reader1Token = reader1Log.body.accessToken;

    // Register Reader 2
    const reader2Creds = {
      username: 'ws_reader2',
      email: 'ws_reader2@example.com',
      password: 'password123',
    };
    const reader2Reg = await request(app.getHttpServer())
      .post('/auth/register')
      .send(reader2Creds)
      .expect(201);
    reader2Id = reader2Reg.body.id;

    const reader2Log = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: reader2Creds.email, password: reader2Creds.password })
      .expect(200);
    reader2Token = reader2Log.body.accessToken;

    // Create an ongoing story and published chapter
    const storyRes = await request(app.getHttpServer())
      .post('/story')
      .set('Authorization', `Bearer ${writerToken}`)
      .send({
        title: 'WS Story',
        description: 'Story for WebSocket tests.',
        genres: ['fantasy'],
      })
      .expect(201);
    storyId = storyRes.body.id;

    await request(app.getHttpServer())
      .patch(`/story/${storyId}`)
      .set('Authorization', `Bearer ${writerToken}`)
      .send({ status: 'ONGOING' })
      .expect(200);

    const chapterRes = await request(app.getHttpServer())
      .post(`/story/${storyId}/chapter`)
      .set('Authorization', `Bearer ${writerToken}`)
      .send({
        title: 'Chapter 1',
        content: '<p>WS Chapter content.</p>',
      })
      .expect(201);
    chapterId = chapterRes.body.id;

    await request(app.getHttpServer())
      .post(`/story/${storyId}/chapter/${chapterId}/publish`)
      .set('Authorization', `Bearer ${writerToken}`)
      .send({})
      .expect(200);
  });

  afterAll(async () => {
    for (const socket of sockets) {
      if (socket.connected) {
        socket.disconnect();
      }
    }
    await app.close();
  });

  describe('WebSocket Handshake & Auth', () => {
    it('should accept connection with a valid token', async () => {
      const socket = await connectSocket(reader1Token);
      expect(socket.connected).toBe(true);
    });

    it('should reject connection with an invalid token', async () => {
      const badConnect = connectSocket('invalid_token');
      await expect(badConnect).rejects.toThrow();
    });

    it('should reject connection with no token', async () => {
      const badConnect = connectSocket(undefined);
      await expect(badConnect).rejects.toThrow();
    });
  });

  describe('WebSocket Rooms & Event Broadcast', () => {
    it('should broadcast comment event to clients in the chapter room', async () => {
      // Connect Reader 1 and join room
      const client1 = await connectSocket(reader1Token);
      client1.emit('join-chapter', { chapterId });

      // Connect Reader 2 and join room
      const client2 = await connectSocket(reader2Token);
      client2.emit('join-chapter', { chapterId });

      // Setup promise to wait for the broadcasted new-comment event on Client 2
      const eventReceivedPromise = new Promise<any>((resolve) => {
        client2.on('new-comment', (payload) => {
          resolve(payload);
        });
      });

      // Post comment as Reader 1 via HTTP API
      const commentRes = await request(app.getHttpServer())
        .post(`/story/${storyId}/chapter/${chapterId}/comment`)
        .set('Authorization', `Bearer ${reader1Token}`)
        .send({
          content: 'This is a real-time comment broadcast test!',
        })
        .expect(201);

      // Wait for Client 2 to receive the broadcasted event
      const payload = await eventReceivedPromise;

      expect(payload).toBeDefined();
      expect(payload.id).toBe(commentRes.body.id);
      expect(payload.content).toBe('This is a real-time comment broadcast test!');
      expect(payload.username).toBe('ws_reader1');
    });
  });
});
