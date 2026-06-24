import { BorrowRecord } from '@domain/library/borrow-record.entity';

export interface IBorrowRecordRepository {
  findActiveByMember(memberCode: string): Promise<BorrowRecord[]>;
  findActiveByBook(bookCode: string): Promise<BorrowRecord | null>;
  findActiveByMemberAndBook(memberCode: string, bookCode: string): Promise<BorrowRecord | null>;
  save(record: BorrowRecord): Promise<void>;
  findAllActive(): Promise<BorrowRecord[]>;
  countActiveByMember(): Promise<Map<string, number>>;
}
