import { UserRepository } from './UserRepository';
import { LoginRequest, SignupRequest, AuthResponse } from '../types/auth';
import bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';

export class AuthService {
    private userRepository: UserRepository;
    private jwtSecret: string;

    constructor() {
        this.userRepository = new UserRepository();
        this.jwtSecret = process.env.JWT_SECRET!;
    }

    async signup(signupRequest: SignupRequest): Promise<AuthResponse> {
        const user = await this.userRepository.createUser(signupRequest);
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
        
        if (!user || !(await bcrypt.compare(loginRequest.password, user.passwordHash))) {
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
