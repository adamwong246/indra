export  function setupDatabaseEnvironment(environment: string) {
    // Don't set DATABASE_SECRET_ARN with placeholders - let the migration script find it
    process.env.DATABASE_NAME = `indra_${environment === 'test' ? 'test' : 'prod'}`;
    console.log(`📊 Database: ${process.env.DATABASE_NAME}`);
    
    // Set AWS region to ensure we're looking in the right place
    process.env.AWS_REGION = 'us-east-1';
    process.env.AWS_DEFAULT_REGION = 'us-east-1';
  }