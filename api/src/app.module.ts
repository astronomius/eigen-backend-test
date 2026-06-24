import { Module } from '@nestjs/common';
import { AppController } from './infra/http/controllers/app.controller';
import { AppService } from './app.service';
import { DbModule } from './infra/persistence/drizzle/drizzle.module';
import { BookModule } from './modules/book/book.module';
import { MemberModule } from './modules/member/member.module';
import { HealthModule } from './modules/health/health.module';
import { MetricsModule } from './modules/metrics/metrics.module';

@Module({
  imports: [DbModule, BookModule, MemberModule, HealthModule, MetricsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
