import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes, useParams, useSearchParams } from 'react-router-dom';
import { api, errorMessage } from './api.js';
import './styles.css';

const categories = ['Framework', 'Runtime', 'Database', 'Operating system', 'Infrastructure'];
const environments = ['Production', 'Staging', 'Development'];
const priorities = ['Critical', 'High', 'Medium', 'Low'];
const empty = { product: '', vendor: '', version: '', category: 'Framework', environment: 'Production', priority: 'Medium', notes: '' };

function Header() {
  return <header className="border-b border-slate-800">
    <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
      <Link className="flex items-center gap-3 font-bold tracking-tight" to="/">
        <span className="grid size-8 place-items-center rounded-lg bg-teal-300 text-slate-950">V</span> VulnWatch
      </Link>
      <NavLink end className="text-sm text-teal-300 hover:underline" to="/">Software watchlist</NavLink>
    </nav>
  </header>;
}

function Footer() {
  return <footer className="mx-auto max-w-6xl px-5 py-6 text-sm text-slate-400">VulnWatch · Full Stack Development · Lab 8</footer>;
}

function Field({ label, error, children }) {
  return <label className="field">
    <span>{label}</span>
    {children}
    {error && <small className="text-rose-300">{error}</small>}
  </label>;
}

function SoftwareForm({ record, busy, errors, onSave, onCancel }) {
  const [form, setForm] = useState(() => record
    ? Object.fromEntries(Object.keys(empty).map(key => [key, record[key]]))
    : empty);

  function change(event) {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
  }

  function submit(event) {
    event.preventDefault();
    onSave(form);
  }

  return <form className="panel space-y-4" onSubmit={submit}>
    <h2 className="text-lg font-semibold">{record ? 'Edit software' : 'Add software'}</h2>
    {[['product', 'Product', 80], ['vendor', 'Vendor', 80], ['version', 'Installed version', 40]].map(([name, label, max]) =>
      <Field key={name} label={label} error={errors[name]}>
        <input name={name} value={form[name]} onChange={change} maxLength={max} required />
      </Field>
    )}
    {[[ 'category', categories], ['environment', environments], ['priority', priorities]].map(([name, options]) =>
      <Field key={name} label={name[0].toUpperCase() + name.slice(1)} error={errors[name]}>
        <select name={name} value={form[name]} onChange={change}>{options.map(option => <option key={option}>{option}</option>)}</select>
      </Field>
    )}
    <Field label="Notes" error={errors.notes}><textarea name="notes" rows={2} maxLength={500} value={form.notes} onChange={change} /></Field>
    <div className="flex flex-wrap gap-2">
      <button className="primary" disabled={busy}>{record ? 'Save changes' : 'Add software'}</button>
      {record && <button type="button" className="secondary" onClick={onCancel} disabled={busy}>Cancel edit</button>}
    </div>
  </form>;
}

