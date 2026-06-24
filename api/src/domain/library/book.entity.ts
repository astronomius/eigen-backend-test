export class Book {
  constructor(
    public readonly code: string,
    public readonly title: string,
    public readonly author: string,
    public readonly stock: number,
  ) {}

  static create(code: string, title: string, author: string, stock = 1): Book {
    if (!code) throw new Error('Book code is required');
    if (!title) throw new Error('Book title is required');
    if (stock < 0) throw new Error('Stock cannot be negative');
    return new Book(code, title, author, stock);
  }
}
