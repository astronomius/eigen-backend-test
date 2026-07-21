import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import type { StoryStatus } from '@domain/story/story.entity';
import { Type } from 'class-transformer';

export class CreateStoryDto {
  @ApiProperty({ description: 'Story title', example: 'The Galactic Odyssey' })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiProperty({
    description: 'Story description / synopsis',
    example: 'An epic journey across the stars.',
  })
  @IsNotEmpty()
  @IsString()
  description: string;

  @ApiPropertyOptional({
    description: 'Cover image URL',
    example: 'https://example.com/cover.jpg',
  })
  @IsOptional()
  @IsString()
  coverUrl?: string;

  @ApiPropertyOptional({
    description: 'Language code',
    example: 'en',
    default: 'en',
  })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({
    description: 'Whether the story is mature themed',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isMature?: boolean;

  @ApiPropertyOptional({
    description: 'List of genre slugs',
    example: ['sci-fi', 'adventure'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  genres?: string[];
}

export class UpdateStoryDto {
  @ApiPropertyOptional({
    description: 'Updated story title',
    example: 'The Galactic Odyssey II',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    description: 'Updated story description',
    example: 'The epic space journey continues.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Updated cover image URL',
    example: 'https://example.com/cover2.jpg',
  })
  @IsOptional()
  @IsString()
  coverUrl?: string;

  @ApiPropertyOptional({ description: 'Updated language code', example: 'en' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ description: 'Updated mature flag', example: true })
  @IsOptional()
  @IsBoolean()
  isMature?: boolean;

  @ApiPropertyOptional({
    description: 'Updated list of genre slugs',
    example: ['sci-fi', 'adventure', 'fantasy'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  genres?: string[];

  @ApiPropertyOptional({
    description: 'Updated lifecycle status',
    enum: ['DRAFT', 'ONGOING', 'COMPLETED'],
  })
  @IsOptional()
  @IsEnum(['DRAFT', 'ONGOING', 'COMPLETED'])
  status?: 'DRAFT' | 'ONGOING' | 'COMPLETED';
}

export class AddChapterDto {
  @ApiProperty({
    description: 'Chapter title',
    example: 'Chapter 1: The Arrival',
  })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiProperty({
    description: 'Chapter body text',
    example: '<p>The ship landed softly on the red desert sand...</p>',
  })
  @IsNotEmpty()
  @IsString()
  content: string;
}

export class EditChapterDto {
  @ApiProperty({
    description: 'Updated chapter title',
    example: 'Chapter 1: The Soft Landing',
  })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiProperty({
    description: 'Updated chapter content',
    example:
      '<p>The heavy ship landed with a thud on the red desert sand...</p>',
  })
  @IsNotEmpty()
  @IsString()
  content: string;
}

export class BrowseStoriesFiltersDto {
  @ApiPropertyOptional({
    description: 'Limit number of results',
    example: 10,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;

  @ApiPropertyOptional({
    description: 'Page number (1-indexed)',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    description: 'Filter by genre slug',
    example: 'sci-fi',
  })
  @IsOptional()
  @IsString()
  genreSlug?: string;

  @ApiPropertyOptional({ description: 'Filter by language', example: 'en' })
  @IsOptional()
  @IsString()
  language?: string;
}
