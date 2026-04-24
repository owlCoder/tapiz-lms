export interface IEmailService {
  send2FACode(email: string, code: string): Promise<void>;
  sendPasswordResetLink(email: string, resetLink: string): Promise<void>;
}
