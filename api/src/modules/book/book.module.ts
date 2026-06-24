import { Module } from '@nestjs/common';
import { BookController } from '../../infra/http/controllers/book.controller';
import { CheckBooksUseCase } from '@application/library/use-cases/check-books.use-case';
import { DrizzleBookRepository } from '@infra/persistence/drizzle/repositories/drizzle-book.repository';
import { DrizzleBorrowRecordRepository } from '@infra/persistence/drizzle/repositories/drizzle-borrow-record.repository';

@Module({
  controllers: [BookController],
  providers: [
    CheckBooksUseCase,
    {
      provide: 'IBookRepository',
      useClass: DrizzleBookRepository,
    },
    {
      provide: 'IBorrowRecordRepository',
      useClass: DrizzleBorrowRecordRepository,
    },
  ],
})
export class BookModule {}
