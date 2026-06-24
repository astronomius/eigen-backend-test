import { Injectable } from '@nestjs/common';
import { IBorrowRecordRepository } from '@application/library/ports/borrow-record.repository.interface';
import { BorrowRecord } from '@domain/library/borrow-record.entity';
import { DbService } from '@infra/persistence/drizzle/drizzle.service';
import { borrowRecords } from '@infra/persistence/drizzle/schema';
import { eq, isNull, and, count } from 'drizzle-orm';
import { BorrowRecordMapper } from '../mappers/borrow-record.mapper';

@Injectable()
export class DrizzleBorrowRecordRepository implements IBorrowRecordRepository {
  constructor(private readonly dbService: DbService) {}

  async findActiveByMember(memberCode: string): Promise<BorrowRecord[]> {
    const raw = await this.dbService.db
      .select()
      .from(borrowRecords)
      .where(and(eq(borrowRecords.memberCode, memberCode), isNull(borrowRecords.returnedAt)));
    return raw.map(BorrowRecordMapper.toDomain);
  }

  async findActiveByBook(bookCode: string): Promise<BorrowRecord | null> {
    const [raw] = await this.dbService.db
      .select()
      .from(borrowRecords)
      .where(and(eq(borrowRecords.bookCode, bookCode), isNull(borrowRecords.returnedAt)));
    if (!raw) return null;
    return BorrowRecordMapper.toDomain(raw);
  }

  async findActiveByMemberAndBook(memberCode: string, bookCode: string): Promise<BorrowRecord | null> {
    const [raw] = await this.dbService.db
      .select()
      .from(borrowRecords)
      .where(
        and(
          eq(borrowRecords.memberCode, memberCode),
          eq(borrowRecords.bookCode, bookCode),
          isNull(borrowRecords.returnedAt),
        ),
      );
    if (!raw) return null;
    return BorrowRecordMapper.toDomain(raw);
  }

  async save(record: BorrowRecord): Promise<void> {
    const persistence = BorrowRecordMapper.toPersistence(record);
    if (persistence.id) {
      await this.dbService.db
        .update(borrowRecords)
        .set(persistence)
        .where(eq(borrowRecords.id, persistence.id));
    } else {
      await this.dbService.db.insert(borrowRecords).values(persistence);
    }
  }

  async findAllActive(): Promise<BorrowRecord[]> {
    const raw = await this.dbService.db
      .select()
      .from(borrowRecords)
      .where(isNull(borrowRecords.returnedAt));
    return raw.map(BorrowRecordMapper.toDomain);
  }

  async countActiveByMember(): Promise<Map<string, number>> {
    const borrowCounts = await this.dbService.db
      .select({
        memberCode: borrowRecords.memberCode,
        count: count(borrowRecords.id),
      })
      .from(borrowRecords)
      .where(isNull(borrowRecords.returnedAt))
      .groupBy(borrowRecords.memberCode);

    return new Map(borrowCounts.map((b) => [b.memberCode, Number(b.count)]));
  }
}
