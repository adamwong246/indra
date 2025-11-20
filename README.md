# indra
## indra is a SASS product social network. Users are charged directly plus 10%. indra is built with typescript and the package testeranto.


## Multi-Developer Deployment

indra supports secure multi-developer deployment using AWS IAM Identity Center (SSO). 

### Quick Start for Developers

1. **Setup AWS SSO**:
   ```bash
   npm run aws:sso:setup
   aws configure sso --profile indra-dev
   ```

2. **Deploy to environments**:
   ```bash
   # Test environment
   npm run aws:sso:test
   
   # Production environment  
   npm run aws:sso:prod
   ```

3. **Get API Gateway URL**:
   After deployment, look for the output `ApiUrl` in the CloudFormation stack outputs
   ```bash
   # Check deployment outputs
   aws cloudformation describe-stacks --stack-name IndraStackTest --query 'Stacks[0].Outputs'
   ```

4. **Update Frontend**:
   Copy the `ApiUrl` value and paste it into the frontend's "API Gateway URL" field

5. **Usage Operations (CLI)**:
   ```bash
   # Record usage for a user
   npm run cli -- usage record --userId "user123" --metric "posts" --amount "5" --environment test
   
   # Get usage and billing information for a user
   npm run cli -- usage get --userId "user123" --environment test
   
   # Show available metrics
   npm run cli -- usage metrics
   
   # Show usage examples
   npm run cli -- usage examples
   ```
   
   **Note**: Usage operations are now developer operations available only through the CLI tool, not the frontend.

6. **Authentication & Cost Processing (CLI)**:
   ```bash
   # Login to get authentication token
   npm run cli -- auth login --email "user@example.com" --password "password" --environment test
   
   # Trigger manual cost processing
   npm run cli -- cost process --token "your-jwt-token" --environment test
   
   # Show cost processing information
   npm run cli -- cost info
   ```
   
   **Note**: The CLI now includes built-in authentication. You no longer need to use the frontend to get tokens.

### Email Redirection in Test Environment

In the test environment, all Cognito emails (confirmation codes, password resets, etc.) are configured to be redirected to the developer email address (`adamwong246@gmail.com`). This prevents sending emails to real users during testing.

**Setup Notes:**
- SES domain/email verification must be completed manually in the AWS Console
- SES receipt rules need to be configured to redirect emails
- Cognito is configured to use SES for email delivery in test environment

### Troubleshooting API Connection Issues

If you see `ERR_NAME_NOT_RESOLVED`:

1. **Check if the stack is deployed**:
   ```bash
   aws cloudformation describe-stacks --stack-name IndraStackTest
   ```

2. **Redeploy if necessary**:
   ```bash
   npm run deploy:test
   ```

3. **Find the API URL**:
   The API URL is output during deployment. Look for:
   ```
   ✅  IndraStackTest.ApiUrl = https://xxxxxxxxxx.execute-api.us-east-1.amazonaws.com/prod
   ```

4. **Use the Test Connection button** in the frontend to verify the URL works

See [Multi-Developer Setup Guide](docs/multi-developer-setup.md) for detailed instructions.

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

- [x] app scaffolded and deployed to aws
- [x] switch to cognito
- [ ] basic social network app   
- [ ] metering per user (infrastructure)
- [ ] sharing, feeds, messaging

#### AI directives

- Throw errors, but do not use default values or fallbacks, unless there is a very good reason to do so. Be sure not to obscure the real problem with hacks.
- Our testing framework of choice is Testeranto.
- Functions should named with the "or" or "er" suffix- "poster", "loginer", "logouter"- even if such words are not standard english. 
- Non-functions should be named as lowercase nouns- "username", "confirmationButton"
- Singletons should be named with uppercase- "LoginForm", "MainFunction"
- Constants should be named titlecase- "GREETING", "ERROR_MESSAGE"
- Separate stateful from pure react components.
- DRY
- Separate functions and components which are easily testable via unit testing into their own files. 
- do not make self-evident or tautological comments- instead, apply your reasoning for choosing this particular implementation
- put imports and require statements at the top of the document, if possible. If not, make a comment in place of the import.