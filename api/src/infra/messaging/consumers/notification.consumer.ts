import { Injectable, Logger, Inject } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import type { DomainEvent } from '../../../domain/core/events/domain-event.interface';
import { NOTIFICATION_REPOSITORY } from '../../../domain/notification/repositories/notification.repository.interface';
import type { INotificationRepository } from '../../../domain/notification/repositories/notification.repository.interface';
import { Notification } from '../../../domain/notification/entities/notification.entity';
import { WebSocketGatewayImpl } from '../../realtime/websocket.gateway';
import { randomUUID } from 'crypto';

@Injectable()
export class NotificationConsumer {
  private readonly logger = new Logger(NotificationConsumer.name);

  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: INotificationRepository,
    private readonly websocketGateway: WebSocketGatewayImpl,
    // Note: in a real implementation we would inject IFollowerRepository to fetch followers
    // For this test/blueprint implementation, we'll assume the followers are passed in the payload or we mock them.
  ) {}

  @RabbitSubscribe({
    exchange: 'notifications',
    routingKey: 'notification.chapter.published',
    queue: 'notification.new-chapter',
    queueOptions: {
      deadLetterExchange: 'notifications.dlx',
      deadLetterRoutingKey: 'notification.chapter.published',
    },
  })
  public async handleChapterPublished(msg: DomainEvent<any>) {
    this.logger.log(`Handling notification.chapter.published: ${msg.metadata?.correlationId}`);
    try {
      const { storyId, storyTitle, chapterId, chapterTitle, authorName, followerIds } = msg.payload;

      if (!followerIds || !Array.isArray(followerIds)) return;

      const notifications = followerIds.map((followerId: string) => 
        Notification.create({
          id: randomUUID(),
          userId: followerId,
          type: 'NEW_CHAPTER',
          title: `New Chapter: ${storyTitle}`,
          body: `${authorName} has published a new chapter: ${chapterTitle}`,
          referenceId: chapterId,
          referenceType: 'chapter',
        })
      );

      await this.notificationRepository.saveBulk(notifications);

      await this.websocketGateway.publishNewChapter({
        storyId,
        storyTitle,
        chapterId,
        chapterTitle,
        authorName,
        followerIds,
      });
    } catch (err) {
      this.logger.error(`Error processing chapter published notification`, err);
      throw err; // Will Nack and send to DLQ
    }
  }

  @RabbitSubscribe({
    exchange: 'notifications',
    routingKey: 'notification.story.voted',
    queue: 'notification.new-vote',
    queueOptions: {
      deadLetterExchange: 'notifications.dlx',
      deadLetterRoutingKey: 'notification.story.voted',
    },
  })
  public async handleStoryVoted(msg: DomainEvent<any>) {
    this.logger.log(`Handling notification.story.voted: ${msg.metadata?.correlationId}`);
    try {
      const { authorId, storyId, storyTitle, voterName, newVoteCount } = msg.payload;

      const notification = Notification.create({
        id: randomUUID(),
        userId: authorId,
        type: 'NEW_VOTE',
        title: `New Vote on ${storyTitle}`,
        body: `${voterName} voted on your story. Total votes: ${newVoteCount}`,
        referenceId: storyId,
        referenceType: 'story',
      });

      await this.notificationRepository.save(notification);

      await this.websocketGateway.publishNewVote(authorId, {
        storyId,
        storyTitle,
        voterName,
        newVoteCount,
      });
    } catch (err) {
      this.logger.error(`Error processing story voted notification`, err);
      throw err;
    }
  }

  @RabbitSubscribe({
    exchange: 'notifications',
    routingKey: 'notification.chapter.commented',
    queue: 'notification.new-comment',
    queueOptions: {
      deadLetterExchange: 'notifications.dlx',
      deadLetterRoutingKey: 'notification.chapter.commented',
    },
  })
  public async handleChapterCommented(msg: DomainEvent<any>) {
    this.logger.log(`Handling notification.chapter.commented: ${msg.metadata?.correlationId}`);
    try {
      const { id, chapterId, content, username, createdAt, authorId } = msg.payload;
      
      const notification = Notification.create({
        id: randomUUID(),
        userId: authorId,
        type: 'NEW_COMMENT',
        title: `New comment from ${username}`,
        body: content,
        referenceId: id,
        referenceType: 'comment',
      });

      await this.notificationRepository.save(notification);

      await this.websocketGateway.publishNewComment(chapterId, {
        id,
        content,
        username,
        createdAt: new Date(createdAt),
      });
    } catch (err) {
      this.logger.error(`Error processing chapter commented notification`, err);
      throw err;
    }
  }

  @RabbitSubscribe({
    exchange: 'notifications',
    routingKey: 'notification.comment.replied',
    queue: 'notification.new-reply',
    queueOptions: {
      deadLetterExchange: 'notifications.dlx',
      deadLetterRoutingKey: 'notification.comment.replied',
    },
  })
  public async handleCommentReplied(msg: DomainEvent<any>) {
    this.logger.log(`Handling notification.comment.replied: ${msg.metadata?.correlationId}`);
    try {
      const { id, chapterId, content, username, createdAt, parentAuthorId } = msg.payload;
      
      const notification = Notification.create({
        id: randomUUID(),
        userId: parentAuthorId,
        type: 'COMMENT_REPLY',
        title: `New reply from ${username}`,
        body: content,
        referenceId: id,
        referenceType: 'comment',
      });

      await this.notificationRepository.save(notification);
    } catch (err) {
      this.logger.error(`Error processing comment replied notification`, err);
      throw err;
    }
  }

  @RabbitSubscribe({
    exchange: 'notifications',
    routingKey: 'notification.user.followed',
    queue: 'notification.new-follower',
    queueOptions: {
      deadLetterExchange: 'notifications.dlx',
      deadLetterRoutingKey: 'notification.user.followed',
    },
  })
  public async handleUserFollowed(msg: DomainEvent<any>) {
    this.logger.log(`Handling notification.user.followed: ${msg.metadata?.correlationId}`);
    try {
      const { followingId, followerId, followerUsername, followersCount } = msg.payload;
      
      const notification = Notification.create({
        id: randomUUID(),
        userId: followingId,
        type: 'NEW_FOLLOWER',
        title: `New Follower`,
        body: `${followerUsername} started following you`,
        referenceId: followerId,
        referenceType: 'user',
      });

      await this.notificationRepository.save(notification);

      await this.websocketGateway.publishNewFollower(followingId, {
        followerId,
        followerUsername,
        followersCount,
      });
    } catch (err) {
      this.logger.error(`Error processing user followed notification`, err);
      throw err;
    }
  }
}
