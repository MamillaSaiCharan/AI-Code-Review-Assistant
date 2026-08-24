import { useState } from 'react';

const API_BASE = "http://127.0.0.1:8000";

export default function Login({ onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!username.trim() || !password.trim()) {
      setError("Please fill in all required fields.");
      return;
    }

    if (isRegister && !email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isRegister ? `${API_BASE}/register` : `${API_BASE}/login`;
      const payload = isRegister
        ? { username: username.trim(), email: email.trim(), password }
        : { username: username.trim(), password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Authentication request failed.");
      }

      if (isRegister) {
        setSuccessMsg("Account registered successfully! Logging you in...");
        // Auto-login after registration
        const loginRes = await fetch(`${API_BASE}/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: username.trim(), password })
        });
        const loginData = await loginRes.json();
        if (loginRes.ok) {
          onLoginSuccess(loginData.access_token, loginData.role, username.trim());
        } else {
          setIsRegister(false);
          setSuccessMsg("Registered! Please sign in with your credentials.");
        }
      } else {
        onLoginSuccess(data.access_token, data.role, username.trim());
      }
    } catch (err) {
      console.error("Auth error:", err);
      setError(err.message || "Failed to connect to backend server. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (user, pass) => {
    setIsRegister(false);
    setUsername(user);
    setPassword(pass);
    setError("");
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        {/* Brand Header */}
        <div className="auth-header">
          <div className="auth-logo-badge">
            <span className="auth-logo-icon">⚡</span>
          </div>
          <h1 className="auth-title">AI Code Reviewer</h1>
          <p className="auth-subtitle">
            Next-generation automated code quality, security, and refactoring assistant
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${!isRegister ? "active" : ""}`}
            onClick={() => { setIsRegister(false); setError(""); setSuccessMsg(""); }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${isRegister ? "active" : ""}`}
            onClick={() => { setIsRegister(true); setError(""); setSuccessMsg(""); }}
          >
            Create Account
          </button>
        </div>

        {/* Feedback Alerts */}
        {error && (
          <div className="alert alert-error">
            <span className="alert-icon">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="alert alert-success">
            <span className="alert-icon">✅</span>
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label">Username</label>
            <div className="input-wrapper">
              <input
                type="text"
                className="form-input"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
          </div>

          {isRegister && (
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="input-wrapper">
                <input
                  type="email"
                  className="form-input"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-wrapper">
              <input
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg"
            disabled={loading}
          >
            {loading ? (
              <span className="spinner-wrapper">
                <span className="spinner"></span>
                <span>Processing...</span>
              </span>
            ) : isRegister ? (
              "Create Free Account"
            ) : (
              "Sign In to Assistant"
            )}
          </button>
        </form>

        {/* Quick Demo Logins */}
        <div className="quick-access-box">
          <div className="quick-access-title">⚡ Quick Demo Accounts</div>
          <div className="quick-access-buttons">
            <button
              type="button"
              className="btn-pill"
              onClick={() => handleQuickFill("charan", "charan")}
            >
              👑 Admin Demo (charan)
            </button>
            <button
              type="button"
              className="btn-pill"
              onClick={() => handleQuickFill("developer", "developer123")}
            >
              💻 Dev Demo (developer)
            </button>
          </div>
        </div>

        <div className="auth-footer">
          <span>Protected with JWT & Groq LLM Acceleration</span>
        </div>
      </div>
    </div>
  );
}