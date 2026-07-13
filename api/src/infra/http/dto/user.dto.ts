import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUrl } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({
    description: 'New display name',
    example: 'Jane Smith',
  })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiPropertyOptional({
    description: 'New biography description',
    example: 'Author of Sci-Fi novels.',
  })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiPropertyOptional({
    description: 'New avatar image URL',
    example: 'https://example.com/avatar2.jpg',
  })
  @IsOptional()
  @IsString()
  avatarUrl?: string;
}
