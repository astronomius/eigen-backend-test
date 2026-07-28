import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { S3Client, PutObjectCommand, HeadBucketCommand, CreateBucketCommand, PutBucketPolicyCommand } from '@aws-sdk/client-s3';
import { IStorageService } from '@application/common/ports/storage.interface';

@Injectable()
export class MinIOStorageService implements IStorageService, OnModuleInit, OnModuleDestroy {
  private s3Client: S3Client;
  private minioEndpoint: string;
  private minioPublicUrl: string;

  constructor() {
    this.minioEndpoint = process.env.MINIO_ENDPOINT || 'http://localhost:9000';
    this.minioPublicUrl = process.env.MINIO_PUBLIC_URL || 'http://localhost:9000';
    this.s3Client = new S3Client({
      endpoint: this.minioEndpoint,
      region: 'us-east-1',
      credentials: {
        accessKeyId: process.env.MINIO_ROOT_USER || 'minioadmin',
        secretAccessKey: process.env.MINIO_ROOT_PASSWORD || 'minioadmin',
      },
      forcePathStyle: true,
    });
  }

  async onModuleInit() {
    await this.ensureBucketExists('covers');
    await this.ensureBucketExists('avatars');
  }

  private async ensureBucketExists(bucketName: string) {
    try {
      await this.s3Client.send(new HeadBucketCommand({ Bucket: bucketName }));
    } catch (err: any) {
      if (err.name === 'BucketAlreadyOwnedByYou' || err.name === 'BucketAlreadyExists') {
        return;
      }
      try {
        await this.s3Client.send(new CreateBucketCommand({ Bucket: bucketName }));
        
        const policy = {
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: '*',
              Action: 's3:GetObject',
              Resource: `arn:aws:s3:::${bucketName}/*`,
            },
          ],
        };
        await this.s3Client.send(
          new PutBucketPolicyCommand({
            Bucket: bucketName,
            Policy: JSON.stringify(policy),
          }),
        );
      } catch (createErr: any) {
        if (
          createErr.name === 'BucketAlreadyOwnedByYou' ||
          createErr.name === 'BucketAlreadyExists'
        ) {
          return;
        }
        throw createErr;
      }
    }
  }

  async uploadFile(
    bucketName: string,
    fileName: string,
    fileBuffer: Buffer,
    mimeType: string,
  ): Promise<string> {
    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: fileName,
        Body: fileBuffer,
        ContentType: mimeType,
      }),
    );
    return `${this.minioPublicUrl}/${bucketName}/${fileName}`;
  }

  async onModuleDestroy() {
    this.s3Client.destroy();
  }
}
