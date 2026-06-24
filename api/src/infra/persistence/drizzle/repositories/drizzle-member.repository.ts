import { Injectable } from '@nestjs/common';
import { IMemberRepository } from '@application/library/ports/member.repository.interface';
import { Member } from '@domain/library/member.entity';
import { DbService } from '@infra/persistence/drizzle/drizzle.service';
import { members } from '@infra/persistence/drizzle/schema';
import { eq } from 'drizzle-orm';
import { MemberMapper } from '../mappers/member.mapper';

@Injectable()
export class DrizzleMemberRepository implements IMemberRepository {
  constructor(private readonly dbService: DbService) {}

  async findAll(): Promise<Member[]> {
    const rawMembers = await this.dbService.db.select().from(members);
    return rawMembers.map(MemberMapper.toDomain);
  }

  async findByCode(code: string): Promise<Member | null> {
    const [rawMember] = await this.dbService.db
      .select()
      .from(members)
      .where(eq(members.code, code));
    if (!rawMember) return null;
    return MemberMapper.toDomain(rawMember);
  }

  async save(member: Member): Promise<void> {
    const [existing] = await this.dbService.db
      .select()
      .from(members)
      .where(eq(members.code, member.code));

    if (existing) {
      await this.dbService.db
        .update(members)
        .set({
          name: member.name,
          penaltyEndDate: member.penaltyEndDate,
        })
        .where(eq(members.code, member.code));
    } else {
      await this.dbService.db.insert(members).values({
        code: member.code,
        name: member.name,
        penaltyEndDate: member.penaltyEndDate,
      });
    }
  }
}
