import { Member } from '@domain/library/member.entity';

export interface IMemberRepository {
  findAll(): Promise<Member[]>;
  findByCode(code: string): Promise<Member | null>;
  save(member: Member): Promise<void>;
}
