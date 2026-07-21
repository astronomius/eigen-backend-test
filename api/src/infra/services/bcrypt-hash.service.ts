import { Injectable } from '@nestjs/common';
import { IHashService } from '@application/common/ports/hash-service.interface';
import * as bcrypt from 'bcrypt';

@Injectable()
export class BcryptHashService implements IHashService {
  private readonly saltRounds = 12;

  async hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, this.saltRounds);
  }

  async compare(plainText: string, hashedText: string): Promise<boolean> {
    return bcrypt.compare(plainText, hashedText);
  }
}
