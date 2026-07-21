import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsInt,
  Min,
  IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCommentDto {
  @ApiProperty({
    description: 'Comment body content (HTML tags will be stripped)',
    example: 'Wow, what a cliffhanger!',
  })
  @IsNotEmpty()
  @IsString()
  content: string;

  @ApiPropertyOptional({
    description: 'UUID of the parent comment being replied to',
    example: 'd3b07384-d113-4ec5-a587-0b1e32717088',
  })
  @IsOptional()
  @IsUUID()
  parentId?: string;
}

export class EditCommentDto {
  @ApiProperty({
    description: 'Updated comment content',
    example: 'My updated reaction to this chapter.',
  })
  @IsNotEmpty()
  @IsString()
  content: string;
}

export class CommentQueryDto {
  @ApiPropertyOptional({
    description: 'Limit number of comments returned',
    example: 10,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Base64 encoded cursor for pagination',
    example: 'MjAyNi0wNi0yOVQxNjo0MjoyNlo=',
  })
  @IsOptional()
  @IsString()
  cursor?: string;
}
