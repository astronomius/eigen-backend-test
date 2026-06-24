import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { CheckMembersUseCase } from '@application/library/use-cases/check-members.use-case';
import { BorrowBookUseCase } from '@application/library/use-cases/borrow-book.use-case';
import { ReturnBookUseCase } from '@application/library/use-cases/return-book.use-case';
import { BorrowBookDto } from '../dto/borrow-book.dto';
import { ReturnBookDto } from '../dto/return-book.dto';

@ApiTags('members')
@Controller('members')
export class MemberController {
  constructor(
    private readonly checkMembersUseCase: CheckMembersUseCase,
    private readonly borrowBookUseCase: BorrowBookUseCase,
    private readonly returnBookUseCase: ReturnBookUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Check all existing members' })
  @ApiResponse({ status: 200, description: 'Return all members.' })
  async checkMembers() {
    return this.checkMembersUseCase.execute();
  }

  @Post('borrow')
  @ApiOperation({ summary: 'Borrow a book' })
  @ApiBody({ type: BorrowBookDto })
  @ApiResponse({ status: 201, description: 'Book borrowed successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request (e.g. limit reached, book unavailable).' })
  async borrowBook(@Body() dto: BorrowBookDto) {
    return this.borrowBookUseCase.execute(dto);
  }

  @Post('return')
  @ApiOperation({ summary: 'Return a book' })
  @ApiBody({ type: ReturnBookDto })
  @ApiResponse({ status: 201, description: 'Book returned successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request (e.g. not borrowed by member).' })
  async returnBook(@Body() dto: ReturnBookDto) {
    return this.returnBookUseCase.execute(dto);
  }
}
