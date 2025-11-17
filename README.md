# indra
## indra is a SASS product social network. Users join networks in order to share content. Users are charged directly plus 10%. indra is built with typescript and the package testeranto.

### Production Metering Infrastructure

The metering system is built with AWS serverless components:
- **UsageCollector**: SQS implementation for reliable event collection
- **UsageAggregator**: DynamoDB implementation for persistent usage aggregation
- **UsageProcessor**: Lambda function to process SQS messages and update usage
- **BillingCalculator**: Calculates charges with 10% fee

#### AWS Infrastructure Requirements:
- **SQS Queue**: For usage events (set USAGE_QUEUE_URL environment variable)
- **DynamoDB Table**: For user usage aggregation (set USAGE_TABLE_NAME environment variable)
- **Lambda Function**: To process SQS messages
- **IAM Roles**: Appropriate permissions for SQS, DynamoDB, and Lambda

#### Environment Variables:
- `USAGE_QUEUE_URL`: URL of the SQS queue
- `USAGE_TABLE_NAME`: Name of the DynamoDB table

#### Roadmap

we follow a roadmap that prioritizes difficult and risky tasks

- metering per user (infrastructure)
- user networks
- basic social network app
- hosting
- sharing, feeds, messaging
