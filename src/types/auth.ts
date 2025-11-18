import { z } from 'zod';

export const LoginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
});

export const SignupSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    name: z.string().min(1),
});

export type LoginRequest = z.infer<typeof LoginSchema>;
export type SignupRequest = z.infer<typeof SignupSchema>;

export interface AuthResponse {
    userId: string;
    email: string;
    name: string;
    token: string;
    refreshToken?: string;
    idToken?: string;
}

export interface SignupResponse {
    userId: string;
    email: string;
    name: string;
    needsConfirmation: boolean;
    message?: string;
}

export const ConfirmSignupSchema = z.object({
    email: z.string().email(),
    confirmationCode: z.string().min(6).max(6),
});

export type ConfirmSignupRequest = z.infer<typeof ConfirmSignupSchema>;

export interface User {
    userId: string;
    email: string;
    name: string;
    createdAt: number;
}
