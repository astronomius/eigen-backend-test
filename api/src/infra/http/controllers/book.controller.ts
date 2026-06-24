import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CheckBooksUseCase } from '@application/library/use-cases/check-books.use-case';

@ApiTags('books')
@Controller('books')
export class BookController {
  constructor(private readonly checkBooksUseCase: CheckBooksUseCase) {}

  @Get()
  @ApiOperation({ summary: 'Check all existing books and quantities' })
  @ApiResponse({ status: 200, description: 'Return all books.' })
  async checkBooks() {
    return this.checkBooksUseCase.execute();
  }
}
