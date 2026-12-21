export function authErrorMessage(error) {
  if (error?.code === 'invalid_credentials') return 'Invalid login credentials. Check your email and password.';
  if (error?.code === 'email_not_confirmed') return 'Confirm your email before signing in.';
  if (error?.code === 'over_email_send_rate_limit' || error?.status === 429) return 'Too many attempts. Wait a moment, then try again.';
  if (error?.code === 'weak_password') return 'Choose a stronger password.';
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((issue) => issue.msg).filter((message) => typeof message === 'string').join(' ')
      || 'Please check your username and password.';
  }
  return 'Sign-in is unavailable right now. Please try again later or continue as guest.';
}
