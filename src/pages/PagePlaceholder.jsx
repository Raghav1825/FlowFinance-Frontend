export default function PagePlaceholder({ title, description, endpointHint }) {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-dark-navy dark:text-white">
          {title}
        </h1>
        <p className="mt-1 text-sm text-deep-blue/75 dark:text-cream/70">
          {description}
        </p>
      </div>

      <div className="rounded-3xl border border-dark-navy/5 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-deep-blue/40">
        <p className="text-sm font-medium text-deep-blue dark:text-cream/90">
          Placeholder page ready for UI implementation.
        </p>
        {endpointHint && (
          <p className="mt-2 text-xs text-dark-navy/60 dark:text-white/60">
            Mapped service: <code className="rounded bg-cream/60 px-1.5 py-0.5 text-deep-blue dark:bg-dark-navy/60 dark:text-cream">{endpointHint}</code>
          </p>
        )}
      </div>
    </section>
  );
}
