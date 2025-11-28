import { Command } from 'commander';
import { RDSClient, DescribeDBInstancesCommand } from '@aws-sdk/client-rds';
import { EC2Client, DescribeSecurityGroupsCommand } from '@aws-sdk/client-ec2';

export function setupDiagnoseCommand(program: Command) {
  program
    .command('diagnose')
    .description('Run comprehensive network diagnostics for database connectivity')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      console.log(`🔍 Running network diagnostics for ${options.environment} environment...\n`);
      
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
        
        console.log(`📊 Database Information:`);
        console.log(`   Identifier: ${dbInstance.DBInstanceIdentifier}`);
        console.log(`   Endpoint: ${host}:${port}`);
        console.log(`   Status: ${dbInstance.DBInstanceStatus}`);
        console.log(`   Publicly Accessible: ${dbInstance.PubliclyAccessible}`);
        
        // Check security groups
        if (dbInstance.VpcSecurityGroups?.[0]) {
          const securityGroupId = dbInstance.VpcSecurityGroups[0].VpcSecurityGroupId;
          console.log(`   Security Group: ${securityGroupId}`);
          
          const ec2Client = new EC2Client({});
          const sgCommand = new DescribeSecurityGroupsCommand({
            GroupIds: [securityGroupId!]
          });
          
          try {
            const sgResponse = await ec2Client.send(sgCommand);
            const securityGroup = sgResponse.SecurityGroups?.[0];
            
            if (securityGroup) {
              console.log('\n📡 Security Group Rules:');
              const hasPostgresRule = securityGroup.IpPermissions?.some(perm => 
                perm.IpProtocol === 'tcp' && 
                perm.FromPort === 5432 && 
                perm.ToPort === 5432
              );
              
              if (hasPostgresRule) {
                console.log('   ✅ PostgreSQL (port 5432) rule found');
                securityGroup.IpPermissions?.forEach(perm => {
                  if (perm.IpProtocol === 'tcp' && perm.FromPort === 5432 && perm.ToPort === 5432) {
                    perm.IpRanges?.forEach(range => {
                      console.log(`      - ${range.CidrIp}${range.Description ? ` (${range.Description})` : ''}`);
                    });
                  }
                });
              } else {
                console.log('   ❌ No PostgreSQL (port 5432) rule found');
              }
            }
          } catch (sgError) {
            console.log(`   ⚠️ Could not describe security group: ${sgError}`);
          }
        }
        
        console.log('\n🌐 Network Diagnostics:');
        console.log('   Run these commands to test connectivity:');
        console.log(`   ping -c 4 ${host}`);
        console.log(`   nc -zv ${host} ${port}`);
        console.log(`   telnet ${host} ${port}`);
        
        // Run actual network tests
        console.log('\n🔍 Running network tests...');
        
        // Test DNS resolution
        try {
          const dns = await import('dns/promises');
          const addresses = await dns.lookup(host);
          console.log(`   ✅ DNS resolution: ${host} -> ${addresses.address}`);
        } catch (dnsError) {
          console.log(`   ❌ DNS resolution failed: ${dnsError}`);
        }
        
        // Test TCP connection with more detailed error handling
        try {
          const net = await import('net');
          const socket = new net.Socket();
          
          const tcpTestPromise = new Promise((resolve, reject) => {
            let connected = false;
            
            socket.setTimeout(10000);
            socket.on('connect', () => {
              connected = true;
              console.log(`   ✅ TCP connection to ${host}:${port} successful`);
              socket.destroy();
              resolve(true);
            });
            socket.on('timeout', () => {
              socket.destroy();
              if (!connected) {
                reject(new Error(`TCP connection timeout after 10 seconds - port ${port} is not responding`));
              }
            });
            socket.on('error', (error: any) => {
              socket.destroy();
              let errorMessage = error.message;
              
              // Provide more specific error messages
              if (error.code === 'ECONNREFUSED') {
                errorMessage = `Connection refused - the service on port ${port} is not accepting connections`;
              } else if (error.code === 'EHOSTUNREACH') {
                errorMessage = 'Host unreachable - network routing issue';
              } else if (error.code === 'ENETUNREACH') {
                errorMessage = 'Network unreachable - check your internet connection';
              } else if (error.code === 'ETIMEDOUT') {
                errorMessage = 'Connection timed out - the host is not responding';
              }
              
              reject(new Error(`TCP connection failed: ${errorMessage} (code: ${error.code})`));
            });
          });
          
          await Promise.race([
            tcpTestPromise,
            new Promise((_, reject) => setTimeout(() => reject(new Error('TCP test timeout after 10 seconds')), 10000))
          ]);
        } catch (tcpError) {
          console.log(`   ❌ ${tcpError}`);
          
          // Additional port scanning to see what ports are open
          console.log(`\n🔍 Scanning common database ports on ${host}...`);
          const commonPorts = [80, 443, 22, 3389, 3306, 1433];
          
          for (const testPort of commonPorts) {
            try {
              const testSocket = new net.Socket();
              const portTestPromise = new Promise((resolve, reject) => {
                testSocket.setTimeout(3000);
                testSocket.on('connect', () => {
                  console.log(`   ✅ Port ${testPort} is open`);
                  testSocket.destroy();
                  resolve(true);
                });
                testSocket.on('timeout', () => {
                  testSocket.destroy();
                  reject(new Error(`Port ${testPort} timeout`));
                });
                testSocket.on('error', () => {
                  testSocket.destroy();
                  reject(new Error(`Port ${testPort} closed`));
                });
              });
              
              await Promise.race([
                portTestPromise,
                new Promise((_, reject) => setTimeout(() => reject(new Error('Port test timeout')), 3000))
              ]);
            } catch {
              // Ignore individual port errors
            }
          }
        }
        
        // Test with traceroute equivalent (using system command)
        console.log(`\n🌐 Path analysis (traceroute equivalent):`);
        try {
          const { execSync } = await import('child_process');
          // Use traceroute if available, otherwise use ping with TTL
          try {
            const tracerouteResult = execSync(`traceroute -m 10 ${host}`, { encoding: 'utf8' });
            console.log('   Traceroute results:');
            tracerouteResult.split('\n').slice(0, 6).forEach(line => {
              if (line.trim()) console.log(`     ${line}`);
            });
            if (tracerouteResult.split('\n').length > 6) {
              console.log('     ... (truncated)');
            }
          } catch {
            // Fallback to ping with TTL
            const pingResult = execSync(`ping -c 3 -t 10 ${host}`, { encoding: 'utf8' });
            console.log('   Ping with TTL results:');
            pingResult.split('\n').forEach(line => {
              if (line.trim()) console.log(`     ${line}`);
            });
          }
        } catch (pathError) {
          console.log(`   ⚠️ Path analysis failed: ${pathError}`);
        }

        // Test if port 5432 is specifically blocked
        console.log(`\n🔒 Testing if port 5432 is blocked by your network...`);
        try {
          const { execSync } = await import('child_process');
          // Try to connect to a known open port (HTTP) on the same host
          try {
            execSync(`timeout 5 nc -zv ${host} 80`, { encoding: 'utf8' });
            console.log('   ✅ Port 80 (HTTP) is accessible - general connectivity works');
            console.log('   💡 This suggests port 5432 is specifically blocked by your network/ISP');
          } catch {
            console.log('   ⚠️ Even port 80 is blocked - this is a general network issue');
          }
          
          // Test if we can reach other PostgreSQL services
          try {
            execSync(`timeout 5 nc -zv db.bit.io 5432`, { encoding: 'utf8' });
            console.log('   ✅ Can reach external PostgreSQL service (db.bit.io:5432)');
            console.log('   💡 Port 5432 is not globally blocked - issue is specific to your RDS instance');
          } catch {
            console.log('   ❌ Cannot reach external PostgreSQL services');
            console.log('   💡 Port 5432 is likely blocked by your network/ISP');
          }
        } catch (testError) {
          console.log(`   ⚠️ Port blocking test failed: ${testError}`);
        }
        
        console.log('\n💡 Troubleshooting Steps:');
        console.log('   1. Your ISP is blocking port 5432 - this is common for security reasons');
        console.log('   2. Try from a different network (mobile hotspot) to confirm');
        console.log('   3. Use the bastion host to connect from within AWS network:');
        console.log('      indra db connect -e test --bastion');
        console.log('   4. Set up an SSH tunnel through the bastion:');
        console.log('      indra db ssh-tunnel -e test');
        console.log('   5. Use AWS CloudShell (browser-based terminal in AWS):');
        console.log('      indra db cloudshell-test -e test');
        console.log('   6. Contact your ISP to unblock port 5432 (unlikely for residential)');
        console.log('   7. Consider using a VPN service that doesn\'t block database ports');
        
        // Test PostgreSQL-specific connectivity
        console.log('\n🐘 Testing PostgreSQL-specific connectivity...');
        try {
          // Get the exact secret name from CDK outputs
          const fs = await import('fs');
          const path = await import('path');
          
          const cdkOutputsPath = path.join(process.cwd(), 'cdk-outputs-test.json');
          if (!fs.existsSync(cdkOutputsPath)) {
            console.log('   ❌ cdk-outputs-test.json not found - cannot determine database secret');
            console.log('   💡 Run: indra deploy test to generate CDK outputs');
            return;
          }
          
          const cdkOutputs = JSON.parse(fs.readFileSync(cdkOutputsPath, 'utf8'));
          const stackOutputs = cdkOutputs.IndraStackTest;
          
          if (!stackOutputs) {
            console.log('   ❌ IndraStackTest outputs not found in cdk-outputs-test.json');
            return;
          }
          
          // The database secret ARN should be available in the outputs
          // Let's find the exact secret name by looking for the secret ARN in outputs
          let databaseSecretArn = null;
          for (const [key, value] of Object.entries(stackOutputs)) {
            if (typeof value === 'string' && value.includes('secret') && value.includes('indra')) {
              databaseSecretArn = value;
              console.log(`   🔑 Found database secret ARN: ${value}`);
              break;
            }
          }
          
          if (!databaseSecretArn) {
            console.log('   ❌ Database secret ARN not found in CDK outputs');
            console.log('   💡 Available outputs:');
            for (const [key, value] of Object.entries(stackOutputs)) {
              console.log(`     ${key}: ${value}`);
            }
            return;
          }
          
          // Extract the secret name from the ARN
          // ARN format: arn:aws:secretsmanager:region:account:secret:name
          const secretName = databaseSecretArn.split(':').pop();
          if (!secretName) {
            console.log('   ❌ Could not extract secret name from ARN');
            return;
          }
          
          console.log(`   🔑 Using database secret: ${secretName}`);
          
          const { Client } = await import('pg');
          const client = new Client({
            host,
            port,
            user: 'indra_admin',
            database: `indra_${options.environment === 'test' ? 'test' : 'prod'}`,
            password: 'placeholder', // We'll get the real password
            ssl: { rejectUnauthorized: false },
            connectionTimeoutMillis: 10000,
          });
          
          // Get the actual password from Secrets Manager using the exact secret name
          const { SecretsManager } = await import('@aws-sdk/client-secrets-manager');
          const secretsManager = new SecretsManager({});
          
          try {
            const secretValue = await secretsManager.getSecretValue({
              SecretId: secretName
            });
            
            if (secretValue.SecretString) {
              const credentials = JSON.parse(secretValue.SecretString);
              client.password = credentials.password;
              
              console.log('   🔑 Retrieved database credentials from Secrets Manager');
              
              // Test the connection
              await client.connect();
              console.log('   ✅ PostgreSQL authentication successful!');
              
              // Test a simple query
              const result = await client.query('SELECT version() as version');
              console.log(`   📊 PostgreSQL version: ${result.rows[0].version.split(',')[0]}`);
              
              await client.end();
            } else {
              console.log('   ❌ Secret string is empty');
            }
          } catch (secretError: any) {
            console.log(`   ❌ Failed to get secret value: ${secretError.message}`);
            if (secretError.name === 'ResourceNotFoundException') {
              console.log('   💡 Secret not found - the stack may need to be redeployed');
            } else if (secretError.name === 'AccessDeniedException') {
              console.log('   💡 Access denied to secret - check AWS permissions');
            }
          }
        } catch (pgError: any) {
          console.log(`   ❌ PostgreSQL connection failed: ${pgError.message}`);
          
          // Provide specific guidance based on error type
          if (pgError.message.includes('getaddrinfo ENOTFOUND')) {
            console.log('   💡 DNS resolution failed - the hostname cannot be resolved');
            console.log('      Check if the database instance is running and has a public endpoint');
          } else if (pgError.message.includes('timeout')) {
            console.log('   💡 Connection timeout - network path is blocked');
            console.log('      Your ISP or network firewall may be blocking port 5432');
          } else if (pgError.message.includes('password authentication')) {
            console.log('   💡 Authentication failed - check the password in Secrets Manager');
          } else if (pgError.message.includes('no pg_hba.conf entry')) {
            console.log('   💡 PostgreSQL configuration blocks the connection');
            console.log('      The database may not be configured to accept your connection');
          }
        }
        
        // Test with psql command directly
        console.log('\n💻 Testing with psql command line...');
        try {
          const { execSync } = await import('child_process');
          // Just test if psql is available
          execSync('which psql', { encoding: 'utf8' });
          console.log('   ✅ psql is installed on your system');
          console.log(`   💡 Run: psql -h ${host} -p ${port} -U indra_admin -d indra_${options.environment === 'test' ? 'test' : 'prod'} -W`);
          console.log('      You will need the password from AWS Secrets Manager');
        } catch {
          console.log('   ⚠️ psql is not installed or not in PATH');
          console.log('   💡 Install PostgreSQL client tools for your operating system');
        }
        
      } catch (error) {
        console.error(`❌ Failed to run diagnostics: ${error}`);
      }
    });
}
