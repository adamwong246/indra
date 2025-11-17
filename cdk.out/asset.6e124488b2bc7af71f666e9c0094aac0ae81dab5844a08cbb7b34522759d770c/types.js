"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsageEventSchema = void 0;
const zod_1 = require("zod");
// Usage event schema
exports.UsageEventSchema = zod_1.z.object({
    userId: zod_1.z.string(),
    metric: zod_1.z.enum(['posts', 'storage', 'apiCalls', 'messages']),
    amount: zod_1.z.number().positive(),
    timestamp: zod_1.z.number().optional(),
});
