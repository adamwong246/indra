import { Command } from "commander";
import esbuild from "esbuild";
import esbuildConfig from "./esbuildConfig";
import path from "path";
import fs from "fs";
import { htmlContent } from "./htmlContent";



const entryPoints = [
  // `dev/IndraV3.tsx`,
  // `dev/IndraV3.tsx`,
  // `dev/IndraV0.stories.tsx`,
  // `dev/IndraV1.stories.tsx`,
  `src/frontend/LandingPage.dev.tsx`,
  `src/frontend/index.dev.tsx`,
  `src/frontend/Indra.dev.tsx`,
];

// const coreBuildOptions = {
//   format: "esm",
//   splitting: true,
//   bundle: true,
//   outbase: ".",
//   outdir: "public",
//   platform: "browser",
//   loader: {
//     ".js": "jsx",
//     // ".css": "css",
//   },
//   jsx: "automatic",
// };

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

        const base = `/public/${filePath.replace(".tsx", "")}`;
        
        // console.log(htmlContent(`${base}.js`, `${base}.css`, 'INDRA'))
        // process.exit()
        fs.writeFileSync(
          `./public/${filePath.replace(".tsx", "")}.html`,
          htmlContent(`${base}.js`, `${base}.css`, 'INDRA')
        );
      });

      const buildOptions = {
        ...esbuildConfig,
        entryPoints,
        outdir: `public`,
        outbase: ".",
        // plugins: [sassPlugin({ type: "style" })],
      };

      console.log("dev buildOptions", buildOptions)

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
