import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../../models/User';
import { AppError } from '../../utils/AppError';

export class AuthService {
  public static async login(emailOrUsername: string, loginPassword: string) {
    if (!emailOrUsername || !loginPassword) {
      throw new AppError(400, 'BAD_REQUEST', 'Username/email and password are required.');
    }

    // Find user by email or username
    const user = await User.findOne({
      where: emailOrUsername.includes('@')
        ? { email: emailOrUsername }
        : { username: emailOrUsername },
    });

    if (!user) {
      throw new AppError(400, 'INVALID_CREDENTIALS', 'Invalid username/email or password.');
    }

    // Check password
    const isMatch = await bcrypt.compare(loginPassword, user.password);
    if (!isMatch) {
      throw new AppError(400, 'INVALID_CREDENTIALS', 'Invalid username/email or password.');
    }

    // Generate token
    const jwtSecret = process.env.JWT_SECRET || 'super_secret_jwt_key_123_change_me';
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      jwtSecret,
      { expiresIn: '8h' }
    );

    // Return token and user details (sans password)
    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    };
  }
}
