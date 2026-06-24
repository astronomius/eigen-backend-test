import { Test, TestingModule } from '@nestjs/testing';
import { CheckBooksUseCase } from '@application/library/use-cases/check-books.use-case';
import { Book } from '@domain/library/book.entity';
import { BorrowRecord } from '@domain/library/borrow-record.entity';

describe('CheckBooksUseCase & Book Domain', () => {
  describe('Book Entity', () => {
    it('should create a book successfully', () => {
      const book = Book.create('JK-45', 'Harry Potter', 'J.K Rowling', 1);
      expect(book.code).toBe('JK-45');
      expect(book.title).toBe('Harry Potter');
      expect(book.stock).toBe(1);
    });

    it('should throw error if code is empty', () => {
      expect(() => Book.create('', 'Title', 'Author')).toThrow('Book code is required');
    });

    it('should throw error if stock is negative', () => {
      expect(() => Book.create('CODE', 'Title', 'Author', -1)).toThrow('Stock cannot be negative');
    });
  });

  describe('CheckBooksUseCase', () => {
    let useCase: CheckBooksUseCase;
    const mockBooks = [
      new Book('JK-45', 'Harry Potter', 'J.K Rowling', 1),
      new Book('SHR-1', 'A Study in Scarlet', 'Arthur Conan Doyle', 1),
    ];
    const mockBorrowRecords = [
      new BorrowRecord(1, 'M001', 'JK-45', new Date()),
    ];

    const mockBookRepository = {
      findAll: jest.fn().mockResolvedValue(mockBooks),
    };

    const mockBorrowRecordRepository = {
      findAllActive: jest.fn().mockResolvedValue(mockBorrowRecords),
    };

    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          CheckBooksUseCase,
          { provide: 'IBookRepository', useValue: mockBookRepository },
          { provide: 'IBorrowRecordRepository', useValue: mockBorrowRecordRepository },
        ],
      }).compile();

      useCase = module.get<CheckBooksUseCase>(CheckBooksUseCase);
    });

    it('should return all books and correctly calculate available stock', async () => {
      const result = await useCase.execute();
      expect(result).toHaveLength(2);
      
      const harry = result.find(b => b.code === 'JK-45');
      expect(harry?.availableStock).toBe(0);

      const scarlet = result.find(b => b.code === 'SHR-1');
      expect(scarlet?.availableStock).toBe(1);
    });
  });
});
