#!/usr/bin/env node
import {
  CognitoIdentityProviderClient,
  AdminDeleteUserCommand,
  ListUsersCommand,
  ListUserPoolsCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient, ListTablesCommand } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  DeleteCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";

import { config } from "../config";

// Configuration - try to auto-discover resources
const region = "us-east-1";
const cognitoClient = new CognitoIdentityProviderClient({ region });
const client = new DynamoDBClient({ region });
const dynamoClient = DynamoDBDocumentClient.from(client);

// Get resource names for test environment
async function getResourceNames() {
  console.log("🔍 Discovering test environment resources...");

  // Try to get User Pool ID from environment or use a default pattern
  const userPoolId = config.testUserPool
  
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

async function findUserByEmail(
  email: string,
  userPoolId: string
): Promise<string | null> {
  try {
    // First, let's list all users to debug
    const listAllCommand = new ListUsersCommand({
      UserPoolId: userPoolId,
      Limit: 50,
    });
    
    const allUsersResponse = await cognitoClient.send(listAllCommand);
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

      const response = await cognitoClient.send(command);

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

async function deleteUserFromCognito(
  username: string,
  userPoolId: string
): Promise<void> {
  try {
    const command = new AdminDeleteUserCommand({
      UserPoolId: userPoolId,
      Username: username,
    });

    await cognitoClient.send(command);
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

async function deleteUserFromDynamoDB(
  userId: string,
  resources: any
): Promise<void> {
  let deletedCount = 0;

  try {
    // Delete from usage table
    if (resources.usageTableName) {
      try {
        const usageCommand = new DeleteCommand({
          TableName: resources.usageTableName,
          Key: { userId },
        });
        await dynamoClient.send(usageCommand);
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
        await dynamoClient.send(usersCommand);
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

        const costResponse = await dynamoClient.send(costQueryCommand);

        if (costResponse.Items && costResponse.Items.length > 0) {
          for (const item of costResponse.Items) {
            const deleteCostCommand = new DeleteCommand({
              TableName: resources.costTableName,
              Key: {
                userId: userId,
                periodStart: item.periodStart,
              },
            });
            await dynamoClient.send(deleteCostCommand);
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

async function deleteUserByEmail(email: string): Promise<void> {
  console.log(`🔍 Starting deletion process for: ${email}`);
  console.log(`🌐 Region: ${region}`);

  try {
    // Get resource names
    const resources = await getResourceNames();

    // Validate we have the required User Pool ID
    if (!resources.userPoolId) {
        console.log('❌ User Pool ID not found');
        console.log('💡 Set USER_POOL_ID environment variable or check AWS configuration');
        process.exit(1);
    }

    // Find user by email in Cognito
    const username = await findUserByEmail(email, resources.userPoolId);

    if (!username) {
      console.log(`❌ No user found with email: ${email}`);
      return;
    }

    console.log(`📧 Processing user: ${username}`);

    // Delete from DynamoDB first (safer - if Cognito deletion fails, we can still retry)
    await deleteUserFromDynamoDB(username, resources);

    // Then delete from Cognito
    await deleteUserFromCognito(username, resources.userPoolId);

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

// CLI interface
if (require.main === module) {
  const email = process.argv[2];

  if (!email) {
    console.log("Usage: npx ts-node scripts/delete-test-user.ts <email>");
    console.log(
      "Example: npx ts-node scripts/delete-test-user.ts test@example.com"
    );
    process.exit(1);
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    console.log("❌ Please provide a valid email address");
    process.exit(1);
  }

  deleteUserByEmail(email).catch(console.error);
}

export { deleteUserByEmail };
