import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { User, SignupRequest } from '../types/auth';

export class UserRepository {
    private docClient: DynamoDBDocumentClient;
    private tableName: string;

    constructor() {
        const client = new DynamoDBClient({});
        this.docClient = DynamoDBDocumentClient.from(client);
        this.tableName = process.env.USERS_TABLE_NAME!;
    }

    async createUser(signupRequest: SignupRequest & { password: string }): Promise<User> {
        try {
            console.log('Creating user with email:', signupRequest.email);
            const userId = `user_${Date.now()}`;
            
            const user: User = {
                userId,
                email: signupRequest.email,
                name: signupRequest.name,
                createdAt: Date.now(),
            };

            console.log('User object to create:', { ...user, passwordHash: '[HASHED]' });
            console.log('Table name:', this.tableName);

            await this.docClient.send(new PutCommand({
                TableName: this.tableName,
                Item: {
                    ...user,
                    passwordHash: signupRequest.password, // Already hashed by AuthService
                    email: signupRequest.email, // For querying by email
                },
                ConditionExpression: 'attribute_not_exists(email)',
            }));

            console.log('User created successfully:', userId);
            return user;
        } catch (error) {
            console.error('Error creating user:', error);
            throw error;
        }
    }

    async getUserByEmail(email: string): Promise<(User & { passwordHash: string }) | null> {
        try {
            console.log('Getting user by email:', email);
            const result = await this.docClient.send(new QueryCommand({
                TableName: this.tableName,
                IndexName: 'EmailIndex',
                KeyConditionExpression: 'email = :email',
                ExpressionAttributeValues: {
                    ':email': email,
                },
                Limit: 1,
            }));

            console.log('Query result:', result);
            return result.Items?.[0] as (User & { passwordHash: string }) || null;
        } catch (error) {
            console.error('Error getting user by email:', error);
            throw error;
        }
    }

    async getUserById(userId: string): Promise<User | null> {
        const result = await this.docClient.send(new GetCommand({
            TableName: this.tableName,
            Key: { userId },
        }));

        return result.Item as User || null;
    }
}
