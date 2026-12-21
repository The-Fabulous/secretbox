import Brand from '../components/Brand';
import SlideTransition from '../components/SlideTransition';

export default function AuthPage({
  authMode, username, password, authMessage, authBusy, setUsername, setPassword,
  setAuthMode, setAuthMessage, submitAuth, continueAsGuest, authProvider, emailAuthEnabled,
  publicSignup, changeAuthProvider, accountReady, recovering, cancelRecovery, accountSigningOut, accountNotice,
}) {
  const mode = recovering ? 'reset' : authMode;
  const email = authProvider === 'email';
  const ready = accountReady || !emailAuthEnabled;
  const newPassword = mode === 'reset' || mode === 'register';
  const confirmPassword = newPassword && email;
  const copy = {
    login: ['WELCOME BACK', 'Sign in to SecretBox', 'Your cafe menu workspace is waiting.', 'Sign in'],
    register: ['GET STARTED', 'Create your account', 'Confirm your email to start using SecretBox.', 'Create account'],
    forgot: ['ACCOUNT RECOVERY', 'Reset your password', 'We’ll send a reset link to your email.', 'Send reset link'],
    reset: ['ACCOUNT RECOVERY', 'Choose a new password', 'Use at least 8 characters.', 'Save new password'],
  }[mode];
  function switchMode(next) {
    setAuthMode(next);
    setPassword('');
    setAuthMessage('');
  }
  return (
    <main className="auth-page">
      <section className="auth-story">
        <Brand />
        <div className="auth-copy">
          <p className="eyebrow">THE CAFE PRICE DESK</p>
          <h1>Good coffee.<br />Clear numbers.</h1>
          <p>Keep every cafe menu, cup size and price in one calm place.</p>
        </div>
        <div className="auth-cup" aria-hidden="true"><span /></div>
        <p className="auth-footnote">A better view of the coffee around you.</p>
      </section>
      <section className="auth-side">
        <SlideTransition className="auth-card" transitionKey={mode} index={mode === 'login' ? 0 : 1}>
          <p className="eyebrow">{copy[0]}</p>
          <h2>{copy[1]}</h2>
          <p className="auth-subtitle">{copy[2]}</p>
          <form onSubmit={submitAuth} className="auth-form">
            {mode !== 'reset' && <label>
              {email ? 'Email' : 'Username'}
              <input
                type={email ? 'email' : 'text'}
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder={email ? 'you@example.com' : 'Your username'}
                required
              />
            </label>}
            {mode !== 'forgot' && <label>
              {mode === 'reset' ? 'New password' : 'Password'}
              <input
                autoComplete={newPassword ? 'new-password' : 'current-password'}
                type="password"
                minLength={confirmPassword ? 8 : undefined}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
              />
            </label>}
            {confirmPassword && <label>
              Confirm password
              <input type="password" autoComplete="new-password" name="passwordConfirmation" minLength={8} required />
            </label>}
            {(authMessage || accountNotice) && <p className="form-message" role="status">{authMessage || accountNotice}</p>}
            <button className="button button-primary auth-submit" type="submit" disabled={authBusy || !ready}>
              {authBusy ? 'Connecting…' : copy[3]} <span aria-hidden="true">↗</span>
            </button>
          </form>
          {recovering ? (
            <p className="auth-switch"><button type="button" disabled={authBusy || accountSigningOut} onClick={cancelRecovery}>Cancel and sign out</button></p>
          ) : (
            <>
              <button className="button button-quiet guest-submit" type="button" onClick={continueAsGuest} disabled={authBusy}>
                Continue as guest <span aria-hidden="true">→</span>
              </button>
              <p className="guest-hint">Browse saved cafe menus and compare prices. No account needed.</p>
              {mode === 'login' && email && !publicSignup && <p className="guest-hint">Email sign-in is invite-only for now.</p>}
              {mode === 'login' && (!emailAuthEnabled || (email && publicSignup)) && <p className="auth-switch">
                New to SecretBox? <button type="button" onClick={() => switchMode('register')} disabled={authBusy || !ready}>Create an account</button>
              </p>}
              {mode === 'login' && email && publicSignup && <p className="auth-switch">
                <button type="button" onClick={() => switchMode('forgot')} disabled={authBusy || !ready}>Forgot password?</button>
              </p>}
              {mode !== 'login' && <p className="auth-switch">
                <button type="button" onClick={() => switchMode('login')} disabled={authBusy}>Back to sign in</button>
              </p>}
              {mode === 'login' && emailAuthEnabled && <p className="auth-switch">
                <button type="button" onClick={changeAuthProvider} disabled={authBusy || !ready}>{email ? 'Team sign-in' : 'Use email sign-in'}</button>
              </p>}
            </>
          )}
        </SlideTransition>
        <span className="secure-note"><span aria-hidden="true">◈</span> Private menu workspace</span>
      </section>
    </main>
  );
}
