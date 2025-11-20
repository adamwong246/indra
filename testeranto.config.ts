import { IProject } from "Testeranto/src/Types";

import { sassPlugin } from "esbuild-sass-plugin";
// TODO- this config file is horrible. I need to redo how config files are handled.

const config: IProject = {
  // Add GitHub OAuth configuration
  // githubOAuth: {
  //   clientId: "Ov23li3JEcsRqW0zWCG7",
  // },
  projects: {
    allTests: {
      tests: [
        ["frontend/src/components/Auth/AuthTabs.web.test.tsx", "web", { ports: 0 }, []],
        ["frontend/src/components/Auth/AuthTabs.node.test.tsx", "node", { ports: 0 }, []],
        // ["example/Calculator.pitono.test.py", "python", { ports: 0 }, []],
        // ["example/Calculator.golingvu.test.go", "golang", { ports: 0 }, []],
      ],
      clearScreen: false,
      debugger: false,
      externals: [],
      featureIngestor: function (s: string): Promise<string> {
        throw new Error("Function not implemented.");
      },
      importPlugins: [],
      minify: false,
      nodePlugins: [],
      ports: ["3333"],
      src: "",
      webPlugins: [
        // () => sassPlugin()
      ],
      webLoaders: {
        ".ttf": "file",
      },
    },
  },

  ignore: ["dist/ "],
};
export default config;
