import "server-only";

export async function logServerError(
  context: string,
  error: unknown,
  extra?: Record<string, unknown>
) {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;

  console.error(
    JSON.stringify({
      level: "error",
      context,
      message,
      stack,
      extra,
      timestamp: new Date().toISOString(),
    })
  );

  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  try {
    // Lightweight Sentry envelope reporting compatible with any Next.js runtime
    const parsed = new URL(dsn);
    const projectId = parsed.pathname.replace("/", "");
    const publicKey = parsed.username;
    const endpoint = `${parsed.protocol}//${parsed.host}/api/${projectId}/store/`;

    await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${publicKey}, sentry_client=vk-for-men/1.0`,
      },
      body: JSON.stringify({
        event_id: crypto.randomUUID().replace(/-/g, ""),
        timestamp: new Date().toISOString(),
        platform: "node",
        level: "error",
        logger: context,
        message: `${context}: ${message}`,
        extra,
      }),
    });
  } catch {
    // Never fail primary flow due to telemetry failure
  }
}
