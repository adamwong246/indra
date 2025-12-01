import esbuild from "esbuild";
import esbuildConfig from "./esbuildConfig";
import { htmlContent } from "./htmlContent";
import fs from "fs";

export interface BuildFrontendOptions {
    entryPoint: string;
    outDir: string;
    splitting?: boolean;
    bundle?: boolean;
    writeHtml?: boolean;
}

export async function buildFrontend(options: BuildFrontendOptions) {
    const {
        entryPoint,
        outDir,
        splitting = false,
        bundle = true,
        writeHtml = true,
    } = options;

    const buildOptions = {
        ...esbuildConfig,
        entryPoints: [entryPoint],
        outdir: outDir,
        outbase: "src/frontend",
        splitting,
        bundle,
    };

    // console.log(htmlContent(`${base}.js`, `${base}.css`, 'INDRA'))
    // console.log(htmlContent('/index.js', '/index.css', 'INDRA'))
    // process.exit()
    
    console.log("Building frontend with options:", buildOptions);

    await esbuild.build(buildOptions);

    if (writeHtml) {
        fs.writeFileSync(
            `${outDir}/index.html`,
            htmlContent('/index.js', '/index.css', 'INDRA')
        );
    }

    console.log("✅ Frontend build completed successfully!");
}
