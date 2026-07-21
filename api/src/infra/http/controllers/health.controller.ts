import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { DbService } from '@infra/persistence/drizzle/drizzle.service';
import { sql } from 'drizzle-orm';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly dbService: DbService) {}

  @Get('live')
  @ApiOperation({
    summary: 'Liveness probe to check if the application is running',
  })
  @ApiResponse({ status: 200, description: 'Application is alive.' })
  live() {
    return { status: 'UP' };
  }

  @Get('ready')
  @ApiOperation({
    summary:
      'Readiness probe to check if the application dependencies are healthy',
  })
  @ApiResponse({
    status: 200,
    description: 'Application and database are ready.',
  })
  @ApiResponse({ status: 503, description: 'Database is unhealthy.' })
  async ready() {
    try {
      await this.dbService.db.execute(sql`SELECT 1`);
      return {
        status: 'UP',
        components: {
          database: { status: 'UP' },
        },
      };
    } catch (error) {
      throw new ServiceUnavailableException({
        status: 'DOWN',
        components: {
          database: { status: 'DOWN', message: error.message },
        },
      });
    }
  }
}
