import { Book } from '@domain/library/book.entity';

export class BookMapper {
  static toDomain(raw: { code: string; title: string; author: string; stock: number }): Book {
    return new Book(raw.code, raw.title, raw.author, raw.stock);
  }
}
