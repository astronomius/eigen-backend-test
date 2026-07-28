import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { drizzle, PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

@Injectable()
export class DbService implements OnModuleInit, OnModuleDestroy {
  public db: PostgresJsDatabase<typeof schema>;
  private sql: postgres.Sql;

  constructor() {}

  async onModuleInit() {
    const connectionString =
      process.env.DATABASE_URL ||
      'postgresql://eigen_user:eigen_password@localhost:5432/eigen_library_db';
    this.sql = postgres(connectionString);
    this.db = drizzle(this.sql, { schema });
  }

  async onModuleDestroy() {
    if (this.sql) {
      await this.sql.end({ timeout: 5 });
    }
  }
}
