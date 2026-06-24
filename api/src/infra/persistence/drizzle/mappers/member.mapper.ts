import { Member } from '@domain/library/member.entity';

export class MemberMapper {
  static toDomain(raw: { code: string; name: string; penaltyEndDate: Date | null }): Member {
    return new Member(raw.code, raw.name, raw.penaltyEndDate);
  }
}
