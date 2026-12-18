import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Bundle rule (GO FAST): the ordering layer never imports the brand layer (3D, GSAP, seasons).
    files: ["components/order/**", "components/ui/**", "app/**/menu/**", "app/**/checkout/**", "app/**/order/**", "app/**/t/**", "app/**/admin/**", "lib/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/components/brand", "@/components/brand/*", "**/components/brand/**"], message: "Ordering pages must not import the brand layer." },
            { group: ["three", "three/*", "@react-three/*"], message: "3D belongs to components/brand only." },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "drizzle/**"]),
]);

export default eslintConfig;
