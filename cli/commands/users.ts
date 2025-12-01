import { Command } from "commander";
import { config } from "../../config";
import { AuthService } from "../indra-cli-auth-service";
import { CognitoAuthService } from "../../src/infrastructure/CognitoAuthService";
import { ConfigService } from "../indra-cli-config-service";

export function setupUsersCommands(program: Command) {
  const authCommand = program
    .command("users")
    .description("Authentication operations");

  authCommand
    .command("delete <email>")
    .description("Delete a test user by email")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .action(async (email: string, options: { environment: string }) => {
      console.log(
        `🧹 Deleting user: ${email} from ${options.environment} environment\n`
      );
      try {
        const authService = new AuthService();
        await authService.deleteUserByEmail(email, config);
        console.log(`✅ Successfully deleted user ${email}`);
      } catch (error) {
        console.error(`❌ Failed to delete user: ${error}`);
        process.exit(1);
      }
    });

  authCommand
    .command("create-test-user")
    .description(
      "Create a test user with auto-confirmation (test environment only)"
    )
    .action(async () => {
      const environment = "test";

      const authService = new AuthService();
      const testUser = authService.generateTestUser(config);

      console.log(`👤 Creating test user:\n`);
      console.log(`  Email: ${testUser.email}`);
      console.log(`  Password: ${testUser.password}`);
      console.log(`  Name: ${testUser.name}`);
      console.log(`  Environment: ${environment}\n`);

      try {
        const configService = new ConfigService();
        const apiUrl = configService.getApiUrl(environment, config);

        // Step 1: Sign up the user
        const signupResponse = await fetch(`${apiUrl}auth/signup`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: testUser.email,
            password: testUser.password,
            name: testUser.name,
          }),
        });

        if (!signupResponse.ok) {
          const errorData = await signupResponse.json();
          throw new Error(
            `Signup failed: ${errorData.error || signupResponse.statusText}`
          );
        }

        const signupData = await signupResponse.json();
        console.log("✅ User signed up successfully");
        console.log(`   User ID: ${signupData.userId}`);

        // Step 2: Auto-confirm the user using admin permissions
        console.log("⏳ Auto-confirming user...");

        try {
          const cognitoConfig = configService.getCognitoConfig(
            environment,
            config
          );

          const cognitoAuthService = new CognitoAuthService({
            userPoolId: cognitoConfig.userPoolId,
            clientId: cognitoConfig.clientId,
            region: "us-east-1",
          });
          await cognitoAuthService.adminConfirmSignUp(testUser.email);
          console.log("✅ User auto-confirmed successfully!");
        } catch (error) {
          console.error("❌ Failed to auto-confirm user:", error);
          console.log("⚠️  User may need manual confirmation via email");
          console.log(
            "   In test environment, emails are redirected to the developer"
          );
          console.log("   Check the developer email for confirmation code");
          console.log("   To confirm manually, use:");
          console.log(
            `   indra auth confirm --email "${testUser.email}" --code "CONFIRMATION_CODE"`
          );
        }

        console.log("\n📋 User Details:");
        console.log(`   Email: ${testUser.email}`);
        console.log(`   Password: ${testUser.password}`);
        console.log(`   Name: ${testUser.name}`);
        console.log(`   User ID: ${signupData.userId}`);
      } catch (error) {
        console.error(`❌ Failed to create test user: ${error}`);
        process.exit(1);
      }
    });

  authCommand
    .command("confirm")
    .description(
      "Confirm a user account with confirmation code (test environment only)"
    )
    .requiredOption("--email <email>", "User email")
    .requiredOption("--code <code>", "Confirmation code")
    .action(async (options: { email: string; code: string }) => {
      const { email, code } = options;
      const environment = "test";

      console.log(`🔐 Confirming user account:\n`);
      console.log(`  Email: ${email}`);
      console.log(`  Environment: ${environment}\n`);

      try {
        const apiUrl =
          config.environments[environment as keyof typeof config.environments]
            ?.apiUrl;
        if (!apiUrl) {
          throw new Error(
            `API URL not configured for environment: ${environment}`
          );
        }

        const confirmResponse = await fetch(`${apiUrl}auth/confirm`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            confirmationCode: code,
          }),
        });

        if (!confirmResponse.ok) {
          const errorData = await confirmResponse.json();
          throw new Error(
            `Confirmation failed: ${
              errorData.error || confirmResponse.statusText
            }`
          );
        }

        const confirmData = await confirmResponse.json();
        console.log("✅ User confirmed successfully!");
        console.log(`   Email: ${confirmData.email}`);
        console.log(`   Message: ${confirmData.message}`);
      } catch (error) {
        console.error(`❌ Failed to confirm user: ${error}`);
        process.exit(1);
      }
    });

  authCommand
    .command("login")
    .description("Login and get authentication token")
    .requiredOption("--email <email>", "User email")
    .requiredOption("--password <password>", "User password")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .action(
      async (options: {
        email: string;
        password: string;
        environment: string;
      }) => {
        const { email, password, environment } = options;

        console.log(`🔐 Logging in user:\n`);
        console.log(`  Email: ${email}`);
        console.log(`  Environment: ${environment}\n`);

        try {
          const apiUrl =
            config.environments[environment as keyof typeof config.environments]
              ?.apiUrl;
          if (!apiUrl) {
            throw new Error(
              `API URL not configured for environment: ${environment}`
            );
          }

          const loginResponse = await fetch(`${apiUrl}auth/login`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email,
              password,
            }),
          });

          if (!loginResponse.ok) {
            const errorData = await loginResponse.json();
            throw new Error(
              `Login failed: ${errorData.error || loginResponse.statusText}`
            );
          }

          const loginData = await loginResponse.json();
          console.log("✅ Login successful!");
          console.log(`\n🔑 Authentication Token:`);
          console.log(`   ${loginData.token}`);
          console.log(`\n📋 User Info:`);
          console.log(`   User ID: ${loginData.userId}`);
          console.log(`   Email: ${loginData.email}`);
          console.log(`   Name: ${loginData.name}`);

          if (loginData.refreshToken) {
            console.log(`   Refresh Token: ${loginData.refreshToken}`);
          }
        } catch (error) {
          console.error(`❌ Failed to login: ${error}`);
          process.exit(1);
        }
      }
    );

  authCommand
    .command("list-test-users")
    .description("List recently created test users (test environment only)")
    .action(async () => {
      const environment = "test";

      console.log(`📋 Recently created test users (${environment}):\n`);

      const authService = new AuthService();
      const examples = authService.getTestUserExamples(config);
      examples.forEach((line) => console.log(line));
    });
}
