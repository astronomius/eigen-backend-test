import { Inject, Injectable } from '@nestjs/common';
import type { IBookRepository } from '@application/library/ports/book.repository.interface';
import type { IBorrowRecordRepository } from '@application/library/ports/borrow-record.repository.interface';

@Injectable()
export class CheckBooksUseCase {
  constructor(
    @Inject('IBookRepository')
    private readonly bookRepository: IBookRepository,
    @Inject('IBorrowRecordRepository')
    private readonly borrowRecordRepository: IBorrowRecordRepository,
  ) {}

  async execute() {
    const allBooks = await this.bookRepository.findAll();
    const activeBorrows = await this.borrowRecordRepository.findAllActive();
    const borrowedBookCodes = new Set(activeBorrows.map((b) => b.bookCode));

    return allBooks.map((book) => {
      const isBorrowed = borrowedBookCodes.has(book.code);
      return {
        code: book.code,
        title: book.title,
        author: book.author,
        stock: book.stock,
        availableStock: isBorrowed ? 0 : book.stock,
      };
    });
  }
}
