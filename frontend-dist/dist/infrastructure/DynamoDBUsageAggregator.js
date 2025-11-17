"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DynamoDBUsageAggregator = void 0;
const client_dynamodb_1 = require("@aws-sdk/client-dynamodb");
const lib_dynamodb_1 = require("@aws-sdk/lib-dynamodb");
const UsageAggregator_1 = require("./UsageAggregator");
class DynamoDBUsageAggregator extends UsageAggregator_1.UsageAggregator {
    constructor() {
        super();
        const client = new client_dynamodb_1.DynamoDBClient({});
        this.docClient = lib_dynamodb_1.DynamoDBDocumentClient.from(client);
        this.tableName = process.env.USAGE_TABLE_NAME;
    }
    async getUserUsage(userId) {
        const result = await this.docClient.send(new lib_dynamodb_1.GetCommand({
            TableName: this.tableName,
            Key: { userId }
        }));
        if (!result.Item) {
            return null;
        }
        return {
            userId: result.Item.userId,
            usage: result.Item.usage,
            lastUpdated: result.Item.lastUpdated
        };
    }
    async updateUsage(event) {
        // First, try to get existing usage to ensure the structure exists
        const existing = await this.getUserUsage(event.userId);
        const usage = existing?.usage || {
            posts: 0,
            storage: 0,
            apiCalls: 0,
            messages: 0,
        };
        // Update the specific metric
        usage[event.metric] += event.amount;
        await this.docClient.send(new lib_dynamodb_1.UpdateCommand({
            TableName: this.tableName,
            Key: { userId: event.userId },
            UpdateExpression: 'SET #usage = :usage, lastUpdated = :lastUpdated',
            ExpressionAttributeNames: {
                '#usage': 'usage'
            },
            ExpressionAttributeValues: {
                ':usage': usage,
                ':lastUpdated': Date.now()
            }
        }));
    }
    async resetUsage(userId) {
        await this.docClient.send(new lib_dynamodb_1.DeleteCommand({
            TableName: this.tableName,
            Key: { userId }
        }));
    }
}
exports.DynamoDBUsageAggregator = DynamoDBUsageAggregator;
