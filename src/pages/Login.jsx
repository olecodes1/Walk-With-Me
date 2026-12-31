import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import Loading from "../components/common/Loading";
import { useAuth } from "../context/AuthContext";
import { DEMO_ACCOUNTS } from "../lib/localBackend";
import { demoMode } from "../services/backend";

const FEATURES = [
  { icon: "bi-calendar3", text: "365 daily readings through the whole Bible" },
  { icon: "bi-signpost-split", text: "Start from today's place or from 1 January" },
  { icon: "bi-journal-text", text: "Private reflections and prayers for every day" },
  { icon: "bi-bell", text: "A gentle daily reminder at your chosen time" },
];

export default function Login() {
  const { user, loading, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Loading fullPage label="Opening Walk With Me…" />;
  if (user) return <Navigate to={from === "/login" ? "/" : from} replace />;

  const finish = () => navigate(from && from !== "/login" ? from : "/", { replace: true });

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      if (mode === "signup") {
        const result = await signUp({ name, email: email.trim(), password });
        if (result.needsEmailConfirmation) {
          setNotice("Check your email to confirm your account, then sign in.");
          switchMode("signin");
          setPassword("");
        } else {
          finish();
        }
      } else {
        await signIn(email.trim(), password);
        finish();
      }
    } catch (err) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (account) => {
    setError("");
    setNotice("");
    setMode("signin");
    setEmail(account.email);
    setPassword(account.password);
    setSubmitting(true);
    try {
      await signIn(account.email, account.password);
      finish();
    } catch (err) {
      setError(err?.message || "Could not sign in to the demo account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-brand-panel d-none d-lg-flex" aria-label="About Walk With Me">
        <div className="brand brand-on-dark">
          <span className="brand-mark" aria-hidden="true">
            W
          </span>
          <span className="brand-text">Walk With Me</span>
        </div>
        <div className="auth-hero">
          <p className="eyebrow eyebrow-on-dark">A daily Bible reading journey</p>
          <h1>Make space for the Word today.</h1>
          <p className="auth-hero-text">
            A calm place to read, reflect and return to Scripture each day. One year, one story, twelve
            monthly themes.
          </p>
          <ul className="auth-feature-list list-unstyled mb-0">
            {FEATURES.map((feature) => (
              <li key={feature.text}>
                <i className={`bi ${feature.icon}`} aria-hidden="true" />
                <span>{feature.text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="auth-footnote mb-0">Daily bread for the road.</p>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card">
          <div className="brand d-lg-none mb-4">
            <span className="brand-mark" aria-hidden="true">
              W
            </span>
            <span className="brand-text">Walk With Me</span>
          </div>

          <p className="eyebrow mb-1">{mode === "signin" ? "Welcome back" : "Begin your year"}</p>
          <h1 className="h2 mb-2">{mode === "signin" ? "Sign in to Walk With Me" : "Create your account"}</h1>
          <p className="text-muted-2 mb-4">
            {mode === "signin"
              ? "Pick up where you left off. Your readings and reflections are waiting."
              : "Your progress, reflections and preferences stay private to your account."}
          </p>

          <div className="auth-tabs mb-4" role="tablist" aria-label="Sign in or create an account">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              className={mode === "signin" ? "active" : ""}
              onClick={() => switchMode("signin")}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={mode === "signup" ? "active" : ""}
              onClick={() => switchMode("signup")}
            >
              Create account
            </button>
          </div>

          {notice && (
            <div className="alert alert-success py-2 small" role="status">
              {notice}
            </div>
          )}
          {error && (
            <div className="alert alert-danger py-2 small" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate={false}>
            {mode === "signup" && (
              <div className="mb-3">
                <label className="form-label small fw-semibold" htmlFor="login-name">
                  Name
                </label>
                <input
                  id="login-name"
                  type="text"
                  className="form-control"
                  placeholder="Your name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            )}
            <div className="mb-3">
              <label className="form-label small fw-semibold" htmlFor="login-email">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div className="mb-4">
              <label className="form-label small fw-semibold" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                className="form-control"
                placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                minLength={mode === "signup" ? 8 : undefined}
                required
              />
            </div>
            <button type="submit" className="btn btn-selah btn-lg w-100" disabled={submitting}>
              {submitting ? "Please wait…" : mode === "signin" ? "Sign in" : "Create my account"}
            </button>
          </form>

          <p className="auth-switch small text-muted-2 mt-3 mb-0">
            {mode === "signin" ? "New to Walk With Me? " : "Already have an account? "}
            <button type="button" className="link-button" onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}>
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>

          {demoMode && (
            <div className="demo-box mt-4">
              <div className="d-flex align-items-center gap-2 mb-1">
                <i className="bi bi-hdd" aria-hidden="true" />
                <span className="fw-semibold small">Local demo mode</span>
              </div>
              <p className="small text-muted-2 mb-2">
                Accounts and data stay in this browser. Try a sample account:
              </p>
              <div className="d-flex gap-2 flex-wrap">
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => handleDemo(DEMO_ACCOUNTS.reader)}
                  disabled={submitting}
                >
                  <i className="bi bi-person me-1" aria-hidden="true" /> Reader demo
                </button>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => handleDemo(DEMO_ACCOUNTS.admin)}
                  disabled={submitting}
                >
                  <i className="bi bi-shield-lock me-1" aria-hidden="true" /> Admin demo
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
