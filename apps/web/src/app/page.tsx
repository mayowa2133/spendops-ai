export default function Home() {
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Overview
        </p>
        <h1 className="text-3xl font-semibold text-zinc-900">
          SpendOps AI dashboard
        </h1>
        <p className="max-w-2xl text-zinc-600">
          Monitor spend, receipts, and approvals in one place. This dashboard
          will summarize policy violations, missing receipts, and close status.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { label: "Open approvals", value: "6" },
          { label: "Missing receipts", value: "12" },
          { label: "Policy flags", value: "4" },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm"
          >
            <p className="text-sm font-medium text-zinc-500">{card.label}</p>
            <p className="mt-3 text-3xl font-semibold text-zinc-900">
              {card.value}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-dashed border-zinc-300 bg-white/50 p-6">
        <h2 className="text-lg font-semibold text-zinc-900">
          Next milestone
        </h2>
        <p className="mt-2 text-zinc-600">
          Build the transaction feed UI with filters, search, and virtualized
          lists.
        </p>
      </section>
    </div>
  );
}
