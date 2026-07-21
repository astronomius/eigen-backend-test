import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { IEventPublisher } from '@application/common/ports/event-publisher.interface';
import type { ITokenService } from '@application/common/ports/token-service.interface';


@WebSocketGateway({
  cors: { origin: '*' },
})
@Injectable()
export class WebSocketGatewayImpl implements OnGatewayConnection, OnGatewayDisconnect, IEventPublisher {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(WebSocketGatewayImpl.name);

  constructor(
    @Inject('ITokenService')
    private readonly tokenService: ITokenService,
  ) {}

  async handleConnection(client: Socket) {
    const token = client.handshake.query.token as string;
    if (!token) {
      this.logger.log(`Disconnecting client ${client.id}: No token provided`);
      client.disconnect(true);
      return;
    }

    try {
      const payload = await this.tokenService.verifyAccessToken(token);
      client.data = { userId: payload.sub };
      
      const roomName = `user:${payload.sub}`;
      await client.join(roomName);
      this.logger.log(`Client ${client.id} authenticated as user ${payload.sub} and joined room ${roomName}`);
    } catch (err) {
      this.logger.log(`Disconnecting client ${client.id}: Invalid token`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client ${client.id} disconnected`);
  }

  @SubscribeMessage('join-chapter')
  async handleJoinChapter(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chapterId: string },
  ) {
    if (data && data.chapterId) {
      const roomName = `chapter:${data.chapterId}`;
      await client.join(roomName);
      this.logger.log(`Client ${client.id} joined room ${roomName}`);
    }
  }

  @SubscribeMessage('leave-chapter')
  async handleLeaveChapter(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chapterId: string },
  ) {
    if (data && data.chapterId) {
      const roomName = `chapter:${data.chapterId}`;
      await client.leave(roomName);
      this.logger.log(`Client ${client.id} left room ${roomName}`);
    }
  }

  async publishNewChapter(payload: {
    storyId: string;
    storyTitle: string;
    chapterId: string;
    chapterTitle: string;
    authorName: string;
    followerIds: string[];
  }): Promise<void> {
    for (const followerId of payload.followerIds) {
      const roomName = `user:${followerId}`;
      this.server.to(roomName).emit('new-chapter', {
        storyId: payload.storyId,
        storyTitle: payload.storyTitle,
        chapterId: payload.chapterId,
        chapterTitle: payload.chapterTitle,
        authorName: payload.authorName,
        publishedAt: new Date().toISOString(),
      });
    }
  }

  async publishNewComment(
    chapterId: string,
    payload: {
      id: string;
      content: string;
      username: string;
      createdAt: Date;
    },
  ): Promise<void> {
    const roomName = `chapter:${chapterId}`;
    this.server.to(roomName).emit('new-comment', payload);
  }

  async publishNewVote(
    authorId: string,
    payload: {
      storyId: string;
      storyTitle: string;
      voterName: string;
      newVoteCount: number;
    },
  ): Promise<void> {
    const roomName = `user:${authorId}`;
    this.server.to(roomName).emit('new-vote', payload);
  }

  async publishNewFollower(
    followingId: string,
    payload: {
      followerId: string;
      followerUsername: string;
      followersCount: number;
    },
  ): Promise<void> {
    const roomName = `user:${followingId}`;
    this.server.to(roomName).emit('new-follower', payload);
  }
}
