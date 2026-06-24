import { Inject, Injectable, BadRequestException } from '@nestjs/common';
import type { IMemberRepository } from '@application/library/ports/member.repository.interface';
import type { IBorrowRecordRepository } from '@application/library/ports/borrow-record.repository.interface';
import { ReturnBookDto } from '@infra/http/dto/return-book.dto';

@Injectable()
export class ReturnBookUseCase {
  constructor(
    @Inject('IMemberRepository')
    private readonly memberRepository: IMemberRepository,
    @Inject('IBorrowRecordRepository')
    private readonly borrowRecordRepository: IBorrowRecordRepository,
  ) {}

  async execute(dto: ReturnBookDto) {
    const { memberCode, bookCode } = dto;

    const record = await this.borrowRecordRepository.findActiveByMemberAndBook(memberCode, bookCode);
    if (!record) {
      throw new BadRequestException('This book was not borrowed by this member or is already returned');
    }

    const member = await this.memberRepository.findByCode(memberCode);
    if (!member) throw new BadRequestException('Member not found');

    const originalPenalty = member.penaltyEndDate;

    try {
      member.returnBook(record);

      await this.borrowRecordRepository.save(record);

      if (member.penaltyEndDate !== originalPenalty) {
        await this.memberRepository.save(member);
        return { message: 'Book returned successfully, but member is penalized for late return' };
      }

      return { message: 'Book returned successfully' };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }
}
