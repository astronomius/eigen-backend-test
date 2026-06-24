import { Book } from '@domain/library/book.entity';
import { BorrowRecord } from '@domain/library/borrow-record.entity';

export class Member {
  constructor(
    public readonly code: string,
    public readonly name: string,
    public penaltyEndDate: Date | null = null,
  ) {}

  static create(code: string, name: string, penaltyEndDate: Date | null = null): Member {
    if (!code) throw new Error('Member code is required');
    if (!name) throw new Error('Member name is required');
    return new Member(code, name, penaltyEndDate);
  }

  isPenalized(now = new Date()): boolean {
    return this.penaltyEndDate !== null && now < this.penaltyEndDate;
  }

  canBorrow(book: Book, activeBorrowsCount: number, now = new Date()): { allowed: boolean; reason?: string } {
    if (this.isPenalized(now)) {
      return { allowed: false, reason: 'Member is currently penalized' };
    }
    if (activeBorrowsCount >= 2) {
      return { allowed: false, reason: 'Member may not borrow more than 2 books' };
    }
    if (book.stock <= 0) {
      return { allowed: false, reason: 'Book is out of stock' };
    }
    return { allowed: true };
  }

  borrow(book: Book, activeBorrowsCount: number, now = new Date()): BorrowRecord {
    const check = this.canBorrow(book, activeBorrowsCount, now);
    if (!check.allowed) {
      throw new Error(check.reason);
    }
    return BorrowRecord.create(this.code, book.code, now);
  }

  returnBook(record: BorrowRecord, now = new Date()): void {
    if (record.memberCode !== this.code) {
      throw new Error('This borrow record does not belong to this member');
    }
    
    record.returnBook(now);

    const diffTime = Math.abs(now.getTime() - record.borrowedAt.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 7) {
      const penalty = new Date(now);
      penalty.setDate(penalty.getDate() + 3);
      this.penaltyEndDate = penalty;
    }
  }
}
