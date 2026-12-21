import Brand from '../components/Brand';
import SlideTransition from '../components/SlideTransition';

export default function AuthPage({ authMode, username, password, authMessage, authBusy, setUsername, setPassword, setAuthMode, setAuthMessage, submitAuth, continueAsGuest, authProvider, emailAuthEnabled, publicSignup, changeAuthProvider, accountReady }) {
  const email = authProvider === 'email';
  const ready = accountReady || !emailAuthEnabled;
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
        <SlideTransition className="auth-card" transitionKey={authMode} index={authMode === 'login' ? 0 : 1}>
          <p className="eyebrow">{authMode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</p>
          <h2>{authMode === 'login' ? 'Sign in to SecretBox' : 'Create your account'}</h2>
          <p className="auth-subtitle">Your cafe menu workspace is waiting.</p>
          <form onSubmit={submitAuth} className="auth-form">
            <label>
              {email ? 'Email' : 'Username'}
              <input
                type={email ? 'email' : 'text'}
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder={email ? 'you@example.com' : 'Your username'}
                required
              />
            </label>
            <label>
              Password
              <input
                autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
              />
            </label>
            {authMessage && <p className="form-message" role="status">{authMessage}</p>}
            <button className="button button-primary auth-submit" type="submit" disabled={authBusy || !ready}>
              {authBusy ? 'Connecting…' : authMode === 'login' ? 'Sign in' : 'Create account'} <span aria-hidden="true">↗</span>
            </button>
          </form>
          <button className="button button-quiet guest-submit" type="button" onClick={continueAsGuest} disabled={authBusy || !ready}>
            Continue as guest <span aria-hidden="true">→</span>
          </button>
          <p className="guest-hint">Browse saved cafe menus and compare prices. No account needed.</p>
          {email && !publicSignup && <p className="guest-hint">Email sign-in is invite-only for now.</p>}
          {(!emailAuthEnabled || (email && publicSignup)) && <p className="auth-switch">
            {authMode === 'login' ? 'New to SecretBox?' : 'Already have an account?'}
            <button
              type="button"
              disabled={authBusy}
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login');
                setAuthMessage('');
              }}
            >
              {authMode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>}
          {emailAuthEnabled && <p className="auth-switch"><button type="button" onClick={changeAuthProvider} disabled={authBusy || !ready}>{email ? 'Team sign-in' : 'Use email sign-in'}</button></p>}
        </SlideTransition>
        <span className="secure-note"><span aria-hidden="true">◈</span> Private menu workspace</span>
      </section>
    </main>
  );
}
