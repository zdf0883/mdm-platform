import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../env';

export interface JwtPayload {
  sub: number; // user id
  username: string;
  role: string;
  permissions: string[];
}

export function signToken(payload: JwtPayload): string {
  const options: SignOptions = { expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'] };
  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, env.jwtSecret) as unknown as JwtPayload;
}
