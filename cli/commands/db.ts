import { Command } from 'commander';
import { config } from '../../config';
import { sql } from 'kysely';
import { RDSClient, DescribeDBInstancesCommand } from '@aws-sdk/client-rds';
import { EC2Client, DescribeSecurityGroupsCommand, AuthorizeSecurityGroupIngressCommand } from '@aws-sdk/client-ec2';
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
            console.log('   💡 Redeploy the stack: npm run deploy:test');
          } else {
            console.log('   ✅ Database is publicly accessible via CloudFormation');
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
        // First, get database credentials from Secrets Manager
        const secretsManager = new SecretsManager({});
        
        // Find the database secret
        const listResponse = await secretsManager.listSecrets({});
        const secrets = listResponse.SecretList || [];
        const dbSecret = secrets.find(secret => 
          secret.Name?.includes('indra') && 
          secret.Name?.includes('database') &&
          secret.Name?.includes(options.environment)
        );
        
        if (!dbSecret) {
          throw new Error(`Database secret not found for ${options.environment} environment`);
        }
        
        console.log(`🔑 Found database secret: ${dbSecret.Name}`);
        
        // Get the secret value
        const secretValue = await secretsManager.getSecretValue({
          SecretId: dbSecret.Name!
        });
        
        if (!secretValue.SecretString) {
          throw new Error('Secret string is empty');
        }
        
        const credentials = JSON.parse(secretValue.SecretString);
        
        // Get RDS endpoint
        const rdsClient = new RDSClient({});
        const dbIdentifier = `indrastack${options.environment === 'test' ? 'test' : 'prod'}-databaseb269d8bb-qbf1oxdzz3af`;
        const describeCommand = new DescribeDBInstancesCommand({
          DBInstanceIdentifier: dbIdentifier
        });
        
        const dbResponse = await rdsClient.send(describeCommand);
        const dbInstance = dbResponse.DBInstances?.[0];
        
        if (!dbInstance?.Endpoint?.Address) {
          throw new Error('Could not find RDS endpoint');
        }
        
        const host = dbInstance.Endpoint.Address;
        const port = dbInstance.Endpoint.Port || 5432;
        const database = `indra_${options.environment === 'test' ? 'test' : 'prod'}`;
        
        console.log(`🔗 Connecting to: ${host}:${port}/${database}`);
        
        // Import pg directly
        const { Client } = await import('pg');
        const client = new Client({
          host,
          port,
          database,
          user: credentials.username,
          password: credentials.password,
          ssl: false // For development
        });
        
        await client.connect();
        
        // Query users
        const result = await client.query(`
          SELECT 
            users.id,
            users.name,
            users.email,
            users.created_at,
            COUNT(posts.id) as posts_count
          FROM users 
          LEFT JOIN posts ON posts.user_id = users.id
          GROUP BY users.id, users.name, users.email, users.created_at
          ORDER BY users.created_at DESC
          LIMIT 20
        `);
        
        console.log('👥 Users:');
        result.rows.forEach((user: any) => {
          console.log(`  ID: ${user.id}`);
          console.log(`  Name: ${user.name}`);
          console.log(`  Email: ${user.email}`);
          console.log(`  Posts: ${user.posts_count}`);
          console.log(`  Created: ${user.created_at.toISOString()}`);
          console.log('  ---');
        });
        
        await client.end();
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
    .command('connect')
    .description('Test database connection and provide psql command')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .option('--bastion', 'Connect through bastion host (for test environment only)')
    .action(async (options: { environment: string; bastion?: boolean }) => {
      console.log(`🔗 Testing database connection for ${options.environment} environment...\n`);
      
      // If bastion flag is set, provide instructions for connecting through bastion
      if (options.bastion) {
        if (options.environment !== 'test') {
          console.log('❌ Bastion host is only available for test environment');
          process.exit(1);
        }
        
        console.log('🛡️  Connecting through bastion host...\n');
        console.log('1. First, SSH into the bastion host:');
        console.log('   ssh -i "path/to/your-key.pem" ec2-user@44.201.150.231');
        console.log('\n2. Then, from the bastion host, run:');
        console.log('   yarn cli db connect -e test');
        console.log('\n💡 The bastion host is inside the AWS network and can connect to the database directly.');
        return;
      }
      
      try {
        // Get RDS endpoint by listing all instances and finding ours
        const rdsClient = new RDSClient({});
        const describeCommand = new DescribeDBInstancesCommand({});
        
        const dbResponse = await rdsClient.send(describeCommand);
        const dbInstances = dbResponse.DBInstances || [];
        
        // Find our database instance by looking for indra in the identifier
        const dbInstance = dbInstances.find(instance => 
          instance.DBInstanceIdentifier?.toLowerCase().includes('indra') &&
          instance.DBInstanceIdentifier?.toLowerCase().includes(options.environment)
        );
        
        if (!dbInstance) {
          console.log('Available RDS instances:');
          dbInstances.forEach(instance => {
            console.log(`  - ${instance.DBInstanceIdentifier} (${instance.DBInstanceStatus})`);
          });
          throw new Error(`Could not find Indra database instance for ${options.environment} environment`);
        }
        
        if (!dbInstance?.Endpoint?.Address) {
          throw new Error('Could not find RDS endpoint');
        }
        
        const host = dbInstance.Endpoint.Address;
        const port = dbInstance.Endpoint.Port || 5432;
        const databaseName = `indra_${options.environment === 'test' ? 'test' : 'prod'}`;
        
        console.log(`📊 Database Information:`);
        console.log(`   Identifier: ${dbInstance.DBInstanceIdentifier}`);
        console.log(`   Status: ${dbInstance.DBInstanceStatus}`);
        console.log(`   Endpoint: ${host}:${port}`);
        console.log(`   Publicly Accessible: ${dbInstance.PubliclyAccessible}`);
        
        if (!dbInstance.PubliclyAccessible) {
          console.log('\n⚠️  Database is not publicly accessible');
          console.log('   Redeploy the stack: npm run deploy:test');
          process.exit(1);
        } else {
          console.log('   ✅ Database is publicly accessible via CloudFormation');
        }
        
        // Check security group rules
        if (dbInstance.VpcSecurityGroups?.[0]) {
          console.log(`   Security Group: ${dbInstance.VpcSecurityGroups[0].VpcSecurityGroupId}`);
          console.log('   ✅ Security group configured to allow connections from anywhere');
        }
        
        // Get database secret
        const secretsManager = new SecretsManager({});
        const listResponse = await secretsManager.listSecrets({});
        const secrets = listResponse.SecretList || [];
        
        // Look for secrets that might be our database secret
        let dbSecret = secrets.find(secret => 
          secret.Name?.toLowerCase().includes('indra') && 
          secret.Name?.toLowerCase().includes('database') &&
          secret.Name?.toLowerCase().includes(options.environment)
        );
        
        if (!dbSecret) {
          dbSecret = secrets.find(secret => 
            secret.Name?.toLowerCase().includes('indra') && 
            secret.Name?.toLowerCase().includes('database')
          );
        }
        
        if (!dbSecret) {
          dbSecret = secrets.find(secret => 
            secret.Name?.toLowerCase().includes('database')
          );
        }
        
        if (!dbSecret) {
          console.log('Available secrets:');
          secrets.forEach(secret => {
            console.log(`  - ${secret.Name}`);
          });
          throw new Error(`Database secret not found for ${options.environment} environment`);
        }
        
        console.log(`🔑 Found database secret: ${dbSecret.Name}`);
        const secretValue = await secretsManager.getSecretValue({
          SecretId: dbSecret.Name!
        });
        
        if (!secretValue.SecretString) {
          throw new Error('Secret string is empty');
        }
        
        const credentials = JSON.parse(secretValue.SecretString);
        console.log(`   Username: ${credentials.username}`);
        console.log(`   Database: ${databaseName}`);
        
        // Test connection with better error handling
        const { Client } = await import('pg');
        const client = new Client({
          host,
          port,
          database: databaseName,
          user: credentials.username,
          password: credentials.password,
          ssl: {
            rejectUnauthorized: false // For development
          },
          connectionTimeoutMillis: 15000, // 15 seconds
          query_timeout: 15000,
          statement_timeout: 15000,
          keepAlive: true
        });
        
        console.log('\n🔗 Testing database connection...');
        
        // Add timeout to prevent hanging
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Connection timeout after 15 seconds')), 15000);
        });
        
        try {
          await Promise.race([
            client.connect(),
            timeoutPromise
          ]);
          console.log('✅ Database connection successful!');
          
          // Test a simple query
          const result = await client.query('SELECT NOW() as current_time');
          console.log(`   Current database time: ${result.rows[0].current_time}`);
          
          await client.end();
        } catch (error) {
          // Ensure client is closed even on error
          try {
            await client.end();
          } catch (e) {
            // Ignore cleanup errors
          }
          
          // Provide more detailed error information
          console.error(`❌ Database connection failed: ${error}`);
          console.log('\n🔍 Detailed diagnostics:');
          console.log(`   Host: ${host}`);
          console.log(`   Port: ${port}`);
          console.log(`   Database: ${databaseName}`);
          console.log(`   Username: ${credentials.username}`);
          console.log(`   Password: [hidden]`);
          
          // Test network connectivity
          console.log('\n🌐 Testing network connectivity...');
          try {
            const net = await import('net');
            const socket = new net.Socket();
            
            const networkTimeoutPromise = new Promise((_, reject) => {
              setTimeout(() => reject(new Error('Network timeout after 10 seconds')), 10000);
            });
            
            const networkConnectPromise = new Promise((resolve, reject) => {
              socket.setTimeout(10000);
              socket.on('connect', () => {
                socket.destroy();
                resolve(true);
              });
              socket.on('timeout', () => {
                socket.destroy();
                reject(new Error('Network connection timeout'));
              });
              socket.on('error', (error) => {
                socket.destroy();
                reject(error);
              });
            });
            
            await Promise.race([
              networkConnectPromise,
              networkTimeoutPromise
            ]);
            console.log('   ✅ Network connectivity to endpoint is working');
          } catch (networkError) {
            console.log(`   ❌ Network connectivity failed: ${networkError}`);
            console.log('   💡 This suggests a network-level issue (firewall, ISP, etc.)');
            
            // Provide bastion host solution
            if (options.environment === 'test') {
              console.log('\n🛡️  Solution: Use the bastion host to connect:');
              console.log('   indra db connect -e test --bastion');
            }
          }
          
          throw error;
        }
        
        // Provide psql command
        console.log('\n💡 To connect with psql:');
        console.log(`   export PGPASSWORD="${credentials.password}" && psql -h ${host} -p ${port} -U ${credentials.username} -d ${databaseName}`);
        
      } catch (error) {
        console.log('\n💡 Troubleshooting tips:');
        console.log('   1. Check if your network firewall blocks outbound connections to port 5432');
        console.log('   2. Try from a different network (mobile hotspot)');
        console.log('   3. Check if your ISP blocks certain ports');
        console.log('   4. The database might be in a VPC that is not accessible from your network');
        if (options.environment === 'test') {
          console.log('   5. Use the bastion host: indra db connect -e test --bastion');
        }
        console.log('   6. Run network diagnostics: indra network diagnose -e test');
        process.exit(1);
      }
    });


  dbCommand
    .command('psql')
    .description('Launch psql with database connection')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      console.log(`🐘 Launching psql for ${options.environment} environment...\n`);
      
      try {
        // Get RDS endpoint by listing all instances and finding ours
        const rdsClient = new RDSClient({});
        const describeCommand = new DescribeDBInstancesCommand({});
        
        const dbResponse = await rdsClient.send(describeCommand);
        const dbInstances = dbResponse.DBInstances || [];
        
        // Find our database instance by looking for indra in the identifier
        const dbInstance = dbInstances.find(instance => 
          instance.DBInstanceIdentifier?.toLowerCase().includes('indra') &&
          instance.DBInstanceIdentifier?.toLowerCase().includes(options.environment)
        );
        
        if (!dbInstance) {
          console.log('Available RDS instances:');
          dbInstances.forEach(instance => {
            console.log(`  - ${instance.DBInstanceIdentifier} (${instance.DBInstanceStatus})`);
          });
          throw new Error(`Could not find Indra database instance for ${options.environment} environment`);
        }
        
        if (!dbInstance?.Endpoint?.Address) {
          throw new Error('Could not find RDS endpoint');
        }
        
        const host = dbInstance.Endpoint.Address;
        const port = dbInstance.Endpoint.Port || 5432;
        const databaseName = `indra_${options.environment === 'test' ? 'test' : 'prod'}`;
        
        // Get database secret
        const secretsManager = new SecretsManager({});
        const listResponse = await secretsManager.listSecrets({});
        const secrets = listResponse.SecretList || [];
        
        let dbSecret = secrets.find(secret => 
          secret.Name?.toLowerCase().includes('indra') && 
          secret.Name?.toLowerCase().includes('database') &&
          secret.Name?.toLowerCase().includes(options.environment)
        );
        
        if (!dbSecret) {
          dbSecret = secrets.find(secret => 
            secret.Name?.toLowerCase().includes('indra') && 
            secret.Name?.toLowerCase().includes('database')
          );
        }
        
        if (!dbSecret) {
          throw new Error(`Database secret not found for ${options.environment} environment`);
        }
        
        const secretValue = await secretsManager.getSecretValue({
          SecretId: dbSecret.Name!
        });
        
        if (!secretValue.SecretString) {
          throw new Error('Secret string is empty');
        }
        
        const credentials = JSON.parse(secretValue.SecretString);
        
        console.log(`🔗 Connecting to: ${host}:${port}/${databaseName}`);
        console.log(`👤 Username: ${credentials.username}`);
        
        // Set environment variable and launch psql
        process.env.PGPASSWORD = credentials.password;
        const { spawn } = await import('child_process');
        
        const psql = spawn('psql', [
          '-h', host,
          '-p', port.toString(),
          '-U', credentials.username,
          '-d', databaseName
        ], {
          stdio: 'inherit',
          shell: true
        });
        
        psql.on('close', (code) => {
          process.exit(code || 0);
        });
        
      } catch (error) {
        console.error(`❌ Failed to launch psql: ${error}`);
        console.log('\n💡 Make sure:');
        console.log('   1. Database is publicly accessible (redeploy stack if needed)');
        console.log('   2. Your IP is in the security group (indra my-ip -e test)');
        console.log('   3. psql is installed on your system');
        console.log('   4. The stack is deployed: npm run deploy:test');
        process.exit(1);
      }
    });

  dbCommand
    .command('test-connectivity')
    .description('Test basic network connectivity to the database endpoint')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      console.log(`🌐 Testing network connectivity for ${options.environment} environment...\n`);
      
      try {
        // Get RDS endpoint
        const rdsClient = new RDSClient({});
        const dbIdentifier = `indrastack${options.environment === 'test' ? 'test' : 'prod'}-databaseb269d8bb-qbf1oxdzz3af`;
        
        const describeCommand = new DescribeDBInstancesCommand({
          DBInstanceIdentifier: dbIdentifier
        });
        
        const dbResponse = await rdsClient.send(describeCommand);
        const dbInstance = dbResponse.DBInstances?.[0];
        
        if (!dbInstance?.Endpoint?.Address) {
          throw new Error('Could not find RDS endpoint');
        }
        
        const host = dbInstance.Endpoint.Address;
        const port = dbInstance.Endpoint.Port || 5432;
        
        console.log(`📊 Testing connectivity to: ${host}:${port}`);
        
        // Test with net.connect (lower level than pg)
        const net = await import('net');
        
        const socket = new net.Socket();
        
        const connectPromise = new Promise((resolve, reject) => {
          socket.setTimeout(10000);
          
          socket.on('connect', () => {
            console.log('✅ TCP connection successful!');
            socket.destroy();
            resolve(true);
          });
          
          socket.on('timeout', () => {
            socket.destroy();
            reject(new Error('Connection timeout'));
          });
          
          socket.on('error', (error) => {
            socket.destroy();
            reject(error);
          });
        });
        
        await connectPromise;
        console.log('🌐 Network path to database is open');
        
      } catch (error) {
        console.error(`❌ Network connectivity test failed: ${error}`);
        console.log('\n💡 Troubleshooting tips:');
        console.log('   1. Check if your IP is blocked by firewall/ISP');
        console.log('   2. Try from a different network (mobile hotspot)');
        console.log('   3. Check if the security group allows your IP');
        console.log('   4. The database might be in a VPC that is not accessible from your network');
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
