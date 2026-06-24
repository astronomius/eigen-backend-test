import { BorrowRecord } from '@domain/library/borrow-record.entity';

export class BorrowRecordMapper {
  static toDomain(raw: {
    id: number;
    memberCode: string;
    bookCode: string;
    borrowedAt: Date;
    returnedAt: Date | null;
  }): BorrowRecord {
    return new BorrowRecord(
      raw.id,
      raw.memberCode,
      raw.bookCode,
      raw.borrowedAt,
      raw.returnedAt,
    );
  }

  static toPersistence(domain: BorrowRecord) {
    return {
      id: domain.id !== null ? domain.id : undefined,
      memberCode: domain.memberCode,
      bookCode: domain.bookCode,
      borrowedAt: domain.borrowedAt,
      returnedAt: domain.returnedAt,
    };
  }
}
