import { Command } from "commander";
import { buildFrontend } from "./frontendBuilder";

export function setupBuildCommands(program: Command) {
  const buildCommand = program.command("build").description("Build operations");

  buildCommand
    .command("all")
    .description("Build the entire project")
    .action(() => {
      console.log("🏗️ Building entire project...\n");

      try {
        // execSync("npm run build", { stdio: "inherit" });
        // console.log("\n✅ Build completed successfully!");
        console.error("\n❌ Build failed!!!");
      } catch (error) {
        console.error("\n❌ Build failed:", error);
        process.exit(1);
      }
    });

  buildCommand
    .command("frontend")
    .description("Build frontend only")
    .action(async () => {
      console.log("🏗️ Building frontend...\n");

      try {
        await buildFrontend({
          entryPoint: "src/frontend/index.tsx",
          outDir: "frontend-dist",
          splitting: false,
          bundle: true,
          writeHtml: true,
        });
      } catch (error) {
        console.error("\n❌ Frontend build failed:", error);
        process.exit(1);
      }
    });

  //   buildCommand
  //     .command('lambda')
  //     .description('Build Lambda functions only')
  //     .action(() => {
  //       console.log('🏗️ Building Lambda functions...\n');

  //       try {
  //         execSync('npm run build:lambda', { stdio: 'inherit' });
  //         console.log('\n✅ Lambda functions build completed successfully!');
  //       } catch (error) {
  //         console.error('\n❌ Lambda functions build failed:', error);
  //         process.exit(1);
  //       }
  //     });

  //   buildCommand
  //     .command('infrastructure')
  //     .description('Build infrastructure code only')
  //     .action(() => {
  //       console.log('🏗️ Building infrastructure...\n');

  //       try {
  //         execSync('npm run build:infrastructure', { stdio: 'inherit' });
  //         console.log('\n✅ Infrastructure build completed successfully!');
  //       } catch (error) {
  //         console.error('\n❌ Infrastructure build failed:', error);
  //         process.exit(1);
  //       }
  //     });
}
