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
