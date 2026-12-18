import { useState } from 'react';
import TicketDetails, { StatusBadge } from './components/TicketDetails.jsx';
import { categories, nextStatus, statuses, validate } from './tickets.js';
import { tickets } from './api.js';

const emptyForm = { title: '', category: '', location: '', description: '' };
const views = ['Report issue', 'Track ticket', 'Staff queue'];
export default function App() {
  const [view, setView] = useState(views[0]);
  const [form, setForm] = useState(emptyForm);
  const [reference, setReference] = useState('');
  const [ticket, setTicket] = useState(null);
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState('All');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [staffKey, setStaffKey] = useState('');
  const [keyInput, setKeyInput] = useState('');

  async function run(action) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function switchView(next) {
    setError('');
    setNotice('');
    setView(next);
    if (next === views[2] && staffKey) run(async () => setRows(await tickets.list(staffKey)));
  }

  function submit(event) {
    event.preventDefault();
    run(async () => {
      const error = validate(form);
      if (error) throw new Error(error);
      const created = await tickets.create(form);
      setForm(emptyForm);
      setReference(created.reference);
      setTicket(created);
      setView(views[1]);
      setNotice('Issue reported. Save the ticket ID below to track it.');
    });
  }

  function track(event) {
    event.preventDefault();
    setTicket(null);
    run(async () => setTicket(await tickets.find(reference)));
  }

  function unlockStaff(event) {
    event.preventDefault();
    const candidate = keyInput.trim();
    run(async () => {
      setRows(await tickets.list(candidate));
      setStaffKey(candidate);
      setKeyInput('');
    });
  }

  function lockStaff() {
    setStaffKey('');
    setRows([]);
    setError('');
    setNotice('');
  }

  function advance(row) {
    run(async () => {
      const updated = await tickets.advance(row.reference, row.status, staffKey);
      setRows((current) => current.map((item) => item.reference === updated.reference ? updated : item));
      if (ticket?.reference === updated.reference) setTicket(updated);
      setNotice(updated.reference + ' updated to ' + updated.status + '.');
    });
  }

  const filteredRows = rows.filter((row) => filter === 'All' || row.status === filter);
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  return (
    <>
      <header className="bg-[#112d26] text-white">
        <div className="mx-auto max-w-4xl px-4 pb-9 pt-6 sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xl font-bold tracking-tight">HostelFix</span>
            <span className="rounded-full bg-[#29483e] px-3 py-1 text-xs font-semibold text-[#ecffe9]">Hostel Maintainance</span>
          </div>
          <h1 className="mb-2 mt-7 text-3xl font-bold tracking-tight sm:text-4xl">Get campus issues fixed.</h1>
          <p className="max-w-lg text-[#d3e7d9]">Report a maintenance issue by Student who are staying in Hostel , Fill this form and save the TicketID and tract your issue , Our Staff will resolve issue as soon as possible .</p>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 pb-10 sm:px-8">
        <nav aria-label="CampusFix views" className="my-5 flex flex-wrap gap-2">
          {views.map((name) => (
            <button key={name} type="button" disabled={busy} aria-pressed={view === name} onClick={() => switchView(name)}
              className={view === name ? 'rounded-xl bg-[#18513e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#123e30]' : 'rounded-xl border border-[#aabbb2] bg-white px-4 py-2.5 text-sm font-semibold hover:bg-emerald-50'}>{name}</button>
          ))}
        </nav>
        <aside className="mb-5 rounded-xl border border-emerald-900/15 bg-[#e5f1e8] p-3 text-sm">
          Keep your ticket ID to track the issue later. Do not include passwords, phone numbers or other private information.
        </aside>
        {busy && <p role="status" className="mb-4 text-sm text-slate-600">Working…</p>}
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-100 p-3 text-sm text-red-900">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-xl bg-emerald-100 p-3 text-sm text-emerald-900">{notice}</p>}

        {view === views[0] && (
          <section className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-2xl font-bold">Report an issue</h2>
            <p className="mb-5 mt-1 text-sm text-slate-600">Tell the maintenance team what happened and where.</p>
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">Issue title
                <input className="mt-1.5 block w-full rounded-xl border border-[#aabbb2] bg-white px-3 py-2.5 text-base text-[#162e26] placeholder:text-slate-500" required minLength={5} maxLength={80} name="title" value={form.title} onChange={change} placeholder="No water on second floor" />
              </label>
              <label className="text-sm font-semibold">Category
                <select className="mt-1.5 block w-full rounded-xl border border-[#aabbb2] bg-white px-3 py-2.5 text-base text-[#162e26] placeholder:text-slate-500" required name="category" value={form.category} onChange={change}>
                  <option value="">Choose a category</option>
                  {categories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold sm:col-span-2">Location
                <input className="mt-1.5 block w-full rounded-xl border border-[#aabbb2] bg-white px-3 py-2.5 text-base text-[#162e26] placeholder:text-slate-500" required minLength={3} maxLength={80} name="location" value={form.location} onChange={change} placeholder="Hostel A, second floor" />
              </label>
              <label className="text-sm font-semibold sm:col-span-2">Description
                <textarea className="mt-1.5 block w-full rounded-xl border border-[#aabbb2] bg-white px-3 py-2.5 text-base text-[#162e26] placeholder:text-slate-500 min-h-28" required minLength={10} maxLength={500} name="description" value={form.description} onChange={change} placeholder="When did it start? What is affected?" />
              </label>
              <div className="sm:col-span-2"><button disabled={busy} className="rounded-xl bg-[#18513e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#123e30]">Create ticket</button></div>
            </form>
          </section>
        )}

        {view === views[1] && (
          <>
            <section className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="text-2xl font-bold">Track a ticket</h2>
              <form onSubmit={track} className="mt-3 flex flex-wrap items-end gap-3">
                <label className="min-w-44 flex-1 text-sm font-semibold">Ticket ID
                  <input className="mt-1.5 block w-full rounded-xl border border-[#aabbb2] bg-white px-3 py-2.5 text-base text-[#162e26] placeholder:text-slate-500" required maxLength={40} value={reference} onChange={(event) => setReference(event.target.value)} placeholder="CF-…" />
                </label>
                <button disabled={busy} className="rounded-xl bg-[#18513e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#123e30]">Find ticket</button>
              </form>
            </section>
            {ticket && <TicketDetails ticket={ticket} />}
          </>
        )}

        {view === views[2] && !staffKey && (
          <section className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-2xl font-bold">Staff access</h2>
            <p className="my-2 text-sm text-slate-600">Only maintenance staff can see the queue and update tickets.</p>
            <form onSubmit={unlockStaff} className="mt-4 flex flex-wrap items-end gap-3">
              <label className="min-w-44 flex-1 text-sm font-semibold">Staff key
                <input className="mt-1.5 block w-full rounded-xl border border-[#aabbb2] px-3 py-2.5" type="password" autoComplete="off" required value={keyInput} onChange={(event) => setKeyInput(event.target.value)} />
              </label>
              <button disabled={busy} className="rounded-xl bg-[#18513e] px-4 py-2.5 text-sm font-semibold text-white">Unlock staff queue</button>
            </form>
          </section>
        )}

        {view === views[2] && staffKey && (
          <section className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div><h2 className="text-2xl font-bold">Staff queue</h2><p className="mt-1 text-sm text-slate-600">Review and update maintenance requests.</p>
                <button type="button" disabled={busy} onClick={lockStaff} className="mr-3 mt-2 text-sm font-semibold text-emerald-800 underline">Lock queue</button>
                <button type="button" disabled={busy} onClick={() => run(async () => setRows(await tickets.list(staffKey)))} className="mt-2 text-sm font-semibold text-emerald-800 underline">Refresh queue</button>
              </div>
              <label className="text-sm font-semibold">Status filter
                <select className="mt-1.5 block w-full rounded-xl border border-[#aabbb2] bg-white px-3 py-2.5 text-base text-[#162e26] placeholder:text-slate-500" value={filter} onChange={(event) => setFilter(event.target.value)}>
                  <option>All</option>{statuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
            </div>
            {filteredRows.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-slate-600">{rows.length ? 'No tickets match this filter.' : 'No tickets yet. Create one in Report issue.'}</p> : (
              <ul className="space-y-3">
                {filteredRows.map((row) => (
                  <li key={row.reference} className="rounded-xl border border-emerald-900/15 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0"><p className="break-all font-mono text-sm font-semibold text-emerald-800">{row.reference}</p><h3 className="mt-1 break-words text-lg font-bold">{row.title}</h3></div>
                      <StatusBadge status={row.status} />
                    </div>
                    <p className="mb-2 mt-1 break-words text-sm text-slate-600">{row.category} · {row.location}</p>
                    <p className="mb-3 whitespace-pre-wrap break-words text-sm">{row.description}</p>
                    {nextStatus[row.status] && <button disabled={busy} className="rounded-xl border border-[#aabbb2] bg-white px-4 py-2.5 text-sm font-semibold hover:bg-emerald-50" onClick={() => advance(row)}>Mark as {nextStatus[row.status]}</button>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>
    </>
  );
}
