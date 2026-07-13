import { Module } from '@nestjs/common';
import { MinIOStorageService } from '../../infra/services/minio-storage.service';
import { UploadController } from '../../infra/http/controllers/upload.controller';

@Module({
  controllers: [UploadController],
  providers: [
    {
      provide: 'IStorageService',
      useClass: MinIOStorageService,
    },
  ],
  exports: ['IStorageService'],
})
export class StorageModule {}
