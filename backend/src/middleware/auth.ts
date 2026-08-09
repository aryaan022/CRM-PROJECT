import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest } from '../types';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'UNAUTHORIZED', 'No authorization token provided.');
    }

    const token = authHeader.split(' ')[1];
    const jwtSecret = process.env.JWT_SECRET || 'super_secret_jwt_key_123_change_me';

    let decoded: any;
    try {
      decoded = jwt.verify(token, jwtSecret);
    } catch (err) {
      throw new AppError(401, 'INVALID_TOKEN', 'Authorization token is invalid or expired.');
    }

    const user = await User.findByPk(decoded.id);
    if (!user) {
      throw new AppError(401, 'USER_NOT_FOUND', 'The user associated with this token no longer exists.');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(allowedRoles: ('Admin' | 'Sales' | 'Warehouse' | 'Accounts')[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required.');
      }

      if (!allowedRoles.includes(req.user.role)) {
        throw new AppError(
          403,
          'FORBIDDEN',
          `Access denied. Role '${req.user.role}' is not authorized to access this resource.`
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
