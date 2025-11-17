import { UserRepository } from './UserRepository';
import { LoginRequest, SignupRequest, AuthResponse } from '../types/auth';
import * as jwt from 'jsonwebtoken';
import { createHash } from 'crypto';

export class AuthService {
    private userRepository: UserRepository;
    private jwtSecret: string;
    private passwordSalt: string;

    constructor(jwtSecret?: string, passwordSalt?: string) {
        this.userRepository = new UserRepository();
        // Use provided secret or fall back to environment variable
        this.jwtSecret = jwtSecret || process.env.JWT_SECRET || 'fallback-secret-change-in-production';
        this.passwordSalt = passwordSalt || process.env.PASSWORD_SALT || 'fallback-salt-change-in-production';
    }

    private hashPassword(password: string): string {
        return createHash('sha256')
            .update(password + this.passwordSalt)
            .digest('hex');
    }

    private verifyPassword(password: string, hashedPassword: string): boolean {
        const hashedInput = this.hashPassword(password);
        return hashedInput === hashedPassword;
    }

    async signup(signupRequest: SignupRequest): Promise<AuthResponse> {
        // Hash the password before passing to the repository
        const hashedPassword = this.hashPassword(signupRequest.password);
        const user = await this.userRepository.createUser({
            ...signupRequest,
            password: hashedPassword
        });
        const token = this.generateToken(user.userId);
        
        return {
            userId: user.userId,
            email: user.email,
            name: user.name,
            token,
        };
    }

    async login(loginRequest: LoginRequest): Promise<AuthResponse> {
        const user = await this.userRepository.getUserByEmail(loginRequest.email);
        
        if (!user || !this.verifyPassword(loginRequest.password, user.passwordHash)) {
            throw new Error('Invalid email or password');
        }

        const token = this.generateToken(user.userId);
        
        return {
            userId: user.userId,
            email: user.email,
            name: user.name,
            token,
        };
    }

    async verifyToken(token: string): Promise<string | null> {
        try {
            const decoded = jwt.verify(token, this.jwtSecret) as { userId: string };
            return decoded.userId;
        } catch {
            return null;
        }
    }

    private generateToken(userId: string): string {
        return jwt.sign({ userId }, this.jwtSecret, { expiresIn: '24h' });
    }
}
