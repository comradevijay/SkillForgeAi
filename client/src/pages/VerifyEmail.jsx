import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import OtpInput from "../components/OtpInput.jsx";

const RESEND_COOLDOWN = 30; // seconds

const VerifyEmail = () => {
  const { verifyEmail, resendOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email] = useState(location.state?.email || "");
  const [otp, setOtp] = useState("");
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

    setSubmitting(true);
    try {
      const user = await verifyEmail(email, otp);
      const defaultRoute =
        user.role === "admin"
          ? "/admin"
          : user.role === "instructor"
            ? "/instructor"
            : "/dashboard";
      navigate(defaultRoute);
    } catch (err) {
      setError(
        err.response?.data?.message || "Verification failed. Please try again.",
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
      const res = await resendOtp(email, "verify-email");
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
          <h2>No email to verify</h2>
          <p className="auth-sub">
            Please register or log in first to receive a verification code.
          </p>
          <Link to="/register" className="btn" id="btn-fill">
            Go to Sign Up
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
        <h2>Verify your email</h2>
        <p className="auth-sub">
          We sent a 6-digit code to <strong>{email}</strong>. Enter it below
          to activate your account.
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <OtpInput value={otp} onChange={setOtp} disabled={submitting} />

          {error && <p className="form-error">{error}</p>}
          {info && <p className="form-success">{info}</p>}

          <button
            type="submit"
            className="btn"
            id="btn-fill"
            disabled={submitting}
          >
            {submitting ? "Verifying..." : "Verify Account"}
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

export default VerifyEmail;