import { Module } from '@nestjs/common';
import { AppController } from './infra/http/controllers/app.controller';
import { AppService } from './app.service';
import { DbModule } from './infra/persistence/drizzle/drizzle.module';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { StoryModule } from './modules/story/story.module';
import { SocialModule } from './modules/social/social.module';
import { HealthModule } from './modules/health/health.module';
import { MetricsModule } from './modules/metrics/metrics.module';
import { RedisModule } from './modules/redis/redis.module';
import { MeilisearchModule } from './modules/meilisearch/meilisearch.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { SecurityModule } from './modules/security/security.module';
import { StorageModule } from './modules/storage/storage.module';
import { MessagingModule } from './infra/messaging/messaging.module';
import { NotificationModule } from './application/notification/notification.module';
@Module({
  imports: [
    DbModule,
    AuthModule,
    UserModule,
    StoryModule,
    SocialModule,
    HealthModule,
    MetricsModule,
    RedisModule,
    MeilisearchModule,
    RealtimeModule,
    SecurityModule,
    StorageModule,
    MessagingModule,
    NotificationModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
