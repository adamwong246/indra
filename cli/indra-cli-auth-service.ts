import { adjectives, nouns, verbs, adverbs } from '../word-lists.js';

import {
  CognitoIdentityProviderClient,
  AdminDeleteUserCommand,
  ListUsersCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  DeleteCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";

export interface TestUserConfig {
  email: string;
  password: string;
  name: string;
  environment: string;
}

export class AuthService {
  private adjectives = adjectives;
  private nouns = nouns;
  private verbs = verbs;
  private adverbs = adverbs;
  private cognitoClient = new CognitoIdentityProviderClient({ region: "us-east-1" });
  private dynamoClient = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "us-east-1" }));

  generateTestUser(config: any): TestUserConfig {
    const randomAdjective = this.adjectives[Math.floor(Math.random() * this.adjectives.length)];
    const randomNoun = this.nouns[Math.floor(Math.random() * this.nouns.length)];
    const randomVerb = this.verbs[Math.floor(Math.random() * this.verbs.length)];
    const randomAdverb = this.adverbs[Math.floor(Math.random() * this.adverbs.length)];
    const timestamp = Date.now();
    
    const email = `${timestamp}-${randomAdjective}-${randomNoun}-${randomVerb}-${randomAdverb}${config.testUser.emailDomain}`;
    const password = config.testUser.password;
    const name = `${randomAdjective} ${randomNoun}`;
    
    return {
      email,
      password,
      name,
      environment: 'test'
    };
  }

  getTestUserExamples(config: any): string[] {
    const emailPattern = config.testUser.emailPattern;
    const emailDomain = config.testUser.emailDomain;
    const password = config.testUser.password;
    
    return [
      `📋 Recently created test users (test):\n`,
      `Test users follow the pattern: ${emailPattern}${emailDomain}`,
      `Password for all test users: ${password}\n`,
      'Example test users:',
      `  1732039200000-happy-tiger-running-quickly${emailDomain}`,
      `  1732039201000-brave-eagle-flying-swiftly${emailDomain}`,
      `  1732039202000-clever-river-flowing-calmly${emailDomain}`,
      `  1732039203000-swift-mountain-standing-boldly${emailDomain}`,
      `  1732039204000-bright-ocean-waving-gently${emailDomain}`,
      `  1732039205000-curious-dolphin-swimming-gracefully${emailDomain}`,
      `  1732039206000-daring-dragon-flying-fearlessly${emailDomain}`,
      `  1732039207000-elegant-phoenix-rising-beautifully${emailDomain}`,
      `  1732039208000-fierce-lion-roaring-powerfully${emailDomain}`,
      `  1732039209000-graceful-swan-gliding-seriously${emailDomain}`,
      '\n💡 To create a new test user:',
      '   indra auth create-test-user',
      `\n💡 To login with a test user:`,
      `   indra auth login --email "happy-tiger-running-quickly${emailDomain}" --password "${password}"`,
      `\n💡 To delete a test user:`,
      `   indra user delete "happy-tiger-running-quickly${emailDomain}"`
    ];
  }

  async deleteUserByEmail(email: string, config: any): Promise<void> {
    console.log(`🔍 Starting deletion process for: ${email}`);
    console.log(`🌐 Region: us-east-1`);

    try {
      // Get resource names
      const resources = await this.getResourceNames(config);

      // Validate we have the required User Pool ID
      if (!resources.userPoolId) {
          console.log('❌ User Pool ID not found');
          console.log('💡 Check AWS configuration');
          process.exit(1);
      }

      // Find user by email in Cognito
      const username = await this.findUserByEmail(email, resources.userPoolId);

      if (!username) {
        console.log(`❌ No user found with email: ${email}`);
        return;
      }

      console.log(`📧 Processing user: ${username}`);

      // Delete from DynamoDB first (safer - if Cognito deletion fails, we can still retry)
      await this.deleteUserFromDynamoDB(username, resources);

      // Then delete from Cognito
      await this.deleteUserFromCognito(username, resources.userPoolId);

      console.log(
        `🎉 Successfully deleted user ${username} (${email}) from test environment`
      );
    } catch (error) {
      console.error("❌ Failed to delete user:", error);
      console.log("\n💡 Troubleshooting tips:");
      console.log("   1. Check AWS credentials: aws sts get-caller-identity");
      console.log("   2. Verify region matches your deployment");
      console.log("   3. Ensure test environment is deployed");
      console.log("   4. Check if resources exist in AWS Console");
      process.exit(1);
    }
  }

  private async getResourceNames(config: any) {
    console.log("🔍 Discovering test environment resources...");

    const userPoolId = config.environments.test.userPoolId;
    
    const resources = {
      userPoolId: userPoolId,
      usageTableName: "IndraUsageTable-test",
      usersTableName: "IndraUsersTable-test",
      costTableName: "IndraCostTable-test",
    };

    console.log(`✅ User Pool: ${resources.userPoolId}`);
    console.log(`✅ Usage Table: ${resources.usageTableName}`);
    console.log(`✅ Users Table: ${resources.usersTableName}`);
    console.log(`✅ Cost Table: ${resources.costTableName}`);

    return resources;
  }

  private async findUserByEmail(email: string, userPoolId: string): Promise<string | null> {
    try {
      // First, let's list all users to debug
      const listAllCommand = new ListUsersCommand({
        UserPoolId: userPoolId,
        Limit: 50,
      });
      
      const allUsersResponse = await this.cognitoClient.send(listAllCommand);
      console.log(`🔍 Found ${allUsersResponse.Users?.length || 0} total users in pool`);
      
      if (allUsersResponse.Users) {
        allUsersResponse.Users.forEach(user => {
          const userEmail = user.Attributes?.find(attr => attr.Name === 'email')?.Value;
          console.log(`   - ${user.Username} (${userEmail})`);
        });
      }

      // Try to find the user using filter first
      try {
        const command = new ListUsersCommand({
          UserPoolId: userPoolId,
          Filter: `email = "${email}"`,
          Limit: 1,
        });

        const response = await this.cognitoClient.send(command);

        if (response.Users && response.Users.length > 0) {
          const user = response.Users[0];
          const foundEmail = user.Attributes?.find(attr => attr.Name === 'email')?.Value;
          console.log(`✅ Found user via filter: ${user.Username} (email: ${foundEmail})`);
          return user.Username!;
        }
      } catch (filterError) {
        console.log('⚠️ Filter search failed, trying manual search...');
      }

      // Fallback: manually search through all users
      if (allUsersResponse.Users) {
        for (const user of allUsersResponse.Users) {
          const userEmail = user.Attributes?.find(attr => attr.Name === 'email')?.Value;
          if (userEmail === email) {
            console.log(`✅ Found user via manual search: ${user.Username} (email: ${userEmail})`);
            return user.Username!;
          }
        }
      }

      console.log(`❌ No user found with email: ${email}`);
      return null;
    } catch (error) {
      console.error("❌ Error finding user by email:", error);
      // Check if it's a resource not found error
      if (
        error instanceof Error &&
        "name" in error &&
        error.name === "ResourceNotFoundException"
      ) {
        console.log(
          `❌ User Pool ${userPoolId} not found. Please check the User Pool ID.`
        );
      }
      throw error;
    }
  }

  private async deleteUserFromCognito(username: string, userPoolId: string): Promise<void> {
    try {
      const command = new AdminDeleteUserCommand({
        UserPoolId: userPoolId,
        Username: username,
      });

      await this.cognitoClient.send(command);
      console.log(`✅ Deleted user ${username} from Cognito`);
    } catch (error) {
      console.error("❌ Error deleting user from Cognito:", error);
      if (
        error instanceof Error &&
        "name" in error &&
        error.name === "UserNotFoundException"
      ) {
        console.log(
          `⚠️ User ${username} not found in Cognito - continuing with other cleanup`
        );
        return; // Don't throw, continue with DynamoDB cleanup
      }
      throw error;
    }
  }

  private async deleteUserFromDynamoDB(userId: string, resources: any): Promise<void> {
    let deletedCount = 0;

    try {
      // Delete from usage table
      if (resources.usageTableName) {
        try {
          const usageCommand = new DeleteCommand({
            TableName: resources.usageTableName,
            Key: { userId },
          });
          await this.dynamoClient.send(usageCommand);
          console.log(`✅ Deleted user ${userId} from usage table`);
          deletedCount++;
        } catch (error) {
          if (
            error instanceof Error &&
            "name" in error &&
            error.name === "ResourceNotFoundException"
          ) {
            console.log(
              `⚠️ Usage table ${resources.usageTableName} not found - skipping`
            );
          } else {
            throw error;
          }
        }
      }

      // Delete from users table
      if (resources.usersTableName) {
        try {
          const usersCommand = new DeleteCommand({
            TableName: resources.usersTableName,
            Key: { userId },
          });
          await this.dynamoClient.send(usersCommand);
          console.log(`✅ Deleted user ${userId} from users table`);
          deletedCount++;
        } catch (error) {
          if (
            error instanceof Error &&
            "name" in error &&
            error.name === "ResourceNotFoundException"
          ) {
            console.log(
              `⚠️ Users table ${resources.usersTableName} not found - skipping`
            );
          } else {
            throw error;
          }
        }
      }

      // Delete cost records (may have multiple entries)
      if (resources.costTableName) {
        try {
          const costQueryCommand = new QueryCommand({
            TableName: resources.costTableName,
            KeyConditionExpression: "userId = :userId",
            ExpressionAttributeValues: {
              ":userId": userId,
            },
          });

          const costResponse = await this.dynamoClient.send(costQueryCommand);

          if (costResponse.Items && costResponse.Items.length > 0) {
            for (const item of costResponse.Items) {
              const deleteCostCommand = new DeleteCommand({
                TableName: resources.costTableName,
                Key: {
                  userId: userId,
                  periodStart: item.periodStart,
                },
              });
              await this.dynamoClient.send(deleteCostCommand);
            }
            console.log(
              `✅ Deleted ${costResponse.Items.length} cost records for user ${userId}`
            );
            deletedCount += costResponse.Items.length;
          } else {
            console.log(`ℹ️ No cost records found for user ${userId}`);
          }
        } catch (error) {
          if (
            error instanceof Error &&
            "name" in error &&
            error.name === "ResourceNotFoundException"
          ) {
            console.log(
              `⚠️ Cost table ${resources.costTableName} not found - skipping`
            );
          } else {
            throw error;
          }
        }
      }

      if (deletedCount === 0) {
        console.log(`⚠️ No DynamoDB records were deleted for user ${userId}`);
      }
    } catch (error) {
      console.error("❌ Error deleting user from DynamoDB:", error);
      throw error;
    }
  }
}
