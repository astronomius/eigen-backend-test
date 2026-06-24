import { Injectable } from '@nestjs/common';
import { IBookRepository } from '@application/library/ports/book.repository.interface';
import { Book } from '@domain/library/book.entity';
import { DbService } from '@infra/persistence/drizzle/drizzle.service';
import { books } from '@infra/persistence/drizzle/schema';
import { eq } from 'drizzle-orm';
import { BookMapper } from '../mappers/book.mapper';

@Injectable()
export class DrizzleBookRepository implements IBookRepository {
  constructor(private readonly dbService: DbService) {}

  async findAll(): Promise<Book[]> {
    const rawBooks = await this.dbService.db.select().from(books);
    return rawBooks.map(BookMapper.toDomain);
  }

  async findByCode(code: string): Promise<Book | null> {
    const [rawBook] = await this.dbService.db
      .select()
      .from(books)
      .where(eq(books.code, code));
    if (!rawBook) return null;
    return BookMapper.toDomain(rawBook);
  }
}
