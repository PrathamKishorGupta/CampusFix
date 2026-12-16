const badgeClass = {
  Open: "bg-amber-100 text-amber-900",
  "In Progress": "bg-sky-100 text-sky-900",
  Resolved: "bg-emerald-100 text-emerald-900",
};
const dateTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function StatusBadge({ status }) {
  return (
    <span
      className={
        "inline-flex rounded-full px-3 py-1 text-xs font-semibold " +
        badgeClass[status]
      }
    >
      {status}
    </span>
  );
}

export default function TicketDetails({ ticket }) {
  return (
    <article className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-7 mt-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="break-all font-mono text-sm font-semibold text-emerald-800">
              {ticket.reference}
            </p>
            <button
              type="button"
              className="rounded-md bg-emerald-700 px-3 py-1 text-sm text-white hover:bg-emerald-800"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(ticket.reference);
                  alert("Ticket ID copied!");
                } catch {
                  alert(
                    "Copy failed. Select the Ticket ID and copy it manually.",
                  );
                }
              }}
            >
              Copy Ticket ID
            </button>
          </div>
          <h2 className="mt-2 break-words text-xl font-bold">{ticket.title}</h2>
          <p className="mt-1 break-words text-sm text-slate-600">
            {ticket.category} · {ticket.location}
          </p>
        </div>
        <StatusBadge status={ticket.status} />
      </div>
      <p className="mt-4 whitespace-pre-wrap break-words text-slate-700">
        {ticket.description}
      </p>
      <h3 className="mb-3 mt-6 font-semibold">Status history</h3>
      <ol className="space-y-3 border-l-2 border-emerald-200 pl-4">
        {ticket.history.map((event) => (
          <li
            key={event.status}
            className="flex flex-wrap items-center justify-between gap-2 text-sm"
          >
            <span>{event.status}</span>
            <time className="text-slate-600" dateTime={event.at}>
              {dateTime.format(new Date(event.at))}
            </time>
          </li>
        ))}
      </ol>
    </article>
  );
}
