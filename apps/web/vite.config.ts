import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // The browser calls the API on its own origin, so there is no CORS. Every
    // API path starts with /api, so one entry forwards the whole API.
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    // Made-up Cognito settings: no test reaches Cognito.
    env: {
      VITE_COGNITO_AUTHORITY:
        "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_TEST",
      VITE_COGNITO_CLIENT_ID: "test-client-id",
      VITE_COGNITO_DOMAIN: "https://tamagumi-test.auth.example.com",
    },
  },
});
