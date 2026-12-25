import * as Sentry from "@sentry/react";

const dsn = import.meta.env.VITE_SENTRY_DSN;

export function scrubEvent<T extends Sentry.Event>(event: T): T {
  delete event.user;
  delete event.request;
  delete event.extra;
  delete event.breadcrumbs;
  delete event.message;
  delete event.logentry;
  delete event.contexts?.trace?.data;
  delete event.contexts?.trace?.description;
  for (const key of Object.keys(event.tags ?? {})) {
    if (key.startsWith("url.") || key === "transaction")
      delete event.tags?.[key];
  }
  event.exception?.values?.forEach((exception) => {
    exception.value = "[Filtered]";
  });
  // UI paths and network spans can contain workflow IDs or query parameters.
  if (event.transaction) event.transaction = "conductor-ui";
  event.spans?.forEach((span) => {
    span.data = {};
    span.description = span.op || "browser";
  });
  return event;
}

if (dsn) {
  Sentry.init({
    dsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || "production",
    release: import.meta.env.VITE_SENTRY_RELEASE,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 0.1,
    tracePropagationTargets: [],
    beforeSend: scrubEvent,
    beforeSendTransaction: scrubEvent,
    beforeBreadcrumb: () => null,
  });
}
