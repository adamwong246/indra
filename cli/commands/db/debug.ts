import { EC2Client, DescribeSecurityGroupsCommand } from "@aws-sdk/client-ec2";
import { RDSClient } from "@aws-sdk/client-rds";
import { DescribeDBInstancesCommand } from "@aws-sdk/client-rds/dist-types/commands/DescribeDBInstancesCommand";
import { SecretsManager } from "@aws-sdk/client-secrets-manager";
import { Command } from "commander";
import net from "net";

export const diagnose = (dbCommand: Command) => {
  dbCommand
    .command("status")
    .description("Check RDS database status and connectivity")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .action(async (options: { environment: string }) => {
      console.log(
        `🔍 Checking RDS database status for ${options.environment} environment...\n`
      );

      try {
        // Get RDS endpoint by listing all instances and finding ours
        const rdsClient = new RDSClient({});
        const describeCommand = new DescribeDBInstancesCommand({});

        const dbResponse = await rdsClient.send(describeCommand);
        const dbInstances = dbResponse.DBInstances || [];

        // Find our database instance by looking for indra in the identifier
        const dbInstance = dbInstances.find(
          (instance) =>
            instance.DBInstanceIdentifier?.toLowerCase().includes("indra") &&
            instance.DBInstanceIdentifier?.toLowerCase().includes(
              options.environment
            )
        );

        if (dbInstance) {
          console.log("📊 Database Instance Information:");
          console.log(`   Identifier: ${dbInstance.DBInstanceIdentifier}`);
          console.log(`   Status: ${dbInstance.DBInstanceStatus}`);
          console.log(
            `   Engine: ${dbInstance.Engine} ${dbInstance.EngineVersion}`
          );
          console.log(
            `   Endpoint: ${dbInstance.Endpoint?.Address}:${dbInstance.Endpoint?.Port}`
          );
          console.log(
            `   Publicly Accessible: ${dbInstance.PubliclyAccessible}`
          );
          if (!dbInstance.PubliclyAccessible) {
            console.log(
              "   ⚠️  Database is not publicly accessible - connections will fail"
            );
            console.log("   💡 Redeploy the stack: indra deploy test");
          } else {
            console.log(
              "   ✅ Database is publicly accessible via CloudFormation"
            );
          }
          console.log(
            `   VPC Security Groups: ${
              dbInstance.VpcSecurityGroups?.length || 0
            }`
          );

          // Check security groups
          if (dbInstance.VpcSecurityGroups) {
            console.log("\n🔒 Security Groups:");
            const ec2Client = new EC2Client({});

            for (const sg of dbInstance.VpcSecurityGroups) {
              const sgCommand = new DescribeSecurityGroupsCommand({
                GroupIds: [sg.VpcSecurityGroupId!],
              });

              try {
                const sgResponse = await ec2Client.send(sgCommand);
                const securityGroup = sgResponse.SecurityGroups?.[0];

                if (securityGroup) {
                  console.log(
                    `   ${securityGroup.GroupId} (${securityGroup.GroupName}):`
                  );
                  securityGroup.IpPermissions?.forEach((perm) => {
                    if (perm.FromPort === 5432 || perm.ToPort === 5432) {
                      perm.IpRanges?.forEach((range) => {
                        console.log(
                          `     - ${range.CidrIp} (Port ${perm.FromPort}-${perm.ToPort})`
                        );
                      });
                    }
                  });
                }
              } catch (error) {
                console.log(
                  `   ${sg.VpcSecurityGroupId}: Unable to describe security group`
                );
              }
            }
          }

          // Test connectivity
          console.log("\n🔗 Testing Connectivity:");
          console.log("   Run this command to test direct connection:");
          console.log(
            `   export PGPASSWORD="YOUR_PASSWORD" && psql -h ${dbInstance.Endpoint?.Address} -p ${dbInstance.Endpoint?.Port} -U indra_admin -d indra_${options.environment}`
          );
        } else {
          console.log("❌ Database instance not found");
          console.log("Available RDS instances:");
          dbInstances.forEach((instance) => {
            console.log(
              `  - ${instance.DBInstanceIdentifier} (${instance.DBInstanceStatus})`
            );
          });
        }
      } catch (error) {
        console.error(`❌ Failed to check database status: ${error}`);
      }
    });

  dbCommand
    .command("secrets")
    .description("Print all secrets for an environment")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .action(async (options: { environment: string }) => {
      console.log(
        `🔐 Printing all secrets for ${options.environment} environment...\n`
      );

      try {
        const secretsManager = new SecretsManager({});

        // Get all secrets
        const listResponse = await secretsManager.listSecrets({});
        const secrets = listResponse.SecretList || [];

        if (secrets.length === 0) {
          console.log("❌ No secrets found");
          return;
        }

        console.log(`📋 Found ${secrets.length} secrets:\n`);

        // Print all secrets
        for (const secret of secrets) {
          const name = secret.Name || "Unknown";
          const arn = secret.ARN || "Unknown";
          const created = secret.CreatedDate?.toISOString() || "Unknown";
          const description = secret.Description || "No description";

          console.log(`🔑 ${name}`);
          console.log(`   ARN: ${arn}`);
          console.log(`   Created: ${created}`);
          console.log(`   Description: ${description}`);

          // Get the secret value (be careful with sensitive data)
          try {
            const secretValue = await secretsManager.getSecretValue({
              SecretId: name,
            });

            if (secretValue.SecretString) {
              const parsedSecret = JSON.parse(secretValue.SecretString);
              console.log(`   Values: ${Object.keys(parsedSecret).join(", ")}`);

              // Show a preview of the values (mask sensitive data)
              for (const [key, value] of Object.entries(parsedSecret)) {
                const valueStr = String(value);
                const maskedValue =
                  valueStr.length > 8
                    ? `${valueStr.substring(0, 4)}...${valueStr.substring(
                        valueStr.length - 4
                      )}`
                    : "***";
                console.log(`     ${key}: ${maskedValue}`);
              }
            } else if (secretValue.SecretBinary) {
              console.log(
                `   Type: Binary (${secretValue.SecretBinary.length} bytes)`
              );
            }
          } catch (valueError: any) {
            if (valueError.name === "AccessDeniedException") {
              console.log(`   ❌ Access denied to secret value`);
            } else if (valueError.name === "ResourceNotFoundException") {
              console.log(`   ❌ Secret value not found`);
            } else {
              console.log(
                `   ❌ Error reading secret value: ${valueError.message}`
              );
            }
          }

          console.log("   ---");
        }
      } catch (error) {
        console.error(`❌ Failed to fetch secrets: ${error}`);
        process.exit(1);
      }
    });

  dbCommand
    .command("diagnose")
    .description("Run comprehensive database connectivity diagnostics")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .action(async (options: { environment: string }) => {
      console.log(
        `🔍 Running database connectivity diagnostics for ${options.environment} environment...\n`
      );

      try {
        // Get RDS endpoint
        const rdsClient = new RDSClient({});
        const describeCommand = new DescribeDBInstancesCommand({});

        const dbResponse = await rdsClient.send(describeCommand);
        const dbInstances = dbResponse.DBInstances || [];

        // Find our database instance
        const dbInstance = dbInstances.find(
          (instance) =>
            instance.DBInstanceIdentifier?.toLowerCase().includes("indra") &&
            instance.DBInstanceIdentifier?.toLowerCase().includes(
              options.environment
            )
        );

        if (!dbInstance) {
          console.log("❌ Database instance not found");
          console.log("Available RDS instances:");
          dbInstances.forEach((instance) => {
            console.log(
              `  - ${instance.DBInstanceIdentifier} (${instance.DBInstanceStatus})`
            );
          });
          return;
        }

        if (!dbInstance?.Endpoint?.Address) {
          console.log("❌ Could not find RDS endpoint");
          return;
        }

        const host = dbInstance.Endpoint.Address;
        const port = dbInstance.Endpoint.Port || 5432;

        console.log(`📊 Database Information:`);
        console.log(`   Identifier: ${dbInstance.DBInstanceIdentifier}`);
        console.log(`   Status: ${dbInstance.DBInstanceStatus}`);
        console.log(`   Endpoint: ${host}:${port}`);
        console.log(`   Publicly Accessible: ${dbInstance.PubliclyAccessible}`);

        // Step 1: Check if instance is publicly accessible
        if (!dbInstance.PubliclyAccessible) {
          console.log("\n❌ Database is NOT publicly accessible");
          console.log("   This is the most likely cause of connection issues");
          console.log(
            "   The database can only be accessed from within the VPC"
          );
          console.log(
            "   Solution: Use the bastion host or redeploy with public access"
          );
          console.log("   Command: indra db connect -e test --bastion");
          return;
        }

        // Step 2: Check security groups
        console.log("\n🔒 Checking security groups...");
        if (dbInstance.VpcSecurityGroups?.[0]) {
          const securityGroupId =
            dbInstance.VpcSecurityGroups[0].VpcSecurityGroupId;
          console.log(`   Security Group ID: ${securityGroupId}`);

          const ec2Client = new EC2Client({});
          const sgCommand = new DescribeSecurityGroupsCommand({
            GroupIds: [securityGroupId!],
          });

          try {
            const sgResponse = await ec2Client.send(sgCommand);
            const securityGroup = sgResponse.SecurityGroups?.[0];

            if (securityGroup) {
              const postgresRule = securityGroup.IpPermissions?.find(
                (perm) =>
                  perm.IpProtocol === "tcp" &&
                  perm.FromPort === 5432 &&
                  perm.ToPort === 5432
              );

              if (postgresRule) {
                console.log("   ✅ PostgreSQL (port 5432) rule found");
                console.log("   Allowed IP ranges:");
                postgresRule.IpRanges?.forEach((range) => {
                  console.log(
                    `     - ${range.CidrIp}${
                      range.Description ? ` (${range.Description})` : ""
                    }`
                  );
                });

                // Check if it allows all IPs (0.0.0.0/0)
                const allowsAllIps = postgresRule.IpRanges?.some(
                  (range) => range.CidrIp === "0.0.0.0/0"
                );
                if (allowsAllIps) {
                  console.log(
                    "   ✅ Security group allows connections from anywhere"
                  );
                } else {
                  console.log(
                    "   ⚠️ Security group does not allow connections from all IPs"
                  );
                  console.log("   Your IP might not be in the allowed ranges");
                }
              } else {
                console.log(
                  "   ❌ No PostgreSQL (port 5432) rule found in security group"
                );
              }
            }
          } catch (sgError) {
            console.log(`   ⚠️ Could not describe security group: ${sgError}`);
          }
        }

        // Step 3: Test DNS resolution
        console.log("\n🌐 Testing DNS resolution...");
        try {
          const dns = await import("dns/promises");
          const addresses = await dns.lookup(host);
          console.log(
            `   ✅ DNS resolution successful: ${host} -> ${addresses.address}`
          );
        } catch (dnsError) {
          console.log(`   ❌ DNS resolution failed: ${dnsError}`);
          console.log("   💡 This could be a network configuration issue");
        }

        // Step 4: Test network connectivity
        console.log("\n🔗 Testing network connectivity...");
        try {
          const net = await import("net");
          const socket = new net.Socket();

          const networkTestPromise = new Promise((resolve, reject) => {
            socket.setTimeout(10000);
            socket.on("connect", () => {
              console.log("   ✅ TCP connection to port 5432 successful");
              socket.destroy();
              resolve(true);
            });
            socket.on("timeout", () => {
              socket.destroy();
              reject(
                new Error("Connection timeout - port 5432 is not responding")
              );
            });
            socket.on("error", (error: any) => {
              socket.destroy();
              let errorMessage = error.message;

              if (error.code === "ECONNREFUSED") {
                errorMessage =
                  "Connection refused - PostgreSQL service is not running or not accepting connections";
              } else if (error.code === "EHOSTUNREACH") {
                errorMessage = "Host unreachable - network routing issue";
              } else if (error.code === "ENETUNREACH") {
                errorMessage =
                  "Network unreachable - check your internet connection";
              } else if (error.code === "ETIMEDOUT") {
                errorMessage =
                  "Connection timed out - the host is not responding";
              }

              reject(
                new Error(
                  `TCP connection failed: ${errorMessage} (code: ${error.code})`
                )
              );
            });
          });

          await Promise.race([
            networkTestPromise,
            new Promise((_, reject) =>
              setTimeout(
                () =>
                  reject(new Error("Network test timeout after 10 seconds")),
                10000
              )
            ),
          ]);
        } catch (networkError) {
          console.log(`   ❌ ${networkError}`);

          // Additional port scanning to see what ports are open
          console.log(`\n🔍 Scanning common ports on ${host}...`);
          const commonPorts = [80, 443, 22, 3389, 3306, 1433];

          for (const testPort of commonPorts) {
            try {
              const testSocket = new net.Socket();
              const portTestPromise = new Promise((resolve, reject) => {
                testSocket.setTimeout(3000);
                testSocket.on("connect", () => {
                  console.log(`   ✅ Port ${testPort} is open`);
                  testSocket.destroy();
                  resolve(true);
                });
                testSocket.on("timeout", () => {
                  testSocket.destroy();
                  reject(new Error(`Port ${testPort} timeout`));
                });
                testSocket.on("error", () => {
                  testSocket.destroy();
                  reject(new Error(`Port ${testPort} closed`));
                });
              });

              await Promise.race([
                portTestPromise,
                new Promise((_, reject) =>
                  setTimeout(() => reject(new Error("Port test timeout")), 3000)
                ),
              ]);
            } catch {
              // Ignore individual port errors
            }
          }
        }

        // Step 5: Check if port 5432 is blocked by ISP
        console.log(`\n🔒 Testing if port 5432 is blocked by your network...`);
        try {
          const { execSync } = await import("child_process");
          // Try to connect to a known open port (HTTP) on the same host
          try {
            execSync(`timeout 5 nc -zv ${host} 80`, { encoding: "utf8" });
            console.log(
              "   ✅ Port 80 (HTTP) is accessible - general connectivity works"
            );
            console.log(
              "   💡 This suggests port 5432 is specifically blocked by your network/ISP"
            );
          } catch {
            console.log(
              "   ⚠️ Even port 80 is blocked - this is a general network issue"
            );
          }

          // Test if we can reach other PostgreSQL services
          try {
            execSync(`timeout 5 nc -zv db.bit.io 5432`, { encoding: "utf8" });
            console.log(
              "   ✅ Can reach external PostgreSQL service (db.bit.io:5432)"
            );
            console.log(
              "   💡 Port 5432 is not globally blocked - issue is specific to your RDS instance"
            );
          } catch {
            console.log("   ❌ Cannot reach external PostgreSQL services");
            console.log(
              "   💡 Port 5432 is likely blocked by your network/ISP"
            );
          }
        } catch (testError) {
          console.log(`   ⚠️ Port blocking test failed: ${testError}`);
        }

        // Step 6: Test with actual PostgreSQL client
        console.log("\n🐘 Testing PostgreSQL-specific connectivity...");
        try {
          // Get database secret
          const secretsManager = new SecretsManager({});
          const listResponse = await secretsManager.listSecrets({});
          const secrets = listResponse.SecretList || [];

          let dbSecret = secrets.find(
            (secret) =>
              secret.Name?.toLowerCase().includes("indra") &&
              secret.Name?.toLowerCase().includes("database") &&
              secret.Name?.toLowerCase().includes(options.environment)
          );

          if (!dbSecret) {
            console.log("   ❌ Database secret not found");
            return;
          }

          const secretValue = await secretsManager.getSecretValue({
            SecretId: dbSecret.Name!,
          });

          if (!secretValue.SecretString) {
            console.log("   ❌ Secret string is empty");
            return;
          }

          const credentials = JSON.parse(secretValue.SecretString);
          const databaseName = `indra_${
            options.environment === "test" ? "test" : "prod"
          }`;

          const { Client } = await import("pg");
          const client = new Client({
            host,
            port,
            user: credentials.username,
            database: databaseName,
            password: credentials.password,
            ssl: { rejectUnauthorized: false },
            connectionTimeoutMillis: 10000,
          });

          console.log(
            "   🔑 Retrieved database credentials from Secrets Manager"
          );

          // Test the connection
          await client.connect();
          console.log("   ✅ PostgreSQL authentication successful!");

          // Test a simple query
          const result = await client.query("SELECT version() as version");
          console.log(
            `   📊 PostgreSQL version: ${result.rows[0].version.split(",")[0]}`
          );

          await client.end();
        } catch (pgError: any) {
          console.log(`   ❌ PostgreSQL connection failed: ${pgError.message}`);

          // Provide specific guidance based on error type
          if (pgError.message.includes("getaddrinfo ENOTFOUND")) {
            console.log(
              "   💡 DNS resolution failed - the hostname cannot be resolved"
            );
          } else if (pgError.message.includes("timeout")) {
            console.log("   💡 Connection timeout - network path is blocked");
          } else if (pgError.message.includes("password authentication")) {
            console.log(
              "   💡 Authentication failed - check the password in Secrets Manager"
            );
          } else if (pgError.message.includes("no pg_hba.conf entry")) {
            console.log("   💡 PostgreSQL configuration blocks the connection");
          }
        }

        // Summary and recommendations
        console.log("\n💡 Troubleshooting Summary:");
        console.log(
          "   1. If port 5432 is blocked by your ISP, use the bastion host:"
        );
        console.log("      indra db connect -e test --bastion");
        console.log("   2. Or set up an SSH tunnel:");
        console.log("      indra db ssh-tunnel -e test");
        console.log("   3. Try from a different network (mobile hotspot)");
        console.log("   4. Use AWS CloudShell:");
        console.log("      indra db cloudshell-test -e test");
        console.log(
          "   5. Check if the database needs to be redeployed with public access"
        );
      } catch (error) {
        console.error(`❌ Failed to run diagnostics: ${error}`);
      }
    });
};
