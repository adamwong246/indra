import { z } from 'zod';

// Usage event schema
export const UsageEventSchema = z.object({
    userId: z.string(),
    metric: z.enum(['posts', 'storage', 'apiCalls', 'messages']),
    amount: z.number().positive(),
    timestamp: z.number().optional(),
});

export type UsageEvent = z.infer<typeof UsageEventSchema>;

// Aggregated usage per user
export interface UserUsage {
    userId: string;
    usage: {
        posts: number;
        storage: number;
        apiCalls: number;
        messages: number;
    };
    lastUpdated: number;
}

// Billing information
export interface BillingInfo {
    userId: string;
    baseCharges: number;
    totalCharges: number; // baseCharges + 10% fee
    periodStart: number;
    periodEnd: number;
}
