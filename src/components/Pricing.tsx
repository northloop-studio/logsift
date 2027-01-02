import { useState } from 'react';

export const PLANS = [
  { name: 'Free', price: 0, ingest: '500 MB a month', note: 'For a first project and a look around.' },
  { name: 'Starter', price: 12, ingest: '5 GB a month', note: 'For one small live app.' },
  { name: 'Growth', price: 39, ingest: '25 GB a month', note: 'For a few apps and a busy jobs queue.' },
  { name: 'Pro', price: 99, ingest: '100 GB a month', note: 'For teams that ship every day.' },
];

export function Pricing({ eventCount }: { eventCount: number }) {
  const [email, setEmail] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState<string[]>([]);
  // Rough size estimate only, labelled as an estimate in the view.
  const estimatedMb = Math.round((eventCount * 0.0004 + Number.EPSILON) * 100) / 100;

  function joinWaitlist() {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError('That email shape does not look right. Check it and try again.');
      setSaved(null);
      return;
    }
    setError(null);
    setJoined((prev) => (prev.includes(email) ? prev : [...prev, email]));
    setSaved('Thanks. We added ' + email + ' to the waitlist.');
  }

  return (
    <section aria-label="Pricing">
      <h2>Pricing</h2>
      <p>We keep pricing plain. Pick a plan by how much log data we keep for you, not by seats.</p>
      <div className="cards">
        {PLANS.map((plan) => (
          <div key={plan.name} className="card">
            <strong>{plan.name}</strong>
            <span className="card-number">${plan.price} a month</span>
            <span>{plan.ingest}</span>
            <span>{plan.note}</span>
          </div>
        ))}
      </div>
      <p>
        This project has {eventCount} events in the demo data, about {estimatedMb} MB by our
        estimate. That sits inside the Free plan limit of 500 MB a month. The figure is an
        estimate, not a bill.
      </p>
      <h3>Join the waitlist</h3>
      <p>We take no payment here. Leave a work email and we will write when a plan opens.</p>
      <label>
        Work email{' '}
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      </label>{' '}
      <button onClick={joinWaitlist}>Join waitlist</button>
      {error && <p className="error-text">{error}</p>}
      {saved && <p>{saved}</p>}
      {joined.length > 0 && <p>On the waitlist in this demo: {joined.join(', ')}</p>}
    </section>
  );
}
