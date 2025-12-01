import { Command } from "commander";
import esbuild from "esbuild";
import path from "path";
import fs from "fs";

const htmlContent = (n: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title> /public/${n} </title>

      <link rel="stylesheet" href='/public/${n.replace(".tsx", ".css")}'>
</head>
<body>
    <div id="root"></div>
    <script type="module">
        await import('/public/${n.replace(".tsx", ".js")}')
        
    </script>
</body>
</html>
`;

const entryPoints = [
  // `dev/IndraV3.tsx`,
  // `dev/IndraV3.tsx`,
  // `dev/IndraV0.stories.tsx`,
  // `dev/IndraV1.stories.tsx`,
  `src/frontend/LandingPage.dev.tsx`,
  `src/frontend/index.dev.tsx`,
];

const coreBuildOptions = {
  format: "esm",
  splitting: true,
  bundle: true,
  outbase: ".",
  outdir: "public",
  platform: "browser",
  loader: {
    ".js": "jsx",
    ".css": "css",
  },
  jsx: "automatic",
};

export function setupDevCommands(program: Command) {
  const devCommand = program.command("dev").description("Developer operations");

  devCommand
    .command("frontend")
    .description(
      "Runs a frontend developer server for previewing react components"
    )
    .action(async () => {
      console.log("Starting Dev Frontend...");

      Object.values(entryPoints).forEach((filePath) => {
        const directoryPath = `./public/${path.dirname(filePath)}`;

        if (!fs.existsSync(directoryPath)) {
          fs.mkdirSync(directoryPath, { recursive: true });
        }

        fs.writeFileSync(
          `./public/${filePath.replace(".tsx", "")}.html`,
          htmlContent(filePath)
        );
      });

      const buildOptions = {
        ...coreBuildOptions,
        entryPoints,
        outdir: `public`,
      };

      const ctx = await esbuild.context(buildOptions);

      // Start the development server
      const { host, port } = await ctx.serve({
        servedir: process.cwd(),
        port: 8000,
      });

      console.log(`Frontend Dev server is serving at http://localhost:${port}`);

      await ctx.watch();
    });
}
