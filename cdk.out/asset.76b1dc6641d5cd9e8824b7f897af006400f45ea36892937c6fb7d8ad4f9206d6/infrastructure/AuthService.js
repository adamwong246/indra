"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const UserRepository_1 = require("./UserRepository");
const jwt = __importStar(require("jsonwebtoken"));
const crypto_1 = require("crypto");
class AuthService {
    constructor(jwtSecret, passwordSalt) {
        this.userRepository = new UserRepository_1.UserRepository();
        // Use provided secret or fall back to environment variable
        this.jwtSecret = jwtSecret || process.env.JWT_SECRET || 'fallback-secret-change-in-production';
        this.passwordSalt = passwordSalt || process.env.PASSWORD_SALT || 'fallback-salt-change-in-production';
    }
    hashPassword(password) {
        return (0, crypto_1.createHash)('sha256')
            .update(password + this.passwordSalt)
            .digest('hex');
    }
    verifyPassword(password, hashedPassword) {
        const hashedInput = this.hashPassword(password);
        return hashedInput === hashedPassword;
    }
    async signup(signupRequest) {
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
    async login(loginRequest) {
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
exports.AuthService = AuthService;
