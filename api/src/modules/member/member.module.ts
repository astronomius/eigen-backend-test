import { Module } from '@nestjs/common';
import { MemberController } from '../../infra/http/controllers/member.controller';
import { CheckMembersUseCase } from '@application/library/use-cases/check-members.use-case';
import { BorrowBookUseCase } from '@application/library/use-cases/borrow-book.use-case';
import { ReturnBookUseCase } from '@application/library/use-cases/return-book.use-case';
import { DrizzleMemberRepository } from '@infra/persistence/drizzle/repositories/drizzle-member.repository';
import { DrizzleBookRepository } from '@infra/persistence/drizzle/repositories/drizzle-book.repository';
import { DrizzleBorrowRecordRepository } from '@infra/persistence/drizzle/repositories/drizzle-borrow-record.repository';

@Module({
  controllers: [MemberController],
  providers: [
    CheckMembersUseCase,
    BorrowBookUseCase,
    ReturnBookUseCase,
    {
      provide: 'IMemberRepository',
      useClass: DrizzleMemberRepository,
    },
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
export class MemberModule {}
