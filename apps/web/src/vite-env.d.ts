// The web's settings from apps/web/.env. core/auth.ts checks that each is set.
interface ImportMetaEnv {
  readonly VITE_COGNITO_AUTHORITY?: string;
  readonly VITE_COGNITO_CLIENT_ID?: string;
  readonly VITE_COGNITO_DOMAIN?: string;
}
