import { useState } from 'react';
import { profile } from '../data/profile.js';

const empty = { name: '', email: '', message: '', company: '' };

export default function ContactForm({ push }) {
  const [form, setForm] = useState(empty);
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const [error, setError] = useState('');
  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    push?.current?.(0.75, form.message.length / 260);
  };
  const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(`Hello from ${form.name || 'your portfolio'}`)}&body=${encodeURIComponent(form.message)}`;

  async function submit(e) {
    e.preventDefault();
    setStatus('sending');
    setError('');
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'The message could not be sent.');
      setStatus('sent');
      push?.current?.(2, 0);
      setForm(empty);
    } catch (err) {
      setError(err instanceof TypeError ? 'The message could not be sent. Check your connection.' : err.message);
      setStatus('error');
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label><span>Your name</span><input name="name" value={form.name} onChange={update} required maxLength={100} autoComplete="name" /></label>
      <label><span>Your email</span><input name="email" type="email" value={form.email} onChange={update} required maxLength={200} autoComplete="email" /></label>
      <label><span>Message</span><textarea name="message" value={form.message} onChange={update} required minLength={5} maxLength={5000} rows={5} /></label>
      {/* Honeypot: hidden from people, bots tend to fill it */}
      <label className="form__hp" aria-hidden="true">Company<input name="company" value={form.company} onChange={update} tabIndex={-1} autoComplete="off" /></label>
      <button className="btn" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send message'}</button>
      <div role="status" aria-live="polite" className="form__status">
        {status === 'sent' && <p>Your message reached my inbox. I’ll reply soon.</p>}
        {status === 'error' && <p>{error} You can <a href={mailto}>email me directly</a> instead.</p>}
      </div>
    </form>
  );
}
