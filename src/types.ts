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

// AWS Cost types
export interface AWSCostEvent {
    userId: string;
    service: string;
    cost: number;
    currency: string;
    timestamp: number;
    region?: string;
    resourceId?: string;
}

export interface UserCostAggregation {
    userId: string;
    periodStart: number;
    periodEnd: number;
    totalCost: number;
    costByService: Record<string, number>;
    currency: string;
}

export const AWSCostEventSchema = z.object({
    userId: z.string(),
    service: z.string(),
    cost: z.number().positive(),
    currency: z.string().length(3),
    timestamp: z.number(),
    region: z.string().optional(),
    resourceId: z.string().optional(),
});
