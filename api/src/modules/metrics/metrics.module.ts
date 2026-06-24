import { Module } from '@nestjs/common';
import { MetricsController } from '../../infra/http/controllers/metrics.controller';

@Module({
  controllers: [MetricsController],
})
export class MetricsModule {}
