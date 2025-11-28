import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import { ApiGatewayStack } from "./api-gateway-stack";
import { CognitoStack } from "./cognito-stack";
import { DatabaseStack } from "./database-stack";
import { DynamoDBStack } from "./dynamodb-stack";
import { FrontendStack } from "./frontend-stack";
import { LambdaStack } from "./lambda-stack";
import { OutputsStack } from "./outputs-stack";
import { SqsStack } from "./sqs-stack";

interface IndraStackProps extends cdk.StackProps {
  environment: "prod" | "test";
}

export class IndraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: IndraStackProps) {
    super(scope, id, props);

    const developerEmail = "adamwong246@gmail.com";

    const dbStack = new DatabaseStack(this, "DatabaseStack", {
      environment: props.environment,
    });

    const dynamoDBStack = new DynamoDBStack(this, "DynamoDBStack", {
      environment: props.environment,
    });

    const cognitoStack = new CognitoStack(this, "CognitoStack", {
      environment: props.environment,
      developerEmail: developerEmail,
    });

    const sqsStack = new SqsStack(this, "SqsStack", {
      environment: props.environment,
    });

    const lambdaStack = new LambdaStack(this, "LambdaStack", {
      environment: props.environment,
      usageTable: dynamoDBStack.usageTable,
      costTable: dynamoDBStack.costTable,
      usersTable: dynamoDBStack.usersTable,
      usageQueue: sqsStack.usageQueue,
      userPool: cognitoStack.userPool,
      userPoolClient: cognitoStack.userPoolClient,
    });

    const apiGatewayStack = new ApiGatewayStack(this, "ApiGatewayStack", {
      environment: props.environment,
      apiHandler: lambdaStack.apiHandler,
    });

    const frontendStack = new FrontendStack(this, "FrontendStack", {
      environment: props.environment,
      apiGatewayStack: apiGatewayStack, // Add this line
    });

    new OutputsStack(this, "OutputsStack", {
      environment: props.environment,
      api: apiGatewayStack.api,
      usageQueue: sqsStack.usageQueue,
      distribution: frontendStack.distribution,
      userPool: cognitoStack.userPool,
      userPoolClient: cognitoStack.userPoolClient,
      bastionHost: dbStack.bastionHost,
      developerEmail: props.environment === "test" ? developerEmail : undefined,
      databaseSecretArn: dbStack.databaseSecretArn,
      databaseEndpoint: dbStack.databaseEndpoint,
    });
  }
}
