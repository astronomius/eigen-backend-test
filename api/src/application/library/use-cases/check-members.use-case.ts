import { Inject, Injectable } from '@nestjs/common';
import type { IMemberRepository } from '@application/library/ports/member.repository.interface';
import type { IBorrowRecordRepository } from '@application/library/ports/borrow-record.repository.interface';

@Injectable()
export class CheckMembersUseCase {
  constructor(
    @Inject('IMemberRepository')
    private readonly memberRepository: IMemberRepository,
    @Inject('IBorrowRecordRepository')
    private readonly borrowRecordRepository: IBorrowRecordRepository,
  ) {}

  async execute() {
    const allMembers = await this.memberRepository.findAll();
    const activeBorrowsCountMap = await this.borrowRecordRepository.countActiveByMember();

    return allMembers.map((member) => ({
      code: member.code,
      name: member.name,
      penaltyEndDate: member.penaltyEndDate,
      borrowedCount: activeBorrowsCountMap.get(member.code) || 0,
    }));
  }
}