function InventoryTable({ rows, loading, busy, onEdit, onDelete }) {
  if (loading) return <p role="status" className="p-4 text-slate-300">Loading software…</p>;
  if (!rows.length) return <p className="p-4 text-slate-300">No matching software. Add a record or adjust the filters.</p>;
  return <>
    <ul className="grid gap-3 sm:hidden">
      {rows.map(row => <li key={row.id} className="space-y-2 rounded-lg border border-slate-800 p-3 text-sm">
        <Link className="font-semibold text-teal-300 hover:underline" to={`/items/${row.id}`}>{row.product}</Link>
        <p className="text-slate-400">{row.vendor} · v{row.version}</p>
        <p>{row.category} · {row.environment} · {row.priority} priority</p>
        <div className="flex gap-2">
          <button className="secondary" onClick={() => onEdit(row)} disabled={busy}>Edit</button>
          <button className="secondary text-rose-300" onClick={() => onDelete(row)} disabled={busy}>Delete</button>
        </div>
      </li>)}
    </ul>
    <div className="hidden overflow-x-auto sm:block">
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-900 text-slate-300">
        <tr>{['Product', 'Category', 'Environment', 'Priority', 'Actions'].map(label => <th key={label} scope="col" className="px-3 py-3">{label}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map(row => <tr className="border-t border-slate-800" key={row.id}>
          <td className="p-3"><Link className="font-semibold text-teal-300 hover:underline" to={`/items/${row.id}`}>{row.product}</Link>
            <span className="block text-xs text-slate-400">{row.vendor} · v{row.version}</span></td>
          <td className="p-3">{row.category}</td>
          <td className="p-3">{row.environment}</td>
          <td className="p-3">{row.priority}</td>
          <td className="p-3"><div className="flex gap-2">
            <button className="secondary" onClick={() => onEdit(row)} disabled={busy}>Edit</button>
            <button className="secondary text-rose-300" onClick={() => onDelete(row)} disabled={busy}>Delete</button>
          </div></td>
        </tr>)}
      </tbody>
    </table>
    </div>
  </>;
}

function DeleteDialog({ record, busy, onCancel, onConfirm }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return <dialog ref={dialog} className="panel fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm space-y-4 text-slate-100 backdrop:bg-slate-950/80"
    aria-labelledby="delete-title" onCancel={event => { event.preventDefault(); if (!busy) onCancel(); }}>
    <h2 id="delete-title" className="text-xl font-semibold">Delete {record.product}?</h2>
    <p className="text-sm text-slate-300">This removes the record from the watchlist database.</p>
    <div className="flex gap-2">
      <button autoFocus className="secondary" disabled={busy} onClick={onCancel}>Keep record</button>
      <button className="rounded-lg bg-rose-600 px-3 py-2 font-semibold" disabled={busy} onClick={onConfirm}>Delete record</button>
    </div>
  </dialog>;
}

function Watchlist() {
  const [params, setParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [revision, setRevision] = useState(0);
  const filters = params.toString();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api.get('/items', { params: new URLSearchParams(filters), signal: controller.signal })
      .then(response => setRows(response.data))
      .catch(error => {
        if (!controller.signal.aborted) {
          setRows([]);
          setError(errorMessage(error));
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [filters, revision]);

  function changeFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }

  async function save(data) {
    setBusy(true);
    setFieldErrors({});
    setError('');
    setMessage('');
    try {
      const { data: record } = editing ? await api.put(`/items/${editing.id}`, data) : await api.post('/items', data);
      setMessage(`${record.product} ${editing ? 'updated' : 'added'}.`);
      setEditing(null);
      setRevision(value => value + 1);
    } catch (error) {
      setFieldErrors(error.response?.data?.errors || {});
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api.delete(`/items/${deleting.id}`);
      if (editing?.id === deleting.id) setEditing(null);
      setMessage(`${deleting.product} deleted.`);
      setDeleting(null);
      setRevision(value => value + 1);
    } catch (error) {
      setDeleting(null);
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Software watchlist</h1>
        <p className="mt-2 text-slate-400">Track installed versions, deployment environments, and review priorities.</p></div>
        {!loading && !error && <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-sm text-slate-300">{rows.length} matching {rows.length === 1 ? 'record' : 'records'}</div>}
    </div>
    {message && <p role="status" className="mb-4 rounded-lg bg-teal-950 p-3 text-teal-200">{message}</p>}
    {error && <p role="alert" className="mb-4 rounded-lg bg-rose-950 p-3 text-rose-200">{error}</p>}
    <div className="grid items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <SoftwareForm key={editing?.id || `new-${revision}`} record={editing} busy={busy} errors={fieldErrors} onSave={save}
        onCancel={() => { setEditing(null); setFieldErrors({}); }} />
      <section className="panel min-w-0 space-y-4" aria-label="Inventory">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Inventory</h2>
          <button className="secondary" onClick={() => setParams({})}>Clear filters</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Search"><input type="search" maxLength={100} value={params.get('q') || ''} onChange={event => changeFilter('q', event.target.value)} /></Field>
          <Field label="Filter by category"><select value={params.get('category') || ''} onChange={event => changeFilter('category', event.target.value)}>
            <option value="">All categories</option>{categories.map(option => <option key={option}>{option}</option>)}
          </select></Field>
          <Field label="Filter by environment"><select value={params.get('environment') || ''} onChange={event => changeFilter('environment', event.target.value)}>
            <option value="">All environments</option>{environments.map(option => <option key={option}>{option}</option>)}
          </select></Field>
        </div>
        <InventoryTable rows={rows} loading={loading} busy={busy} onDelete={setDeleting}
          onEdit={record => { setEditing(record); setFieldErrors({}); }} />
      </section>
    </div>
    {deleting && <DeleteDialog record={deleting} busy={busy} onCancel={() => setDeleting(null)} onConfirm={remove} />}
  </>;
}

function ItemDetail() {
  const { id } = useParams();
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/items/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(response => setResult({ id, record: response.data }))
      .catch(error => {
        if (!controller.signal.aborted) setResult({ id, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [id]);

  const current = result?.id === id ? result : null;
  const record = current?.record;
  return <section className="panel max-w-2xl space-y-5">
    <Link to="/" className="text-sm text-teal-300 hover:underline">← Back to watchlist</Link>
    {!current && <p role="status">Loading record…</p>}
    {current?.error && <p role="alert" className="text-rose-300">{current.error}</p>}
    {record && <>
      <h1 className="text-3xl font-bold">{record.product}</h1>
      <dl className="grid gap-4 sm:grid-cols-2">
        {[['Vendor', record.vendor], ['Installed version', record.version], ['Category', record.category],
          ['Environment', record.environment], ['Priority', record.priority], ['Updated', new Date(record.updatedAt).toLocaleString()],
          ['Notes', record.notes || 'No notes']].map(([label, value]) => <div key={label}>
          <dt className="text-sm text-slate-400">{label}</dt><dd className="break-words">{value}</dd>
        </div>)}
      </dl>
    </>}
  </section>;
}

function App() {
  return <BrowserRouter><Header />
    <main className="mx-auto min-h-[75vh] max-w-6xl px-5 py-8">
      <Routes><Route index element={<Watchlist />} /><Route path="/items/:id" element={<ItemDetail />} />
        <Route path="*" element={<Link className="text-teal-300" to="/">Page not found. Return to the watchlist.</Link>} /></Routes>
    </main>
    <Footer />
  </BrowserRouter>;
}

createRoot(document.getElementById('root')).render(<App />);
