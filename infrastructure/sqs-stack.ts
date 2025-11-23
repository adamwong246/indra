import * as cdk from "aws-cdk-lib";
import * as sqs from "aws-cdk-lib/aws-sqs";
import { Construct } from "constructs";

export interface SqsStackProps extends cdk.StackProps {
  environment: "prod" | "test";
}

export class SqsStack extends Construct {
  public readonly usageQueue: sqs.Queue;

  constructor(scope: Construct, id: string, props: SqsStackProps) {
    super(scope, id);

    const envSuffix = props.environment === "test" ? "-test" : "-prod";

    // SQS queue for usage events
    this.usageQueue = new sqs.Queue(this, "UsageQueue", {
      // Remove explicit queue name to avoid naming conflicts
      // Let CloudFormation generate a unique name
      visibilityTimeout: cdk.Duration.seconds(300),
      retentionPeriod: cdk.Duration.days(14),
    });
  }
}
