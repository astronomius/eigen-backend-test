import { Book } from '@domain/library/book.entity';

export interface IBookRepository {
  findAll(): Promise<Book[]>;
  findByCode(code: string): Promise<Book | null>;
}
