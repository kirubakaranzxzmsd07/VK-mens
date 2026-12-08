"use client";

import { useEffect } from "react";

// Last-resort page for when the main layout itself crashes.
// It needs its own <html> and <body>, and our CSS isn't loaded here,
// so it uses simple inline styles.
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "16px",
          background: "#EAE1D5",
          color: "#0D0A0C",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
        }}
      >
        <title>Something went wrong</title>
        <div>
          <h1 style={{ fontFamily: "Georgia, serif", fontWeight: 400 }}>
            Something went wrong
          </h1>
          <p style={{ color: "#39303C" }}>Please try again in a moment.</p>
          <button
            onClick={() => retry()}
            style={{
              marginTop: "12px",
              padding: "12px 24px",
              border: "none",
              background: "#D44725",
              color: "#EAE1D5",
              cursor: "pointer",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
