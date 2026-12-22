export const ALLOWED_ADMIN_EMAILS: readonly string[] = [
  'shrabonahmedjoy@gmail.com',
  'theenglishnest@gmail.com',
];

export const ADMIN_ACCESS_DENIED_MESSAGE =
  'Access denied. Only authorized admin emails can log in.';

export function isAllowedAdminEmail(
  email: string | null | undefined,
  emailVerified?: boolean | null,
): boolean {
  if (!email || emailVerified !== true) return false;
  const normalized = email.trim().toLowerCase();
  return ALLOWED_ADMIN_EMAILS.some(
    (allowed) => allowed.trim().toLowerCase() === normalized,
  );
}
