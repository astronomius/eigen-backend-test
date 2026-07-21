export interface IStorageService {
  uploadFile(
    bucketName: string,
    fileName: string,
    fileBuffer: Buffer,
    mimeType: string,
  ): Promise<string>; // Returns absolute public URL
}
