export interface StudentCredentialsRecipient {
  to: string;
  firstName: string;
  temporaryPassword: string;
}

export interface SendStudentCredentialsBatchBody {
  recipients: StudentCredentialsRecipient[];
  loginUrl: string;
  facultyName?: string | null;
  appName?: string;
  logoUrl?: string | null;
}
