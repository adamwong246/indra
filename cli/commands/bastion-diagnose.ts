import { Command } from 'commander';
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';
import { EC2Client, DescribeInstancesCommand, DescribeSecurityGroupsCommand } from '@aws-sdk/client-ec2';

export function setupBastionDiagnoseCommand(program: Command) {
  program
    .command('bastion-diagnose')
    .description('Diagnose bastion host connectivity issues')
    .option('-e, --environment <env>', 'Environment (test|prod)', 'test')
    .action(async (options: { environment: string }) => {
      if (options.environment !== 'test') {
        console.log('❌ Bastion host is only available for test environment');
        return;
      }
      
      console.log('🔍 Diagnosing bastion host connectivity...\n');
      
      try {
        // Get bastion host IP
        const cloudFormationClient = new CloudFormationClient({});
        
        const describeStacksCommand = new DescribeStacksCommand({
          StackName: 'IndraStackTest'
        });
        
        const response = await cloudFormationClient.send(describeStacksCommand);
        const stack = response.Stacks?.[0];
        const bastionIpOutput = stack?.Outputs?.find(output => 
          output.OutputKey === 'BastionHostPublicIp' || 
          output.OutputKey === 'OutputsStackBastionHostPublicIp0DD39173'
        );
        
        if (!bastionIpOutput?.OutputValue) {
          throw new Error('Could not find bastion host IP');
        }
        
        const bastionIp = bastionIpOutput.OutputValue;
        
        console.log(`📊 Bastion Host Information:`);
        console.log(`   Public IP: ${bastionIp}`);
        
        // First, we need to find the instance ID by IP address
        const ec2Client = new EC2Client({});
        
        // Describe instances to find the one with our IP
        const instancesCommand = new DescribeInstancesCommand({
          Filters: [
            {
              Name: 'ip-address',
              Values: [bastionIp]
            }
          ]
        });
        
        let instancesResponse;
        try {
          instancesResponse = await ec2Client.send(instancesCommand);
          const instance = instancesResponse.Reservations?.[0]?.Instances?.[0];
          
          if (instance) {
            console.log(`   State: ${instance.State?.Name}`);
            console.log(`   Instance Type: ${instance.InstanceType}`);
            console.log(`   Launch Time: ${instance.LaunchTime}`);
            
            if (instance.State?.Name !== 'running') {
              console.log(`   ⚠️  Instance is not running. Current state: ${instance.State?.Name}`);
            }
          } else {
            console.log('   ❌ Could not find instance with the specified IP');
          }
        } catch (error) {
          console.log(`   ❌ Could not describe instance: ${error}`);
        }

        // Try to get instance system logs
        console.log(`\n📋 Checking instance system logs...`);
        try {
          // Get the instance ID from the response
          const instanceId = instancesResponse?.Reservations?.[0]?.Instances?.[0]?.InstanceId;
          if (!instanceId) {
            console.log('   ❌ Could not find instance ID');
          } else {
            console.log(`   Instance ID: ${instanceId}`);
            const logCommand = new EC2Client({}).send(new (await import('@aws-sdk/client-ec2')).GetConsoleOutputCommand({
              InstanceId: instanceId
            }));
            const logResponse = await logCommand;
            if (logResponse.Output) {
              const logs = Buffer.from(logResponse.Output, 'base64').toString();
              const lastLines = logs.split('\n').slice(-20).join('\n');
              console.log('   Last 20 lines of system logs:');
              console.log('   ' + lastLines.split('\n').join('\n   '));
              
              // Check if SSH service is running
              if (logs.includes('Started OpenSSH server daemon')) {
                console.log('   ✅ SSH service appears to be running');
              } else {
                console.log('   ⚠️ SSH service status unclear from logs');
              }
              
              // Check for any SSH-related errors
              if (logs.toLowerCase().includes('ssh') && logs.toLowerCase().includes('error')) {
                console.log('   ⚠️ Potential SSH errors found in logs');
              }
            } else {
              console.log('   No system logs available yet (instance may still be booting)');
            }
          }
        } catch (logError) {
          console.log(`   ⚠️ Could not retrieve system logs: ${logError}`);
        }

        // Check security group rules
        console.log(`\n🔒 Checking bastion host security group...`);
        try {
          const instancesResponse = await ec2Client.send(instancesCommand);
          const instance = instancesResponse.Reservations?.[0]?.Instances?.[0];
          if (instance && instance.SecurityGroups?.[0]?.GroupId) {
            const describeSgCommand = new DescribeSecurityGroupsCommand({
              GroupIds: [instance.SecurityGroups[0].GroupId]
            });
            const sgResponse = await ec2Client.send(describeSgCommand);
            const securityGroup = sgResponse.SecurityGroups?.[0];
            
            if (securityGroup) {
              console.log(`   Security Group ID: ${securityGroup.GroupId}`);
              console.log(`   Security Group Name: ${securityGroup.GroupName}`);
              
              const sshRule = securityGroup.IpPermissions?.find(perm => 
                perm.IpProtocol === 'tcp' && 
                perm.FromPort === 22 && 
                perm.ToPort === 22
              );
              
              if (sshRule) {
                console.log('   ✅ SSH rule found in security group');
                sshRule.IpRanges?.forEach(range => {
                  console.log(`      - ${range.CidrIp}${range.Description ? ` (${range.Description})` : ''}`);
                });
                
                // Check if the security group allows your current IP
                try {
                  const response = await fetch('https://api.ipify.org?format=json');
                  const data = await response.json();
                  const currentIp = data.ip;
                  const allowsCurrentIp = sshRule.IpRanges?.some(range => {
                    // Check if CIDR block includes current IP
                    if (range.CidrIp === '0.0.0.0/0') return true;
                    // Simple check for exact IP match (for /32)
                    if (range.CidrIp === `${currentIp}/32`) return true;
                    return false;
                  });
                  
                  if (allowsCurrentIp) {
                    console.log(`   ✅ Security group allows connections from your IP (${currentIp})`);
                  } else {
                    console.log(`   ❌ Security group may not allow connections from your IP (${currentIp})`);
                    console.log('   💡 Add your IP to the security group or use 0.0.0.0/0 for testing');
                  }
                } catch (ipError) {
                  console.log(`   ⚠️ Could not check if security group allows your IP: ${ipError}`);
                }
              } else {
                console.log('   ❌ No SSH rule found in security group');
              }
            } else {
              console.log('   ❌ Could not find security group information');
            }
          } else {
            console.log('   ❌ Could not find instance or security group');
          }
        } catch (sgError) {
          console.log(`   ⚠️ Could not check security group: ${sgError}`);
        }

        // Check network interface and subnet configuration
        console.log(`\n🌐 Checking network configuration...`);
        try {
          const instancesResponse = await ec2Client.send(instancesCommand);
          const instance = instancesResponse?.Reservations?.[0]?.Instances?.[0];
          if (instance) {
            console.log(`   Public IP: ${instance.PublicIpAddress}`);
            console.log(`   Private IP: ${instance.PrivateIpAddress}`);
            console.log(`   Subnet ID: ${instance.SubnetId}`);
            console.log(`   VPC ID: ${instance.VpcId}`);
            
            // Check if instance has a public IP
            if (!instance.PublicIpAddress) {
              console.log('   ❌ Instance does not have a public IP address');
            } else {
              console.log('   ✅ Instance has a public IP address');
            }
            
            // Check if instance is in a public subnet
            const ec2Client = new EC2Client({});
            const subnetCommand = new (await import('@aws-sdk/client-ec2')).DescribeSubnetsCommand({
              SubnetIds: [instance.SubnetId!]
            });
            const subnetResponse = await ec2Client.send(subnetCommand);
            const subnet = subnetResponse.Subnets?.[0];
            
            if (subnet) {
              const isPublic = subnet.MapPublicIpOnLaunch || false;
              console.log(`   Public IP on launch: ${isPublic}`);
              
              // Check route table for internet gateway
              const routeTableCommand = new (await import('@aws-sdk/client-ec2')).DescribeRouteTablesCommand({
                Filters: [{
                  Name: 'association.subnet-id',
                  Values: [instance.SubnetId!]
                }]
              });
              
              try {
                const routeTableResponse = await ec2Client.send(routeTableCommand);
                const routeTable = routeTableResponse.RouteTables?.[0];
                const hasInternetGateway = routeTable?.Routes?.some(route => 
                  route.GatewayId?.startsWith('igw-')
                );
                
                if (hasInternetGateway) {
                  console.log('   ✅ Subnet has route to internet gateway');
                } else {
                  console.log('   ❌ Subnet does not have route to internet gateway');
                }
              } catch (routeError) {
                console.log(`   ⚠️ Could not check route table: ${routeError}`);
              }
              
              // Check Network ACLs
              console.log(`\n🔒 Checking Network ACLs...`);
              try {
                const naclCommand = new (await import('@aws-sdk/client-ec2')).DescribeNetworkAclsCommand({
                  Filters: [{
                    Name: 'association.subnet-id',
                    Values: [instance.SubnetId!]
                  }]
                });
                const naclResponse = await ec2Client.send(naclCommand);
                const nacl = naclResponse.NetworkAcls?.[0];
                
                if (nacl) {
                  console.log(`   Network ACL ID: ${nacl.NetworkAclId}`);
                  console.log(`   Is Default: ${nacl.IsDefault}`);
                  
                  // Check if there are any deny rules for SSH
                  const sshDenyRules = nacl.Entries?.filter(entry => 
                    entry.Protocol === '6' && // TCP
                    entry.PortRange?.From === 22 &&
                    entry.PortRange?.To === 22 &&
                    entry.RuleAction === 'deny'
                  );
                  
                  if (sshDenyRules && sshDenyRules.length > 0) {
                    console.log('   ❌ Network ACL has deny rules for SSH (port 22)');
                  } else {
                    console.log('   ✅ No explicit deny rules for SSH found in Network ACL');
                  }
                  
                  // Check if there are allow rules for SSH
                  const sshAllowRules = nacl.Entries?.filter(entry => 
                    entry.Protocol === '6' && // TCP
                    entry.PortRange?.From === 22 &&
                    entry.PortRange?.To === 22 &&
                    entry.RuleAction === 'allow'
                  );
                  
                  if (sshAllowRules && sshAllowRules.length > 0) {
                    console.log('   ✅ Network ACL has allow rules for SSH');
                  } else {
                    console.log('   ⚠️ No explicit allow rules for SSH found in Network ACL');
                  }
                }
              } catch (naclError) {
                console.log(`   ⚠️ Could not check Network ACLs: ${naclError}`);
              }
            }
          } else {
            console.log('   ❌ Could not find instance information');
          }
        } catch (networkError) {
          console.log(`   ⚠️ Could not check network configuration: ${networkError}`);
        }
        
        // Test network connectivity with more detailed diagnostics
        console.log(`\n🌐 Testing network connectivity to ${bastionIp}:22...`);
        try {
          const net = await import('net');
          const socket = new net.Socket();
          
          const networkTestPromise = new Promise((resolve, reject) => {
            socket.setTimeout(10000);
            socket.on('connect', () => {
              console.log('   ✅ TCP connection established to port 22');
              socket.destroy();
              resolve(true);
            });
            socket.on('timeout', () => {
              socket.destroy();
              reject(new Error('Network connection timeout - port 22 is not responding'));
            });
            socket.on('error', (error) => {
              socket.destroy();
              reject(error);
            });
          });
          
          await Promise.race([
            networkTestPromise,
            new Promise((_, reject) => setTimeout(() => reject(new Error('Network test timeout after 10 seconds')), 10000))
          ]);
        } catch (networkError) {
          console.log(`   ❌ Network connectivity failed: ${networkError}`);
          console.log('   💡 This suggests:');
          console.log('      - Security group blocks port 22');
          console.log('      - Instance firewall (iptables) blocks SSH');
          console.log('      - Network routing issue');
          console.log('      - Network ACL blocks traffic');
          console.log('      - Your local firewall blocks outbound SSH');
          console.log('      - SSH service is not running or not listening on port 22');
          
          // Additional diagnostics
          console.log('\n🔍 Running additional network diagnostics...');
          try {
            const { execSync } = await import('child_process');
            // Test if we can reach the IP at all
            console.log('   Testing ICMP (ping) connectivity...');
            try {
              execSync(`ping -c 3 ${bastionIp}`, { stdio: 'inherit' });
            } catch (pingError) {
              console.log(`   ❌ Ping failed: ${pingError}`);
            }
            
            // Test other common ports
            console.log('   Testing other common ports...');
            const testPorts = [80, 443, 3389];
            for (const port of testPorts) {
              try {
                const testSocket = new net.Socket();
                const portTestPromise = new Promise((resolve, reject) => {
                  testSocket.setTimeout(5000);
                  testSocket.on('connect', () => {
                    console.log(`   ✅ Port ${port} is open`);
                    testSocket.destroy();
                    resolve(true);
                  });
                  testSocket.on('timeout', () => {
                    testSocket.destroy();
                    reject(new Error(`Port ${port} timeout`));
                  });
                  testSocket.on('error', () => {
                    testSocket.destroy();
                    reject(new Error(`Port ${port} closed`));
                  });
                });
                
                await Promise.race([
                  portTestPromise,
                  new Promise((_, reject) => setTimeout(() => reject(new Error('Port test timeout')), 5000))
                ]).catch(() => {
                  console.log(`   ❌ Port ${port} is not accessible`);
                });
              } catch (portError) {
                // Ignore individual port errors
              }
            }
          } catch (diagError) {
            console.log(`   ⚠️ Additional diagnostics failed: ${diagError}`);
          }
        }
        
        // Test SSH with verbose output
        console.log(`\n🔐 Testing SSH connectivity...`);
        console.log(`   Run this command to see detailed SSH output:`);
        console.log(`   ssh -v -i ~/.ssh/id_rsa ec2-user@${bastionIp}`);
        
        // Check if SSH is listening on the instance using SSM if available
        console.log(`\n🔍 Checking SSH service status on the instance...`);
        try {
          // Get the instance ID first
          const instancesResponse = await ec2Client.send(instancesCommand);
          const instance = instancesResponse.Reservations?.[0]?.Instances?.[0];
          const instanceId = instance?.InstanceId;
          
          if (!instanceId) {
            console.log('   ❌ Could not find instance ID');
          } else {
            // Try to import SSM client, but handle if it's not available
            const { SSMClient, SendCommandCommand, GetCommandInvocationCommand } = await import('@aws-sdk/client-ssm');
            const ssmClient = new SSMClient({});
            
            // First, check if the instance is ready for SSM
            console.log('   Checking if instance is ready for SSM commands...');
            
            const sendCommand = new SendCommandCommand({
              InstanceIds: [instanceId],
              DocumentName: 'AWS-RunShellScript',
              Parameters: {
                commands: [
                  'echo "SSM connection test"',
                  'sudo systemctl status sshd --no-pager',
                  'sudo netstat -tlnp | grep :22 || echo "SSH not listening on port 22"',
                  'sudo ps aux | grep sshd | grep -v grep || echo "SSH daemon not found"',
                  'sudo systemctl status amazon-ssm-agent --no-pager'
                ]
              }
            });
            
            const commandResult = await ssmClient.send(sendCommand);
            const commandId = commandResult.Command?.CommandId;
            
            if (!commandId) {
              throw new Error('No command ID returned from SSM');
            }
            
            // Wait longer for command to execute
            await new Promise(resolve => setTimeout(resolve, 5000));
            
            const getCommandResult = new GetCommandInvocationCommand({
              CommandId: commandId,
              InstanceId: instanceId
            });
            
            const invocationResult = await ssmClient.send(getCommandResult);
            if (invocationResult.Status === 'Success') {
              console.log('   SSH Service Status:');
              console.log('   ' + invocationResult.StandardOutputContent?.split('\n').join('\n   '));
            } else {
              console.log(`   SSM command status: ${invocationResult.Status}`);
              console.log(`   Error: ${invocationResult.StandardErrorContent || 'No error details'}`);
            }
          }
        } catch (ssmError: any) {
          console.log(`   ⚠️ Could not check SSH service via SSM: ${ssmError.message}`);
          if (ssmError.name === 'InvalidInstanceId') {
            console.log('   💡 The instance may not be ready for SSM commands yet.');
            console.log('   💡 This can happen if:');
            console.log('      - The SSM agent is not installed or running');
            console.log('      - The instance is still initializing');
            console.log('      - The IAM role permissions are incorrect');
            console.log('   💡 Run detailed SSM diagnostics: indra network ssm-diagnose -e test');
            console.log('   💡 Or wait a few minutes and try again');
          }
        }
        
        // Test SSH connection using child process
        try {
          const { execSync } = await import('child_process');
          console.log(`\n   Testing SSH connection (timeout: 10 seconds)...`);
          execSync(`timeout 10 ssh -o ConnectTimeout=5 -o BatchMode=yes -o StrictHostKeyChecking=no -i ~/.ssh/id_rsa ec2-user@${bastionIp} "echo 'SSH connection successful'"`, {
            stdio: 'inherit'
          });
          console.log('   ✅ SSH connection successful');
        } catch (sshError) {
          console.log(`   ❌ SSH connection failed: ${sshError}`);
        }
        
        console.log(`\n💡 Troubleshooting Steps:`);
        console.log(`   1. Check if the instance is running: AWS Console -> EC2 -> Instances`);
        console.log(`   2. Verify security group allows SSH (port 22) from your IP`);
        console.log(`   3. Check instance status checks in AWS Console`);
        console.log(`   4. The instance might be stuck in initial setup - wait a few minutes`);
        console.log(`   5. Try different SSH keys:`);
        console.log(`      ssh -i ~/.ssh/id_rsa ec2-user@${bastionIp}`);
        console.log(`      ssh -i ~/.ssh/indra-bastion ec2-user@${bastionIp}`);
        console.log(`   6. Check instance system logs in AWS Console for boot issues`);
        console.log(`   7. Try from a different network (mobile hotspot)`);
        console.log(`   8. The instance might need to be recreated (redeploy stack)`);
        console.log(`\n🔄 To force recreate the bastion host:`);
        console.log(`   indra deploy test --force`);
        
      } catch (error) {
        console.error(`❌ Failed to diagnose bastion host: ${error}`);
      }
    });
}
