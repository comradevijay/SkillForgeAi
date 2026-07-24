import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import OtpInput from "../components/OtpInput.jsx";

const RESEND_COOLDOWN = 30; // seconds

const ResetPassword = () => {
  const { resetPassword, resendOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email] = useState(location.state?.email || "");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);

  useEffect(() => {
    if (!email) return;
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown, email]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (otp.length !== 6) {
      setError("Please enter the 6-digit code.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await resetPassword(email, otp, password);
      const defaultRoute =
        user.role === "admin"
          ? "/admin"
          : user.role === "instructor"
            ? "/instructor"
            : "/dashboard";
      navigate(defaultRoute);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not reset password. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setInfo("");
    setResending(true);
    try {
      const res = await resendOtp(email, "reset-password");
      setInfo(res.message || "A new code has been sent to your email.");
      setCooldown(RESEND_COOLDOWN);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not resend the code. Please try again.",
      );
    } finally {
      setResending(false);
    }
  };

  if (!email) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <Link to="/" className="auth-logo">
            Skill<span className="logo-accent">Forge</span>
          </Link>
          <h2>No reset request found</h2>
          <p className="auth-sub">
            Please request a password reset code first.
          </p>
          <Link to="/forgot-password" className="btn" id="btn-fill">
            Go to Forgot Password
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-logo">
          Skill<span className="logo-accent">Forge</span>
        </Link>
        <h2>Reset your password</h2>
        <p className="auth-sub">
          Enter the 6-digit code sent to <strong>{email}</strong> and choose a
          new password.
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <OtpInput value={otp} onChange={setOtp} disabled={submitting} />

          <label htmlFor="password">New Password</label>
          <input
            id="password"
            type="password"
            name="password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <label htmlFor="confirm">Confirm New Password</label>
          <input
            id="confirm"
            type="password"
            name="confirm"
            placeholder="Re-enter your new password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />

          {error && <p className="form-error">{error}</p>}
          {info && <p className="form-success">{info}</p>}

          <button
            type="submit"
            className="btn"
            id="btn-fill"
            disabled={submitting}
          >
            {submitting ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <p className="auth-switch">
          Didn't get the code?{" "}
          {cooldown > 0 ? (
            <span className="auth-muted">Resend in {cooldown}s</span>
          ) : (
            <button
              type="button"
              className="auth-link-btn"
              onClick={handleResend}
              disabled={resending}
            >
              {resending ? "Sending..." : "Resend code"}
            </button>
          )}
        </p>
      </div>
    </div>
  );
};

export default ResetPassword;