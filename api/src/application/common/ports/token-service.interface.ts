export interface ITokenService {
  generateAccessToken(userId: string, role: string): Promise<string>;
  generateRefreshToken(): Promise<string>;
  saveRefreshToken(userId: string, token: string): Promise<void>;
  validateRefreshToken(userId: string, token: string): Promise<boolean>;
  invalidateRefreshToken(userId: string, token: string): Promise<void>;
  verifyAccessToken(token: string): Promise<any>;
}

