import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt: {
    printWidth: 120,
    ignorePatterns: [
      "**/.next/**",
      "**/storage/**",
      "**/test-import/**",
      "**/i18n/messages.ts",
      "app/src/i18n/registry.ts",
      "**/*.generated.ts",
    ],
  },
  lint: {
    ignorePatterns: [
      "**/.next/**",
      "**/storage/**",
      "**/test-import/**",
      "**/i18n/messages.ts",
      "app/src/i18n/registry.ts",
      "**/*.generated.ts",
    ],
  },
});
