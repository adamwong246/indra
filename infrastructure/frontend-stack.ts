import * as cdk from "aws-cdk-lib";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import { Construct } from "constructs";
import { ApiGatewayStack } from "./api-gateway-stack";

export interface FrontendStackProps extends cdk.StackProps {
  environment: "prod" | "test";
  apiGatewayStack: ApiGatewayStack; // Add this
}

export class FrontendStack extends Construct {
  public readonly distribution: cloudfront.CloudFrontWebDistribution;
  public readonly frontendBucket: s3.Bucket;

  constructor(scope: Construct, id: string, props: FrontendStackProps) {
    super(scope, id);

    // Frontend hosting infrastructure
    this.frontendBucket = new s3.Bucket(this, "FrontendBucket", {
      // Remove explicit bucket name to avoid naming conflicts
      // Let CloudFormation generate a unique name
      websiteIndexDocument: "index.html",
      websiteErrorDocument: "index.html",
      publicReadAccess: false,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true, // For easier cleanup in development
    });

    // Create Origin Access Identity for CloudFront
    const originAccessIdentity = new cloudfront.OriginAccessIdentity(
      this,
      "FrontendOAI",
      {
        comment: `OAI for Indra frontend ${props.environment}`,
      }
    );

    // Grant CloudFront access to the S3 bucket
    this.frontendBucket.grantRead(originAccessIdentity);

    // CloudFront distribution
    this.distribution = new cloudfront.CloudFrontWebDistribution(
      this,
      "FrontendDistribution",
      {
        originConfigs: [
          {
            s3OriginSource: {
              s3BucketSource: this.frontendBucket,
              originAccessIdentity: originAccessIdentity,
            },
            behaviors: [{ isDefaultBehavior: true }],
          },
        ],
        errorConfigurations: [
          {
            errorCode: 404,
            responseCode: 200,
            responsePagePath: "/index.html",
          },
          {
            errorCode: 403,
            responseCode: 200,
            responsePagePath: "/index.html",
          },
        ],
      }
    );

    // Get API URL
    const apiUrl = props.apiGatewayStack.api.url;

    // Create config file content
    const configContent = `window.INDRA_CONFIG = { API_URL: "${apiUrl}" };`;

    // Deploy frontend files
    new s3deploy.BucketDeployment(this, "FrontendDeployment", {
      sources: [
        s3deploy.Source.asset("frontend-dist"),
        s3deploy.Source.data("config.js", configContent)
      ],
      destinationBucket: this.frontendBucket,
      distribution: this.distribution,
      distributionPaths: ["/*"],
    });
  }
}
