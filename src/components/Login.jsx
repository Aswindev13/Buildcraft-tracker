import { useState } from 'react';
import BrandLogo from './BrandLogo.jsx';

function Login({ onLogin }) {
  const [username, setUsername] = useState('Aswin');
  const [password, setPassword] = useState('dev32');

  const handleSubmit = (event) => {
    event.preventDefault();
    onLogin();
  };

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <a className="brand login-brand" href="#login" aria-label="BuildCraft Tracker">
          <span className="brand-mark">
            <BrandLogo />
          </span>
          <span>Build<span className="brand-light">Craft</span><small>PROJECT TRACKER</small></span>
        </a>
        <div className="login-eyebrow"><span /> PROJECT WORKSPACE</div>
        <h1 id="login-title">Welcome back</h1>
        <p className="login-intro">Sign in to continue to your project dashboard.</p>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="login-username">Username</label>
            <div className="login-input-wrap">
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                required
              />
              <svg className="login-field-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></svg>
            </div>
          </div>
          <div className="login-field">
            <label htmlFor="login-password">Password</label>
            <div className="login-input-wrap">
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
              <svg className="login-field-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3" /></svg>
            </div>
          </div>
          <button className="login-submit" type="submit">Sign in <span>→</span></button>
        </form>
        <div className="login-footnote"><span className="login-secure-mark">✓</span> Secure project workspace</div>
      </section>
    </main>
  );
}

export default Login;