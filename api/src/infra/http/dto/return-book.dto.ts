import { ApiProperty } from '@nestjs/swagger';

export class ReturnBookDto {
  @ApiProperty({ example: 'M001', description: 'The member code' })
  memberCode: string;

  @ApiProperty({ example: 'JK-45', description: 'The book code' })
  bookCode: string;
}
