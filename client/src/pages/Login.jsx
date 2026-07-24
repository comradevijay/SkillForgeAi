import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import GoogleAuthButton from "../components/GoogleAuthButton.jsx";

const Login = () => {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const goToRoleHome = (user) => {
    const redirectTo = location.state?.from?.pathname;
    const defaultRoute =
      user.role === "admin"
        ? "/admin"
        : user.role === "instructor"
          ? "/instructor"
          : "/dashboard";
    navigate(redirectTo || defaultRoute);
  };

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(form.email, form.password);
      goToRoleHome(user);
    } catch (err) {
      if (err.response?.data?.requiresVerification) {
        navigate("/verify-email", {
          state: { email: err.response.data.email },
        });
        return;
      }
      setError(
        err.response?.data?.message || "Login failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    setError("");
    try {
      const user = await loginWithGoogle(credential);
      goToRoleHome(user);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Google sign-in failed. Please try again.",
      );
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-logo">
          Skill<span className="logo-accent">Forge</span>
        </Link>
        <h2>Welcome back</h2>
        <p className="auth-sub">Log in to continue your learning journey.</p>

        <div className="google-auth-wrap">
          <GoogleAuthButton
            onCredential={handleGoogleCredential}
            onError={setError}
          />
        </div>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            name="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            required
          />

          <div className="auth-label-row">
            <label htmlFor="password">Password</label>
            <Link to="/forgot-password" className="auth-inline-link">
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            name="password"
            placeholder="••••••••"
            value={form.password}
            onChange={handleChange}
            required
          />

          {error && <p className="form-error">{error}</p>}

          <button
            type="submit"
            className="btn"
            id="btn-fill"
            disabled={submitting}
          >
            {submitting ? "Logging in..." : "Log In"}
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Sign up</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;