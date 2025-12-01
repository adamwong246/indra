// import { sassPlugin } from "esbuild-sass-plugin";

export default {
  format: "esm",
  // splitting: true,
  bundle: true,
  // outbase: ".",
  // outdir: "frontend-dist",
  platform: "browser",
  loader: {
    ".js": "jsx",
    ".css": "css",
  },
  // plugins: [sassPlugin({ type: "style" })],
  jsx: "automatic",
};
