import { Inject, Injectable, BadRequestException } from '@nestjs/common';
import type { IMemberRepository } from '@application/library/ports/member.repository.interface';
import type { IBookRepository } from '@application/library/ports/book.repository.interface';
import type { IBorrowRecordRepository } from '@application/library/ports/borrow-record.repository.interface';
import { BorrowBookDto } from '@infra/http/dto/borrow-book.dto';

@Injectable()
export class BorrowBookUseCase {
  constructor(
    @Inject('IMemberRepository')
    private readonly memberRepository: IMemberRepository,
    @Inject('IBookRepository')
    private readonly bookRepository: IBookRepository,
    @Inject('IBorrowRecordRepository')
    private readonly borrowRecordRepository: IBorrowRecordRepository,
  ) {}

  async execute(dto: BorrowBookDto) {
    const { memberCode, bookCode } = dto;

    const member = await this.memberRepository.findByCode(memberCode);
    if (!member) throw new BadRequestException('Member not found');

    const book = await this.bookRepository.findByCode(bookCode);
    if (!book) throw new BadRequestException('Book not found');

    const bookBorrowed = await this.borrowRecordRepository.findActiveByBook(bookCode);
    if (bookBorrowed) {
      throw new BadRequestException('Book is already borrowed by another member');
    }

    const activeBorrows = await this.borrowRecordRepository.findActiveByMember(memberCode);

    try {
      const borrowRecord = member.borrow(book, activeBorrows.length);
      await this.borrowRecordRepository.save(borrowRecord);
      return { message: 'Book borrowed successfully' };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }
}
