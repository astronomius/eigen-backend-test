import { Test, TestingModule } from '@nestjs/testing';
import { Member } from '@domain/library/member.entity';
import { Book } from '@domain/library/book.entity';
import { BorrowRecord } from '@domain/library/borrow-record.entity';
import { BorrowBookUseCase } from '@application/library/use-cases/borrow-book.use-case';
import { ReturnBookUseCase } from '@application/library/use-cases/return-book.use-case';
import { BadRequestException } from '@nestjs/common';

describe('Member Domain & Use Cases', () => {
  describe('Member Entity Logic', () => {
    let member: Member;
    let book: Book;

    beforeEach(() => {
      member = Member.create('M001', 'Angga');
      book = Book.create('JK-45', 'Harry Potter', 'J.K Rowling', 1);
    });

    it('should be allowed to borrow when normal', () => {
      const check = member.canBorrow(book, 0);
      expect(check.allowed).toBe(true);
    });

    it('should NOT be allowed to borrow if penalized', () => {
      const future = new Date();
      future.setDate(future.getDate() + 3);
      member.penaltyEndDate = future;

      const check = member.canBorrow(book, 0);
      expect(check.allowed).toBe(false);
      expect(check.reason).toBe('Member is currently penalized');
    });

    it('should NOT be allowed to borrow more than 2 books', () => {
      const check = member.canBorrow(book, 2);
      expect(check.allowed).toBe(false);
      expect(check.reason).toBe('Member may not borrow more than 2 books');
    });

    it('should apply a 3-day penalty if returned after 7 days', () => {
      const borrowDate = new Date();
      borrowDate.setDate(borrowDate.getDate() - 10);

      const record = BorrowRecord.create(member.code, book.code, borrowDate);
      member.returnBook(record, new Date());

      expect(record.returnedAt).toBeDefined();
      expect(member.penaltyEndDate).toBeDefined();

      const diff = member.penaltyEndDate!.getTime() - new Date().getTime();
      expect(Math.ceil(diff / (1000 * 60 * 60 * 24))).toBe(3);
    });

    it('should NOT apply penalty if returned on time (<= 7 days)', () => {
      const borrowDate = new Date();
      borrowDate.setDate(borrowDate.getDate() - 5);

      const record = BorrowRecord.create(member.code, book.code, borrowDate);
      member.returnBook(record, new Date());

      expect(record.returnedAt).toBeDefined();
      expect(member.penaltyEndDate).toBeNull();
    });
  });

  describe('Use Cases', () => {
    let borrowUseCase: BorrowBookUseCase;
    let returnUseCase: ReturnBookUseCase;

    const mockMember = Member.create('M001', 'Angga');
    const mockBook = Book.create('JK-45', 'Harry Potter', 'J.K Rowling', 1);

    const mockMemberRepository = {
      findByCode: jest.fn().mockResolvedValue(mockMember),
      save: jest.fn().mockResolvedValue(undefined),
    };
    const mockBookRepository = {
      findByCode: jest.fn().mockResolvedValue(mockBook),
    };
    const mockBorrowRecordRepository = {
      findActiveByMember: jest.fn().mockResolvedValue([]),
      findActiveByBook: jest.fn().mockResolvedValue(null),
      findActiveByMemberAndBook: jest.fn().mockResolvedValue(null),
      save: jest.fn().mockResolvedValue(undefined),
    };

    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          BorrowBookUseCase,
          ReturnBookUseCase,
          { provide: 'IMemberRepository', useValue: mockMemberRepository },
          { provide: 'IBookRepository', useValue: mockBookRepository },
          { provide: 'IBorrowRecordRepository', useValue: mockBorrowRecordRepository },
        ],
      }).compile();

      borrowUseCase = module.get<BorrowBookUseCase>(BorrowBookUseCase);
      returnUseCase = module.get<ReturnBookUseCase>(ReturnBookUseCase);
    });

    it('should execute borrow successfully', async () => {
      mockMember.penaltyEndDate = null;
      mockBorrowRecordRepository.findActiveByMember.mockResolvedValue([]);
      mockBorrowRecordRepository.findActiveByBook.mockResolvedValue(null);

      const result = await borrowUseCase.execute({ memberCode: 'M001', bookCode: 'JK-45' });
      expect(result.message).toBe('Book borrowed successfully');
      expect(mockBorrowRecordRepository.save).toHaveBeenCalled();
    });

    it('should throw if book is already borrowed by another member', async () => {
      const existingRecord = new BorrowRecord(1, 'M002', 'JK-45', new Date());
      mockBorrowRecordRepository.findActiveByBook.mockResolvedValue(existingRecord);

      await expect(
        borrowUseCase.execute({ memberCode: 'M001', bookCode: 'JK-45' })
      ).rejects.toThrow(BadRequestException);
    });
  });
});
