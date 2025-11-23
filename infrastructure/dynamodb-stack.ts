import * as cdk from "aws-cdk-lib";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import { Construct } from "constructs";

export interface DynamoDBStackProps extends cdk.StackProps {
  environment: "prod" | "test";
}

export class DynamoDBStack extends Construct {
  public readonly usageTable: dynamodb.Table;
  public readonly costTable: dynamodb.Table;
  public readonly usersTable: dynamodb.Table;

  constructor(scope: Construct, id: string, props: DynamoDBStackProps) {
    super(scope, id);

    const envSuffix = props.environment === "test" ? "-test" : "-prod";

    // DynamoDB table for usage aggregation
    this.usageTable = new dynamodb.Table(this, "UsageTable", {
      // Remove explicit table name to avoid naming conflicts
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // DynamoDB table for cost aggregation
    this.costTable = new dynamodb.Table(this, "CostTable", {
      // Remove explicit table name to avoid naming conflicts
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "periodStart", type: dynamodb.AttributeType.NUMBER },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Users table for authentication
    this.usersTable = new dynamodb.Table(this, "UsersTable", {
      // Remove explicit table name to avoid naming conflicts
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Add global secondary index for email lookup
    this.usersTable.addGlobalSecondaryIndex({
      indexName: "EmailIndex",
      partitionKey: { name: "email", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });
  }
}
