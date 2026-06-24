export class BorrowRecord {
  constructor(
    public readonly id: number | null,
    public readonly memberCode: string,
    public readonly bookCode: string,
    public readonly borrowedAt: Date,
    public returnedAt: Date | null = null,
  ) {}

  static create(memberCode: string, bookCode: string, borrowedAt = new Date()): BorrowRecord {
    return new BorrowRecord(null, memberCode, bookCode, borrowedAt);
  }

  isReturned(): boolean {
    return this.returnedAt !== null;
  }

  returnBook(returnedAt = new Date()): void {
    if (this.isReturned()) {
      throw new Error('Book is already returned');
    }
    this.returnedAt = returnedAt;
  }
}
