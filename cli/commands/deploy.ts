import fs from "fs";
import { Command } from "commander";
import { execSync } from "child_process";
import { buildFrontend } from "./frontendBuilder";

export function setupDeployCommands(program: Command) {
  const deployCommand = program
    .command("deploy")
    .description("Deployment operations");

  deployCommand
    .command("test")
    .description("Deploy to test environment")
    .option("-f, --force", "Force deployment without confirmation")
    .action(async (options: { force?: boolean }) => {
      console.log("🚀 Deploying to test environment...\n");

      try {
        // Build the project
        console.log("🏗️ Building project...");
        // execSync('yarn cli build test', { stdio: 'inherit' });
        // esbuilder()

        // const buildOptions = {
        //   ...esbuildConfig,
        //   entryPoints: ["src/frontend/index.tsx"],
        //   // outdir: `frontend-dist`,
        //   outfile: "public/index.js",
        //   splitting: false,
        //   // plugins: [sassPlugin({ type: "style" })],
        // };

        await buildFrontend({
          entryPoint: "src/frontend/index.tsx",
          outDir: "frontend-dist",
          splitting: false,
          bundle: true,
          writeHtml: true,
        });

        // Deploy using CDK
        console.log("\n📦 Deploying infrastructure...");
        const deployCommand = options.force
          ? "tsx infrastructure/cdk-wrapper.ts deploy IndraStackTest --outputs-file cdk-outputs-test.json --require-approval never"
          : "tsx infrastructure/cdk-wrapper.ts deploy IndraStackTest --outputs-file cdk-outputs-test.json";

        execSync(deployCommand, {
          stdio: "inherit",
        });

        console.log("\n✅ Test environment deployed successfully!");
      } catch (error) {
        console.error("\n❌ Deployment failed:", error);
        process.exit(1);
      }
    });

  deployCommand
    .command("prod")
    .description("Deploy to production environment")
    .action(async () => {
      console.log("🚀 Deploying to production environment...\n");

      try {
        // Build the project
        console.log("🏗️ Building project...");
        execSync("npm run build", { stdio: "inherit" });

        // Deploy using CDK
        console.log("\n📦 Deploying infrastructure...");
        execSync(
          "cdk deploy IndraStackProd --outputs-file cdk-outputs-prod.json --app infrastructure/app.ts",
          {
            stdio: "inherit",
          }
        );

        console.log("\n✅ Production environment deployed successfully!");
      } catch (error) {
        console.error("\n❌ Deployment failed:", error);
        process.exit(1);
      }
    });

  deployCommand
    .command("synth")
    .description("Synthesize CloudFormation templates")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .action(async (options: { environment: string }) => {
      const stackName =
        options.environment === "test" ? "IndraStackTest" : "IndraStackProd";

      console.log(
        `📄 Synthesizing CloudFormation template for ${options.environment} environment...\n`
      );

      try {
        if (options.environment === "test") {
          execSync("tsx infrastructure/cdk-wrapper.ts synth", {
            stdio: "inherit",
          });
        } else {
          execSync("cdk synth --app infrastructure/app.ts", {
            stdio: "inherit",
          });
        }

        console.log(
          `\n✅ CloudFormation template synthesized for ${stackName}`
        );
      } catch (error) {
        console.error("\n❌ Synthesis failed:", error);
        process.exit(1);
      }
    });

  deployCommand
    .command("diff")
    .description("Show differences between current stack and deployed stack")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .action(async (options: { environment: string }) => {
      const stackName =
        options.environment === "test" ? "IndraStackTest" : "IndraStackProd";

      console.log(
        `🔍 Comparing changes for ${options.environment} environment...\n`
      );

      try {
        if (options.environment === "test") {
          execSync("tsx infrastructure/cdk-wrapper.ts diff", {
            stdio: "inherit",
          });
        } else {
          execSync("cdk diff --app infrastructure/app.ts", {
            stdio: "inherit",
          });
        }
      } catch (error) {
        console.error("\n❌ Diff failed:", error);
        process.exit(1);
      }
    });

  deployCommand
    .command("destroy")
    .description("Destroy the stack")
    .option("-e, --environment <env>", "Environment (test|prod)", "test")
    .option("-f, --force", "Force destruction without confirmation")
    .action(async (options: { environment: string; force?: boolean }) => {
      const stackName =
        options.environment === "test" ? "IndraStackTest" : "IndraStackProd";

      if (!options.force) {
        console.log(`💥 Destroying ${options.environment} environment...\n`);
        console.log(
          `⚠️  This will permanently delete all resources in ${stackName}`
        );
        console.log('   Type "yes" to confirm:');

        try {
          // Read confirmation from stdin
          const readline = await import("readline");
          const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
          });

          rl.question("> ", (answer) => {
            rl.close();
            if (answer.toLowerCase() === "yes") {
              destroyStack(options.environment);
            } else {
              console.log("\n❌ Destruction cancelled");
              process.exit(0);
            }
          });
        } catch (error) {
          console.error("\n❌ Confirmation failed:", error);
          process.exit(1);
        }
      } else {
        destroyStack(options.environment);
      }

      function destroyStack(environment: string) {
        console.log("\n🗑️ Destroying stack...");
        try {
          if (environment === "test") {
            execSync("tsx infrastructure/cdk-wrapper.ts destroy --force", {
              stdio: "inherit",
            });
          } else {
            execSync("cdk destroy --app infrastructure/app.ts --force", {
              stdio: "inherit",
            });
          }
          console.log(`\n✅ ${stackName} destroyed successfully`);
        } catch (error) {
          console.error("\n❌ Destroy failed:", error);
          process.exit(1);
        }
      }
    });
}
