import { Command } from 'commander';
import { config } from '../../config';
import { sql } from 'kysely';
import { RDSClient, DescribeDBInstancesCommand } from '@aws-sdk/client-rds';
import { EC2Client, DescribeSecurityGroupsCommand } from '@aws-sdk/client-ec2';
import { SecretsManager } from '@aws-sdk/client-secrets-manager';

export function setupDbCommands(program: Command) {
  const dbCommand = program.command('db')
    .description('Database operations');

  // Add a command to check RDS status
  dbCommand
    .command('status')
    .description('Check RDS database status and connectivity')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      console.log(`🔍 Checking RDS database status for ${options.environment} environment...\n`);
      
      try {
        const rdsClient = new RDSClient({});
        
        const dbIdentifier = `indrastack${options.environment === 'test' ? 'test' : 'prod'}-databaseb269d8bb-qbf1oxdzz3af`;
        
        const command = new DescribeDBInstancesCommand({
          DBInstanceIdentifier: dbIdentifier
        });
        
        const response = await rdsClient.send(command);
        const dbInstance = response.DBInstances?.[0];
        
        if (dbInstance) {
          console.log('📊 Database Instance Information:');
          console.log(`   Identifier: ${dbInstance.DBInstanceIdentifier}`);
          console.log(`   Status: ${dbInstance.DBInstanceStatus}`);
          console.log(`   Engine: ${dbInstance.Engine} ${dbInstance.EngineVersion}`);
          console.log(`   Endpoint: ${dbInstance.Endpoint?.Address}:${dbInstance.Endpoint?.Port}`);
          console.log(`   Publicly Accessible: ${dbInstance.PubliclyAccessible}`);
          if (!dbInstance.PubliclyAccessible) {
            console.log('   ⚠️  Database is not publicly accessible - connections will fail');
            console.log('   💡 Run: npm run deploy:test to make it publicly accessible');
          }
          console.log(`   VPC Security Groups: ${dbInstance.VpcSecurityGroups?.length || 0}`);
          
          // Check security groups
          if (dbInstance.VpcSecurityGroups) {
            console.log('\n🔒 Security Groups:');
            const ec2Client = new EC2Client({});
            
            for (const sg of dbInstance.VpcSecurityGroups) {
              const sgCommand = new DescribeSecurityGroupsCommand({
                GroupIds: [sg.VpcSecurityGroupId!]
              });
              
              try {
                const sgResponse = await ec2Client.send(sgCommand);
                const securityGroup = sgResponse.SecurityGroups?.[0];
                
                if (securityGroup) {
                  console.log(`   ${securityGroup.GroupId} (${securityGroup.GroupName}):`);
                  securityGroup.IpPermissions?.forEach(perm => {
                    if (perm.FromPort === 5432 || perm.ToPort === 5432) {
                      perm.IpRanges?.forEach(range => {
                        console.log(`     - ${range.CidrIp} (Port ${perm.FromPort}-${perm.ToPort})`);
                      });
                    }
                  });
                }
              } catch (error) {
                console.log(`   ${sg.VpcSecurityGroupId}: Unable to describe security group`);
              }
            }
          }
          
          // Test connectivity
          console.log('\n🔗 Testing Connectivity:');
          console.log('   Run this command to test direct connection:');
          console.log(`   export PGPASSWORD="YOUR_PASSWORD" && psql -h ${dbInstance.Endpoint?.Address} -p ${dbInstance.Endpoint?.Port} -U indra_admin -d indra_${options.environment}`);
          
        } else {
          console.log('❌ Database instance not found');
        }
      } catch (error) {
        console.error(`❌ Failed to check database status: ${error}`);
      }
    });

  // Helper function to setup database environment
  function setupDatabaseEnvironment(environment: string) {
    // Don't set DATABASE_SECRET_ARN with placeholders - let the migration script find it
    process.env.DATABASE_NAME = `indra_${environment === 'test' ? 'test' : 'prod'}`;
    console.log(`📊 Database: ${process.env.DATABASE_NAME}`);
    
    // Set AWS region to ensure we're looking in the right place
    process.env.AWS_REGION = 'us-east-1';
    process.env.AWS_DEFAULT_REGION = 'us-east-1';
  }

  // Add a command to list database secrets
  dbCommand
    .command('secrets')
    .description('List available database secrets')
    .action(async () => {
      console.log('🔍 Searching for database secrets...\n');
      
      try {
        const secretsManager = new SecretsManager({});
        
        const listResponse = await secretsManager.listSecrets({});
        const secrets = listResponse.SecretList || [];
        
        console.log(`📋 Found ${secrets.length} secrets:\n`);
        
        secrets.forEach(secret => {
          const name = secret.Name || 'Unknown';
          const arn = secret.ARN || 'Unknown';
          const created = secret.CreatedDate?.toISOString() || 'Unknown';
          
          console.log(`🔑 ${name}`);
          console.log(`   ARN: ${arn}`);
          console.log(`   Created: ${created}`);
          
          // Check if it's a database secret
          if (name.includes('indra') && (name.includes('postgres') || name.includes('database') || name.includes('db'))) {
            console.log(`   ✅ Likely database secret`);
          }
          console.log('   ---');
        });
        
        if (secrets.length === 0) {
          console.log('❌ No secrets found. Make sure you have deployed the stack.');
        }
      } catch (error) {
        console.error(`❌ Failed to list secrets: ${error}`);
        process.exit(1);
      }
    });

  // Add a new command to query users
  dbCommand
    .command('users')
    .description('List users from the database')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      console.log(`📊 Listing users from ${options.environment} environment...\n`);
      
      setupDatabaseEnvironment(options.environment);
      
      try {
        const { getDatabase } = await import('../../../../src/scripts/initDatabase');
        const db = await getDatabase();
        
        const users = await db
          .selectFrom('users')
          .leftJoin('posts', 'posts.user_id', 'users.id')
          .select([
            'users.id',
            'users.name',
            'users.email',
            'users.created_at',
            sql<number>`COUNT(posts.id)`.as('posts_count')
          ])
          .groupBy(['users.id', 'users.name', 'users.email', 'users.created_at'])
          .orderBy('users.created_at', 'desc')
          .limit(20)
          .execute();
        
        console.log('👥 Users:');
        users.forEach((user: any) => {
          console.log(`  ID: ${user.id}`);
          console.log(`  Name: ${user.name}`);
          console.log(`  Email: ${user.email}`);
          console.log(`  Posts: ${user.posts_count}`);
          console.log(`  Created: ${user.created_at.toISOString()}`);
          console.log('  ---');
        });
        
        await db.destroy();
      } catch (error) {
        console.error(`❌ Failed to fetch users: ${error}`);
        process.exit(1);
      }
    });

  dbCommand
    .command('migrate')
    .description('Run all pending database migrations')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      console.log(`🔄 Running database migrations for ${options.environment} environment...\n`);
      
      setupDatabaseEnvironment(options.environment);
      
      try {
        // Import and run the migration
        const { initDatabase } = await import('../../../../src/scripts/initDatabase');
        await initDatabase();
        console.log('✅ Database migrations completed successfully');
      } catch (error) {
        console.error(`❌ Database migration failed: ${error}`);
        process.exit(1);
      }
    });

  dbCommand
    .command('up [targetId]')
    .description('Run migrations up to a specific migration ID')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (targetId: string | undefined, options: { environment: string }) => {
      console.log(`🔼 Running migrations UP for ${options.environment} environment...\n`);
      
      setupDatabaseEnvironment(options.environment);
      
      try {
        const { handleMigrationCommand } = await import('../../../../src/scripts/initDatabase');
        const parsedTargetId = targetId ? parseInt(targetId) : undefined;
        await handleMigrationCommand('up', parsedTargetId);
        console.log('✅ Migrations UP completed successfully');
      } catch (error) {
        console.error(`❌ Migrations UP failed: ${error}`);
        process.exit(1);
      }
    });

  dbCommand
    .command('down [targetId]')
    .description('Rollback migrations down to a specific migration ID')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (targetId: string | undefined, options: { environment: string }) => {
      console.log(`🔽 Running migrations DOWN for ${options.environment} environment...\n`);
      
      setupDatabaseEnvironment(options.environment);
      
      try {
        const { handleMigrationCommand } = await import('../../../../src/scripts/initDatabase');
        const parsedTargetId = targetId ? parseInt(targetId) : undefined;
        await handleMigrationCommand('down', parsedTargetId);
        console.log('✅ Migrations DOWN completed successfully');
      } catch (error) {
        console.error(`❌ Migrations DOWN failed: ${error}`);
        process.exit(1);
      }
    });

  dbCommand
    .command('history')
    .description('Show migration history with status and errors')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      console.log(`📊 Migration history for ${options.environment} environment...\n`);
      
      setupDatabaseEnvironment(options.environment);
      
      try {
        const { handleMigrationCommand } = await import('../../../../src/scripts/initDatabase');
        
        // Add a timeout to prevent hanging
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Operation timed out after 30 seconds')), 30000);
        });
        
        await Promise.race([
          handleMigrationCommand('history'),
          timeoutPromise
        ]);
      } catch (error) {
        console.error(`❌ Failed to fetch migration history: ${error}`);
        process.exit(1);
      }
    });
}
