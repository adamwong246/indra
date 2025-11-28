# indra
## indra is a SASS social network. Users are metered for their use. It aims to combine the best parts of facebook and twitter, into a benevolent (but not free) social network.

1. Indra is self-moderated. Indra will never police your content. Indra will always strive for goodness, but will never be the arbiter of truth or morality. Indra cannot and should not take responsibilty for the content of our users. However, we provide an easy means of reporting to the police posts which are of a criminal nature. We also provide ample means of filtering the content you see but in the end, only users can decide what is truth and what is fiction.
2. Indra will never sell your data nor show uninvited advertisments, provided that users are willing to pay. Indra charges it's users directly. That means, we don't need ads or data harvesting for revenue. 
3. 
4. Indra will never use "dark patterns" to manipulate or harm it's users. We want to do the exact opposite- make the best social network possible, not the most profitable.

## Product Design
- Users
- Posts- made by a User. They appear on a Chatfeed. Each has 4 ratings/metrics
    - likeability
    - age appropritness
    - human v AI
    - truth

- Groups- a collection of Users and a ChatFeed
- Events- A time and place. Owned by either 1 User or 1 group
- ChatFeed- A FB wall. Connected to either 1 User or 1 group. The come in up and down flavors. up for "chats" and down for "walls"

Each User has a main chatfeed which shows the posts of the friends and groups associated.
Each User has a wall chatfeed which shows only their posts.
Each User has a recommendation chatfeed which shows only recommend posts from outside your friends.
Users can have relations with each other. They can be 1) not associated 2) friends 3) follow inviter 4) follow invitee 5) both-ways follow 6) block inviter 7) block invitee 8) 2-way block

### Phase 1: Foundation 
 - Serverless architecture
 - Basic social features
 - Metering & billing

### Current Architecture

```mermaid
graph TB
    Frontend[Frontend<br/>React SPA] --> APIGW[API Gateway]
    
    APIGW --> APIHandler[API Handler Lambda]
    
    APIHandler --> Cognito[Cognito User Pool]
    APIHandler --> SQS[SQS Queue]
    APIHandler --> DynamoDB[DynamoDB<br/>Users/Usage/Cost Tables]
    APIHandler --> CostLambda[Process Costs Lambda]
    
    SQS --> ProcessUsage[Process Usage Lambda]
    ProcessUsage --> DynamoDB
    
    EventBridge[EventBridge<br/>Daily Schedule] --> CostLambda
    CostLambda --> DynamoDB
    
    APIHandler --> PostgreSQL[PostgreSQL RDS]
    
    subgraph "AWS Services"
        APIGW
        Cognito
        SQS
        DynamoDB
        EventBridge
        PostgreSQL
    end
    
    subgraph "Lambda Functions"
        APIHandler
        ProcessUsage
        CostLambda
    end
```

### Email Redirection in Test Environment

In the test environment, all Cognito emails (confirmation codes, password resets, etc.) are configured to be redirected to the developer email address (`adamwong246@gmail.com`). This prevents sending emails to real users during testing.

**Setup Notes:**
- SES domain/email verification must be completed manually in the AWS Console
- SES receipt rules need to be configured to redirect emails
- Cognito is configured to use SES for email delivery in test environment

#### Deployment Commands

Use the CLI tool for all deployment operations:

```bash
# Deploy environments
indra deploy test    # Deploy test environment
indra deploy prod    # Deploy production environment

# Build the project
indra build all      # Build entire project
indra build frontend # Build frontend only
indra build lambda   # Build Lambda functions only

# Other deployment operations
indra deploy synth -e test    # Synthesize CloudFormation template
indra deploy diff -e test     # Show changes vs deployed stack
indra deploy destroy -e test  # Destroy stack (with confirmation)
```

The CLI handles the complete deployment process including building and deploying through AWS CDK.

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
- Changes to AWS infra should be made via cloudfront. Failed changes should be addressed by adding a script to the cli tool, not manually. The CLI tool can be used to diagnose problems
