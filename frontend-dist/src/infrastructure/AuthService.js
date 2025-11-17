import { UserRepository } from './UserRepository';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
export class AuthService {
    constructor() {
        this.userRepository = new UserRepository();
        this.jwtSecret = process.env.JWT_SECRET;
    }
    async signup(signupRequest) {
        const user = await this.userRepository.createUser(signupRequest);
        const token = this.generateToken(user.userId);
        return {
            userId: user.userId,
            email: user.email,
            name: user.name,
            token,
        };
    }
    async login(loginRequest) {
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
    async verifyToken(token) {
        try {
            const decoded = jwt.verify(token, this.jwtSecret);
            return decoded.userId;
        }
        catch {
            return null;
        }
    }
    generateToken(userId) {
        return jwt.sign({ userId }, this.jwtSecret, { expiresIn: '24h' });
    }
}
