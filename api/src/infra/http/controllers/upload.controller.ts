import { RateLimit } from '../../security/rate-limit.decorator';
import {
  Controller,
  Post,
  UseGuards,
  Req,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../guards/roles.decorator';
import type { IStorageService } from '@application/common/ports/storage.interface';


@ApiTags('Upload')
@Controller('upload')
@RateLimit({ tier: 'READ' })
export class UploadController {
  constructor(
    @Inject('IStorageService')
    private readonly storageService: IStorageService,
  ) {}

  @Post('cover')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('WRITER', 'ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload story cover image' })
  @ApiResponse({ status: 201, description: 'Cover uploaded successfully' })
  async uploadCover(@Req() req: any) {
    return this.processUpload(req, 'covers');
  }

  @Post('avatar')
  @RateLimit({ tier: 'WRITE' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload user profile avatar' })
  @ApiResponse({ status: 201, description: 'Avatar uploaded successfully' })
  async uploadAvatar(@Req() req: any) {
    return this.processUpload(req, 'avatars');
  }

  private async processUpload(req: any, bucketName: string) {
    if (!req.file) {
      throw new BadRequestException('No file uploaded');
    }

    let data;
    try {
      data = await req.file();
    } catch (err: any) {
      throw new BadRequestException(err.message || 'File upload failed');
    }

    if (!data || !data.file) {
      throw new BadRequestException('No file uploaded');
    }

    let fileBuffer: Buffer;
    try {
      fileBuffer = await data.toBuffer();
    } catch (err: any) {
      if (
        err.code === 'FST_REQ_FILE_TOO_LARGE' ||
        err.message?.toLowerCase().includes('limit') ||
        err.message?.toLowerCase().includes('large')
      ) {
        throw new BadRequestException('File size exceeds the 5MB limit');
      }
      throw new BadRequestException(err.message || 'File upload failed');
    }

    if (fileBuffer.length > 5 * 1024 * 1024) {
      throw new BadRequestException('File size exceeds the 5MB limit');
    }

    const mimeType = this.detectMimeType(fileBuffer);
    if (!mimeType) {
      throw new BadRequestException('Only JPEG, PNG, and WebP images are allowed');
    }

    let ext = 'jpg';
    if (mimeType === 'image/png') ext = 'png';
    else if (mimeType === 'image/webp') ext = 'webp';

    const fileName = `${randomUUID()}.${ext}`;
    const url = await this.storageService.uploadFile(
      bucketName,
      fileName,
      fileBuffer,
      mimeType,
    );

    return { url };
  }

  private detectMimeType(buffer: Buffer): string | null {
    if (!buffer || buffer.length < 12) {
      return null;
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return 'image/png';
    }

    // JPEG: FF D8 FF
    if (
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return 'image/jpeg';
    }

    // WebP: RIFF (52 49 46 46) ... WEBP (57 45 42 50)
    if (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    ) {
      return 'image/webp';
    }

    return null;
  }
}
