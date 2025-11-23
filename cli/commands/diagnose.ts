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
        
        // Test TCP connection
        try {
          const net = await import('net');
          const socket = new net.Socket();
          
          const tcpTestPromise = new Promise((resolve, reject) => {
            socket.setTimeout(10000);
            socket.on('connect', () => {
              socket.destroy();
              resolve(true);
            });
            socket.on('timeout', () => {
              socket.destroy();
              reject(new Error('TCP connection timeout'));
            });
            socket.on('error', (error) => {
              socket.destroy();
              reject(error);
            });
          });
          
          await Promise.race([
            tcpTestPromise,
            new Promise((_, reject) => setTimeout(() => reject(new Error('TCP test timeout')), 10000))
          ]);
          console.log(`   ✅ TCP connection to ${host}:${port} successful`);
        } catch (tcpError) {
          console.log(`   ❌ TCP connection failed: ${tcpError}`);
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
        
        console.log('\n💡 Troubleshooting Steps:');
        console.log('   1. Check if your network firewall blocks outbound connections to port 5432');
        console.log('   2. Try from a different network (mobile hotspot)');
        console.log('   3. Check if your ISP blocks certain ports');
        console.log('   4. The database might be in a VPC that is not accessible from your network');
        console.log('   5. Try using AWS CloudShell to test from within AWS network');
        console.log('   6. Use the bastion host: indra network bastion-info -e test');
        console.log('   7. Check if the database endpoint resolves to a private IP (use nslookup)');
        
      } catch (error) {
        console.error(`❌ Failed to run diagnostics: ${error}`);
      }
    });
}
