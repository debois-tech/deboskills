import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const KEY = "SUPABASE_SECRET_KEY";
const WHY = "The service-role key bypasses Row Level Security. Only src/lib/submissions may use it (and the local tools scripts/test-rows.mjs, scripts/clean-resume-uploads.mjs and scripts/split-sample-booklets.mjs). Use handleSubmission() for public forms, or the signed-in admin's client for admin code.";
const SERVICE = ["**/submissions/service*"]; // the trailing * also matches ".ts"

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "docs/**"]),
  {
    // The service-role key bypasses Row Level Security (AGENTS.md). Blocks: importing its client, calling createClient directly,
    // naming the environment variable, and dynamic imports of the client. `import(variable)` and `require` cannot be checked statically.
    files: ["src/**/*.{ts,tsx}", "scripts/**/*.mjs"],
    ignores: ["src/lib/submissions/**", "scripts/test-rows.mjs", "scripts/clean-resume-uploads.mjs", "scripts/split-sample-booklets.mjs"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{ group: SERVICE, message: WHY }],
        paths: [
          { name: "@supabase/supabase-js", importNames: ["createClient"], message: WHY },
          { name: "@/lib/ratelimit", message: "Use allow() from @/lib/submissions/limit: it shares the counter across server instances." },
        ],
      }],
      "no-restricted-syntax": ["error",
        { selector: `Identifier[name='${KEY}'], Literal[value='${KEY}'], TemplateElement[value.raw='${KEY}']`, message: WHY },
        { selector: "ImportExpression > Literal[value=/submissions.service/]", message: WHY },
        { selector: "ImportExpression > TemplateLiteral", message: "Dynamic import paths must be literal strings so the service-role rule can check them." },
      ],
    },
  },
  // The anon-key client for public reads legitimately calls createClient().
  { files: ["src/lib/supabase/public.ts"], rules: { "no-restricted-imports": ["error", { patterns: [{ group: SERVICE, message: WHY }] }] } },
]);
