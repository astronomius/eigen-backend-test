import { Module } from '@nestjs/common';
import { MetricsController } from '../../infra/http/controllers/metrics.controller';
import { TrendingConsumer } from '../../infra/messaging/consumers/trending.consumer';

@Module({
  controllers: [MetricsController],
  providers: [TrendingConsumer],
})
export class MetricsModule {}
