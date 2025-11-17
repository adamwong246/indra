"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRepository = void 0;
const client_dynamodb_1 = require("@aws-sdk/client-dynamodb");
const lib_dynamodb_1 = require("@aws-sdk/lib-dynamodb");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
class UserRepository {
    constructor() {
        const client = new client_dynamodb_1.DynamoDBClient({});
        this.docClient = lib_dynamodb_1.DynamoDBDocumentClient.from(client);
        this.tableName = process.env.USERS_TABLE_NAME;
    }
    async createUser(signupRequest) {
        const userId = `user_${Date.now()}`;
        const hashedPassword = await bcryptjs_1.default.hash(signupRequest.password, 10);
        const user = {
            userId,
            email: signupRequest.email,
            name: signupRequest.name,
            createdAt: Date.now(),
        };
        await this.docClient.send(new lib_dynamodb_1.PutCommand({
            TableName: this.tableName,
            Item: {
                ...user,
                passwordHash: hashedPassword,
                email: signupRequest.email, // For querying by email
            },
            ConditionExpression: 'attribute_not_exists(email)',
        }));
        return user;
    }
    async getUserByEmail(email) {
        const result = await this.docClient.send(new lib_dynamodb_1.QueryCommand({
            TableName: this.tableName,
            IndexName: 'EmailIndex',
            KeyConditionExpression: 'email = :email',
            ExpressionAttributeValues: {
                ':email': email,
            },
            Limit: 1,
        }));
        return result.Items?.[0] || null;
    }
    async getUserById(userId) {
        const result = await this.docClient.send(new lib_dynamodb_1.GetCommand({
            TableName: this.tableName,
            Key: { userId },
        }));
        return result.Item || null;
    }
}
exports.UserRepository = UserRepository;
