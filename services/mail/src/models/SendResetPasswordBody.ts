export interface SendResetPasswordBody {
  to: string;
  link: string;
  appName?: string;
  logoUrl?: string | null;
}
