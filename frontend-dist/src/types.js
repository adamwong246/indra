import { z } from 'zod';
// Usage event schema
export const UsageEventSchema = z.object({
    userId: z.string(),
    metric: z.enum(['posts', 'storage', 'apiCalls', 'messages']),
    amount: z.number().positive(),
    timestamp: z.number().optional(),
});
