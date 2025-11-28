import { Command } from "commander";
import { SecretsManager } from "@aws-sdk/client-secrets-manager";
import migrations from "./db/migrations";

export function setupDbCommands(program: Command) {
  const dbCommand = program.command("db").description("Database operations");

  migrations(dbCommand);

  dbCommand
    .command("setup-ssh")
    .description("Setup SSH key as part of developer onboarding")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .option(
      "--key-path <path>",
      "Path to your SSH key (default: ~/.ssh/id_rsa)"
    )
    .action(async (options: { environment: string; keyPath?: string }) => {
      if (options.environment !== "test") {
        console.log("❌ SSH setup is only available for test environment");
        process.exit(1);
      }

      console.log("🔑 Setting up SSH key for bastion host access...\n");

      try {
        const fs = await import("fs");
        const keyPath = options.keyPath || "~/.ssh/id_rsa";
        const resolvedKeyPath = keyPath.replace(
          "~",
          process.env.HOME || process.env.USERPROFILE || "~"
        );

        // Check if SSH key exists
        if (!fs.existsSync(resolvedKeyPath)) {
          console.log(`❌ SSH key not found at: ${resolvedKeyPath}`);
          console.log("\n💡 To generate a new SSH key, run:");
          console.log("   ssh-keygen -t rsa -b 4096 -f ~/.ssh/id_rsa");
          console.log("\n💡 Or specify a different key path with --key-path");
          process.exit(1);
        }

        // Read outputs from cdk-outputs-test.json
        const outputsPath = "cdk-outputs-test.json";
        if (!fs.existsSync(outputsPath)) {
          throw new Error(
            "cdk-outputs-test.json not found. Please deploy the stack first."
          );
        }

        const outputsData = JSON.parse(fs.readFileSync(outputsPath, "utf8"));
        const stackOutputs = outputsData.IndraStackTest;

        if (!stackOutputs) {
          throw new Error(
            "Could not find IndraStackTest outputs in cdk-outputs-test.json"
          );
        }

        // Get bastion host IP from outputs
        const bastionIp = stackOutputs.OutputsStackBastionHostPublicIp0DD39173;
        if (!bastionIp) {
          throw new Error("Could not find bastion host IP in outputs");
        }

        console.log("✅ SSH key setup complete!");
        console.log(`\n📋 Your SSH key is at: ${resolvedKeyPath}`);
        console.log(`🌐 Bastion host IP: ${bastionIp}`);
        console.log(`\n🔗 Test SSH connection:`);
        console.log(`   ssh -i ${resolvedKeyPath} ec2-user@${bastionIp}`);
        console.log(`\n🚀 To connect to database:`);
        console.log(`   indra db psql -e test`);
      } catch (error) {
        console.error(`❌ Failed to setup SSH: ${error}`);
        process.exit(1);
      }
    });

  dbCommand
    .command("bastion-network")
    .description("Check bastion host network configuration")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .action(async (options: { environment: string }) => {
      if (options.environment !== "test") {
        console.log("❌ Bastion network check is only available for test environment");
        process.exit(1);
      }

      console.log("🔍 Checking bastion host network configuration...\n");

      try {
        const fs = await import("fs");

        // Read outputs from cdk-outputs-test.json
        const outputsPath = "cdk-outputs-test.json";
        if (!fs.existsSync(outputsPath)) {
          throw new Error(
            "cdk-outputs-test.json not found. Please deploy the stack first."
          );
        }

        const outputsData = JSON.parse(fs.readFileSync(outputsPath, "utf8"));
        const stackOutputs = outputsData.IndraStackTest;

        if (!stackOutputs) {
          throw new Error(
            "Could not find IndraStackTest outputs in cdk-outputs-test.json"
          );
        }

        // Get bastion host IP and instance ID from outputs
        const bastionIp = stackOutputs.OutputsStackBastionHostPublicIp0DD39173;
        const instanceId = stackOutputs.DatabaseStackBastionHostBastionHostId291C39FF;

        if (!bastionIp) {
          throw new Error("Could not find bastion host IP in outputs");
        }
        if (!instanceId) {
          throw new Error("Could not find bastion host instance ID in outputs");
        }

        console.log(`📊 Bastion Host Network Information:`);
        console.log(`   Public IP: ${bastionIp}`);
        console.log(`   Instance ID: ${instanceId}`);

        // Check EC2 instance details
        const { EC2Client, DescribeInstancesCommand } = await import(
          "@aws-sdk/client-ec2"
        );
        const ec2Client = new EC2Client({});

        const describeCommand = new DescribeInstancesCommand({
          InstanceIds: [instanceId],
        });

        const response = await ec2Client.send(describeCommand);
        const instance = response.Reservations?.[0]?.Instances?.[0];

        if (instance) {
          console.log(`\n🔍 Instance Details:`);
          console.log(`   State: ${instance.State?.Name}`);
          console.log(`   Subnet ID: ${instance.SubnetId}`);
          console.log(`   VPC ID: ${instance.VpcId}`);
          console.log(`   Public IP: ${instance.PublicIpAddress}`);
          console.log(`   Private IP: ${instance.PrivateIpAddress}`);
          
          // Check network interfaces
          console.log(`\n🔌 Network Interfaces:`);
          instance.NetworkInterfaces?.forEach((ni, index) => {
            console.log(`   Interface ${index}:`);
            console.log(`     ID: ${ni.NetworkInterfaceId}`);
            console.log(`     Subnet ID: ${ni.SubnetId}`);
            console.log(`     Private IP: ${ni.PrivateIpAddress}`);
            console.log(`     Public IP: ${ni.Association?.PublicIp}`);
            console.log(`     Groups: ${ni.Groups?.map(g => `${g.GroupName} (${g.GroupId})`).join(', ')}`);
          });

          // Check security groups
          console.log(`\n🔒 Security Groups:`);
          instance.SecurityGroups?.forEach((sg) => {
            console.log(`   - ${sg.GroupName} (${sg.GroupId})`);
          });

          // Describe security group rules
          if (instance.SecurityGroups && instance.SecurityGroups.length > 0) {
            console.log(`\n📋 Security Group Rules:`);
            const { DescribeSecurityGroupsCommand } = await import("@aws-sdk/client-ec2");
            for (const sg of instance.SecurityGroups) {
              const sgCommand = new DescribeSecurityGroupsCommand({
                GroupIds: [sg.GroupId!]
              });
              const sgResponse = await ec2Client.send(sgCommand);
              const securityGroup = sgResponse.SecurityGroups?.[0];
              
              if (securityGroup) {
                console.log(`   ${sg.GroupName} (${sg.GroupId}):`);
                securityGroup.IpPermissions?.forEach(rule => {
                  if (rule.FromPort === 22 && rule.IpProtocol === 'tcp') {
                    console.log(`     SSH Ingress: Port ${rule.FromPort}`);
                    rule.IpRanges?.forEach(range => {
                      console.log(`       Source: ${range.CidrIp}`);
                    });
                  }
                });
              }
            }
          }

          // Check if the subnet is public by looking at its route table
          if (instance.SubnetId) {
            const { DescribeRouteTablesCommand } = await import("@aws-sdk/client-ec2");
            const routeCommand = new DescribeRouteTablesCommand({
              Filters: [{
                Name: 'association.subnet-id',
                Values: [instance.SubnetId]
              }]
            });
            
            try {
              const routeResponse = await ec2Client.send(routeCommand);
              const routeTable = routeResponse.RouteTables?.[0];
              if (routeTable) {
                console.log(`\n🛣️  Route Table: ${routeTable.RouteTableId}`);
                const hasInternetGateway = routeTable.Routes?.some(route => 
                  route.GatewayId?.startsWith('igw-')
                );
                console.log(`   Has Internet Gateway: ${hasInternetGateway ? 'YES (Public Subnet)' : 'NO (Private Subnet)'}`);
                
                if (hasInternetGateway) {
                  console.log(`   ✅ Bastion host is in a public subnet`);
                } else {
                  console.log(`   ❌ Bastion host is NOT in a public subnet - this is the problem!`);
                }
              }
            } catch (error) {
              console.log(`   Could not determine subnet type: ${error}`);
            }
          }
        } else {
          console.log("❌ Could not find bastion host instance");
        }
      } catch (error) {
        console.error(`❌ Failed to check bastion network: ${error}`);
        process.exit(1);
      }
    });

  dbCommand
    .command("bastion-logs")
    .description("Get bastion host system logs")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .action(async (options: { environment: string }) => {
      if (options.environment !== "test") {
        console.log("❌ Bastion logs are only available for test environment");
        process.exit(1);
      }

      console.log("📋 Getting bastion host system logs...\n");

      try {
        const fs = await import("fs");

        // Read outputs from cdk-outputs-test.json
        const outputsPath = "cdk-outputs-test.json";
        if (!fs.existsSync(outputsPath)) {
          throw new Error(
            "cdk-outputs-test.json not found. Please deploy the stack first."
          );
        }

        const outputsData = JSON.parse(fs.readFileSync(outputsPath, "utf8"));
        const stackOutputs = outputsData.IndraStackTest;

        if (!stackOutputs) {
          throw new Error(
            "Could not find IndraStackTest outputs in cdk-outputs-test.json"
          );
        }

        // Get bastion host instance ID from outputs
        const instanceId = stackOutputs.DatabaseStackBastionHostBastionHostId291C39FF;

        if (!instanceId) {
          throw new Error("Could not find bastion host instance ID in outputs");
        }

        // Get instance console output
        const { EC2Client, } = await import("@aws-sdk/client-ec2");
        const ec2Client = new EC2Client({});

        const command = new GetConsoleOutputCommand({
          InstanceId: instanceId,
        });

        const response = await ec2Client.send(command);
        if (response.Output) {
          // The output is base64 encoded
          const buffer = Buffer.from(response.Output, 'base64');
          console.log(buffer.toString('utf8'));
        } else {
          console.log("No console output available (instance might still be initializing)");
        }
      } catch (error) {
        console.error(`❌ Failed to get bastion logs: ${error}`);
        process.exit(1);
      }
    });

  dbCommand
    .command("bastion-status")
    .description("Check bastion host status and connectivity")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .action(async (options: { environment: string }) => {
      if (options.environment !== "test") {
        console.log("❌ Bastion status is only available for test environment");
        process.exit(1);
      }

      console.log("🔍 Checking bastion host status...\n");

      try {
        const fs = await import("fs");

        // Read outputs from cdk-outputs-test.json
        const outputsPath = "cdk-outputs-test.json";
        if (!fs.existsSync(outputsPath)) {
          throw new Error(
            "cdk-outputs-test.json not found. Please deploy the stack first."
          );
        }

        const outputsData = JSON.parse(fs.readFileSync(outputsPath, "utf8"));
        const stackOutputs = outputsData.IndraStackTest;

        if (!stackOutputs) {
          throw new Error(
            "Could not find IndraStackTest outputs in cdk-outputs-test.json"
          );
        }

        // Get bastion host IP from outputs
        const bastionIp = stackOutputs.OutputsStackBastionHostPublicIp0DD39173;
        const instanceId =
          stackOutputs.DatabaseStackBastionHostBastionHostId291C39FF;

        if (!bastionIp) {
          throw new Error("Could not find bastion host IP in outputs");
        }
        if (!instanceId) {
          throw new Error("Could not find bastion host instance ID in outputs");
        }

        console.log(`📊 Bastion Host Information:`);
        console.log(`   Public IP: ${bastionIp}`);
        console.log(`   Instance ID: ${instanceId}`);

        // Check EC2 instance status
        const { EC2Client, DescribeInstancesCommand } = await import(
          "@aws-sdk/client-ec2"
        );
        const ec2Client = new EC2Client({});

        const describeCommand = new DescribeInstancesCommand({
          InstanceIds: [instanceId],
        });

        const response = await ec2Client.send(describeCommand);
        const instance = response.Reservations?.[0]?.Instances?.[0];

        if (instance) {
          console.log(`   State: ${instance.State?.Name}`);
          console.log(`   Instance Type: ${instance.InstanceType}`);
          console.log(`   Launch Time: ${instance.LaunchTime}`);

          // Check security groups
          console.log(`\n🔒 Security Groups:`);
          instance.SecurityGroups?.forEach((sg) => {
            console.log(`   - ${sg.GroupName} (${sg.GroupId})`);
          });

          // Check if instance is running
          if (instance.State?.Name === "running") {
            console.log("\n✅ Bastion host is running");

            // Test basic connectivity
            const { spawn } = await import("child_process");
            console.log("\n🔗 Testing basic connectivity...");

            const ping = spawn("ping", ["-c", "3", bastionIp]);
            ping.on("close", async (code) => {
              if (code === 0) {
                console.log("   ✅ Network connectivity: OK");
              } else {
                console.log("   ❌ Network connectivity: Failed");
              }

              // Test port 22
              const net = await import("net");
              const socket = new net.Socket();
              const portTestPromise = new Promise((resolve) => {
                socket.setTimeout(5000);
                socket.on("connect", () => {
                  console.log("   ✅ Port 22 (SSH) is open");
                  socket.destroy();
                  resolve(true);
                });
                socket.on("timeout", () => {
                  console.log("   ❌ Port 22 (SSH) is not responding");
                  socket.destroy();
                  resolve(false);
                });
                socket.on("error", () => {
                  console.log("   ❌ Port 22 (SSH) is closed or blocked");
                  socket.destroy();
                  resolve(false);
                });
              });

              await portTestPromise;
              console.log("\n💡 Next steps:");
              console.log("   Run: indra db ssh-test -e test");
            });
          } else {
            console.log(
              `\n❌ Bastion host is not running (state: ${instance.State?.Name})`
            );
          }
        } else {
          console.log("❌ Could not find bastion host instance");
        }
      } catch (error) {
        console.error(`❌ Failed to check bastion status: ${error}`);
        process.exit(1);
      }
    });

  dbCommand
    .command("ssh-test")
    .description("Test SSH connection to bastion host")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .option(
      "--key-path <path>",
      "Path to your SSH key (default: ~/.ssh/id_rsa)"
    )
    .action(async (options: { environment: string; keyPath?: string }) => {
      if (options.environment !== "test") {
        console.log("❌ SSH test is only available for test environment");
        process.exit(1);
      }

      console.log("🔍 Testing SSH connection to bastion host...\n");

      try {
        const fs = await import("fs");
        const keyPath = options.keyPath || "~/.ssh/id_rsa";
        const resolvedKeyPath = keyPath.replace(
          "~",
          process.env.HOME || process.env.USERPROFILE || "~"
        );

        // Check if SSH key exists
        if (!fs.existsSync(resolvedKeyPath)) {
          console.log(`❌ SSH key not found at: ${resolvedKeyPath}`);
          console.log("💡 Run: indra db setup-ssh");
          process.exit(1);
        }

        // Read outputs from cdk-outputs-test.json
        const outputsPath = "cdk-outputs-test.json";
        if (!fs.existsSync(outputsPath)) {
          throw new Error(
            "cdk-outputs-test.json not found. Please deploy the stack first."
          );
        }

        const outputsData = JSON.parse(fs.readFileSync(outputsPath, "utf8"));
        const stackOutputs = outputsData.IndraStackTest;

        if (!stackOutputs) {
          throw new Error(
            "Could not find IndraStackTest outputs in cdk-outputs-test.json"
          );
        }

        // Get bastion host IP from outputs
        const bastionIp = stackOutputs.OutputsStackBastionHostPublicIp0DD39173;
        if (!bastionIp) {
          throw new Error("Could not find bastion host IP in outputs");
        }

        console.log(`📊 SSH Test Configuration:`);
        console.log(`   Bastion Host: ${bastionIp}`);
        console.log(`   SSH Key: ${resolvedKeyPath}`);
        console.log(`   User: ec2-user`);

        // First, test if the host is reachable
        console.log(`\n🔍 Checking if host is reachable...`);
        const { execSync } = await import("child_process");
        try {
          execSync(`ping -c 3 -W 5 ${bastionIp}`, { stdio: 'inherit' });
          console.log("✅ Host is reachable");
        } catch {
          console.log("❌ Host is not reachable via ping");
        }

        // Test SSH connection with verbose output
        const { spawn } = await import("child_process");
        const sshArgs = [
          "-i",
          resolvedKeyPath,
          "-v", // Verbose output for debugging
          "-o",
          "ConnectTimeout=15",
          "-o",
          "BatchMode=yes",
          "-o",
          "StrictHostKeyChecking=no",
          `ec2-user@${bastionIp}`,
          "echo '✅ SSH connection successful!' && exit 0"
        ];

        console.log(`\n🚀 Testing SSH connection...\n`);

        const ssh = spawn("ssh", sshArgs, {
          stdio: "inherit",
        });

        ssh.on("close", (code) => {
          if (code === 0) {
            console.log("\n✅ SSH connection test passed!");
          } else {
            console.log(
              `\n❌ SSH connection test failed with exit code: ${code}`
            );
            console.log("\n💡 Troubleshooting tips:");
            console.log("   1. Check if the bastion host is running");
            console.log("   2. Verify the security group allows SSH (port 22)");
            console.log("   3. Ensure your IP address is not blocked");
            console.log("   4. Check if the SSH key permissions are correct (chmod 600)");
            console.log("   5. The instance might still be initializing - wait a few minutes");
            console.log("   6. Try redeploying the stack: indra deploy test");
          }
          process.exit(code || 0);
        });
      } catch (error) {
        console.error(`❌ Failed to test SSH connection: ${error}`);
        process.exit(1);
      }
    });

  dbCommand
    .command("psql")
    .description(
      "Connect to database through SSH tunnel (bypasses ISP port blocking)"
    )
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .option("-l, --local-port <port>", "Local port for the tunnel", "5433")
    .option(
      "--key-path <path>",
      "Path to your SSH key (default: ~/.ssh/id_rsa)"
    )
    .action(
      async (options: {
        environment: string;
        localPort: string;
        keyPath?: string;
      }) => {
        if (options.environment !== "test") {
          console.log("❌ SSH tunnel is only available for test environment");
          process.exit(1);
        }

        console.log(`🔗 Starting SSH tunnel and connecting to psql...\n`);

        try {
          const fs = await import("fs");
          const keyPath = options.keyPath || "~/.ssh/id_rsa";
          const resolvedKeyPath = keyPath.replace(
            "~",
            process.env.HOME || process.env.USERPROFILE || "~"
          );

          // Check if SSH key exists
          if (!fs.existsSync(resolvedKeyPath)) {
            console.log(`❌ SSH key not found at: ${resolvedKeyPath}`);
            console.log("💡 Run: indra db setup-ssh");
            process.exit(1);
          }

          // Read outputs from cdk-outputs-test.json
          const outputsPath = "cdk-outputs-test.json";
          if (!fs.existsSync(outputsPath)) {
            throw new Error(
              "cdk-outputs-test.json not found. Please deploy the stack first."
            );
          }

          const outputsData = JSON.parse(fs.readFileSync(outputsPath, "utf8"));
          const stackOutputs = outputsData.IndraStackTest;

          if (!stackOutputs) {
            throw new Error(
              "Could not find IndraStackTest outputs in cdk-outputs-test.json"
            );
          }

          // Get bastion host IP and database endpoint from outputs
          const bastionIp =
            stackOutputs.OutputsStackBastionHostPublicIp0DD39173;
          const dbHost = stackOutputs.OutputsStackDatabaseEndpoint771359E0;
          const databaseSecretArn =
            stackOutputs.OutputsStackDatabaseSecretArn2051405A;

          if (!bastionIp) {
            throw new Error("Could not find bastion host IP in outputs");
          }
          if (!dbHost) {
            throw new Error("Could not find database endpoint in outputs");
          }
          if (!databaseSecretArn) {
            throw new Error("Could not find database secret ARN in outputs");
          }

          const dbPort = 5432;
          const databaseName = `indra_test`;

          console.log(`📊 Tunnel Configuration:`);
          console.log(`   Bastion Host: ${bastionIp}`);
          console.log(`   Database: ${dbHost}:${dbPort}`);
          console.log(`   Local Port: ${options.localPort}`);
          console.log(`   SSH Key: ${resolvedKeyPath}`);

          // Get database credentials
          const secretsManager = new SecretsManager({});
          const secretValue = await secretsManager.getSecretValue({
            SecretId: databaseSecretArn,
          });

          if (!secretValue.SecretString) {
            throw new Error("Secret string is empty");
          }

          const credentials = JSON.parse(secretValue.SecretString);

          // Start SSH tunnel in background
          const { spawn } = await import("child_process");
          const sshArgs = [
            "-i",
            resolvedKeyPath,
            "-N",
            "-L",
            `${options.localPort}:${dbHost}:${dbPort}`,
            `ec2-user@${bastionIp}`,
            "-o",
            "ServerAliveInterval=60",
            "-o",
            "ServerAliveCountMax=3",
            "-o",
            "ConnectTimeout=30",
            "-o",
            "ExitOnForwardFailure=yes",
          ];

          console.log(`\n🚀 Starting SSH tunnel and psql...`);
          console.log(`   Press Ctrl+C to exit\n`);

          const ssh = spawn("ssh", sshArgs);

          // Wait longer for the tunnel to establish and verify it's working
          await new Promise((resolve) => setTimeout(resolve, 5000));

          // Test if the local port is listening
          try {
            const net = await import("net");
            const socket = new net.Socket();

            const portTestPromise = new Promise((resolve, reject) => {
              socket.setTimeout(5000);
              socket.on("connect", () => {
                console.log(
                  "✅ SSH tunnel is working - local port is listening"
                );
                socket.destroy();
                resolve(true);
              });
              socket.on("timeout", () => {
                socket.destroy();
                reject(
                  new Error("SSH tunnel failed - local port is not listening")
                );
              });
              socket.on("error", (error) => {
                socket.destroy();
                reject(error);
              });
            });

            await portTestPromise;
          } catch (portError) {
            console.error(`❌ ${portError}`);
            console.log("💡 Try running: indra db ssh-test -e test");
            ssh.kill();
            process.exit(1);
          }

          // Set environment variable and launch psql
          process.env.PGPASSWORD = credentials.password;

          const psql = spawn(
            "psql",
            [
              "-h",
              "localhost",
              "-p",
              options.localPort,
              "-U",
              credentials.username,
              "-d",
              databaseName,
            ],
            {
              stdio: "inherit",
            }
          );

          psql.on("close", (code) => {
            ssh.kill();
            process.exit(code || 0);
          });

          // Handle process signals
          process.on("SIGINT", () => {
            console.log("\n🛑 Stopping psql and SSH tunnel...");
            psql.kill("SIGINT");
            ssh.kill("SIGINT");
          });
        } catch (error) {
          console.error(`❌ Failed to start psql through tunnel: ${error}`);
          process.exit(1);
        }
      }
    );
}
