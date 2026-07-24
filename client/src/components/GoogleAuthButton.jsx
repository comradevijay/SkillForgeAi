import React, { useEffect, useRef } from "react";

// The GIS script is shared across the whole app; only ever load it once,
// even if Login and Register both mount this component during navigation.
let scriptLoadingPromise = null;

const loadGoogleScript = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptLoadingPromise) return scriptLoadingPromise;

  scriptLoadingPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error("Failed to load Google sign-in"));
    document.head.appendChild(script);
  });

  return scriptLoadingPromise;
};

// Renders Google's own "Continue with Google" button and hands the resulting
// ID token credential back to the caller via onCredential.
const GoogleAuthButton = ({ onCredential, onError, disabled }) => {
  const buttonRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!clientId) {
      onError?.(
        "Google sign-in isn't configured yet (missing VITE_GOOGLE_CLIENT_ID).",
      );
      return;
    }

    loadGoogleScript()
      .then(() => {
        if (cancelled || !buttonRef.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => onCredential(response.credential),
        });
        window.google.accounts.id.renderButton(buttonRef.current, {
          theme: "outline",
          size: "large",
          width: 348,
          text: "continue_with",
        });
      })
      .catch(() => {
        if (!cancelled) {
          onError?.("Could not load Google sign-in. Please try again.");
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={buttonRef}
      className="google-auth-button"
      style={disabled ? { pointerEvents: "none", opacity: 0.6 } : undefined}
    />
  );
};

export default GoogleAuthButton;