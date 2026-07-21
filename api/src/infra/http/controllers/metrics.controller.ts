import { Controller, Get, Header } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import * as client from 'prom-client';

@ApiTags('metrics')
@Controller('metrics')
export class MetricsController {
  constructor() {
    client.collectDefaultMetrics({
      register: client.register,
    });
  }

  @Get()
  @ApiOperation({ summary: 'Prometheus metrics endpoint' })
  @ApiResponse({
    status: 200,
    description: 'Return Prometheus metrics format.',
  })
  @Header('Content-Type', client.register.contentType)
  async getMetrics(): Promise<string> {
    return client.register.metrics();
  }
}
