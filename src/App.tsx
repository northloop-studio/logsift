import { useMemo, useRef, useState } from 'react';
import { DEMO_PROJECT_ID, generateDemoLogs } from './data/demoLogs';
import { buildOverview, filterEvents } from './lib/search';
import { evaluateRule } from './lib/alerts';
import type { AlertFiring, AlertRule, Level, LogEvent, SavedSearch } from './lib/types';
import { Dashboard } from './components/Dashboard';
import { Pricing } from './components/Pricing';

const NOW = Date.now();
const ALL_EVENTS = generateDemoLogs(NOW);
const SERVICES = ['web', 'api', 'jobs', 'mail'];

type View = 'home' | 'demo' | 'pricing' | 'help';

export default function App() {
  const [view, setView] = useState<View>('home');
  const [rangeHours, setRangeHours] = useState(24);
  const [level, setLevel] = useState<Level | 'all'>('all');
  const [service, setService] = useState<string>('all');
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<LogEvent | null>(null);
  const [savedSearch, setSavedSearch] = useState<SavedSearch | null>(null);
  const [saveName, setSaveName] = useState('API errors');
  const [threshold, setThreshold] = useState(10);
  const [windowMinutes, setWindowMinutes] = useState(60 * 24);
  const [ruleNote, setRuleNote] = useState<string | null>(null);
  const [firings, setFirings] = useState<AlertFiring[]>([]);
  const firingSeq = useRef(0);

  const filters = { rangeHours, level, service, text, now: NOW };
  const results = useMemo(() => filterEvents(ALL_EVENTS, filters), [rangeHours, level, service, text]);
  const overview = useMemo(() => buildOverview(results), [results]);

  function runSavedSearch() {
    if (!savedSearch) return;
    setRangeHours(savedSearch.filters.rangeHours);
    setLevel(savedSearch.filters.level);
    setService(savedSearch.filters.service);
    setText(savedSearch.filters.text);
  }

  function checkAlertRule() {
    if (!savedSearch) {
      setRuleNote('Save a search first, then set a rule on it.');
      return;
    }
    const rule: AlertRule = {
      id: 'rule-1',
      projectId: DEMO_PROJECT_ID,
      name: 'Rule for ' + savedSearch.name,
      savedSearchId: savedSearch.id,
      threshold,
      windowMinutes,
      active: true,
    };
    const firing = evaluateRule(rule, savedSearch, ALL_EVENTS, NOW, () => 'firing-' + (firingSeq.current += 1));
    if (firing) {
      setFirings((prev) => [firing, ...prev]);
    }
    setRuleNote(
      firing
        ? 'Rule fired. ' + firing.count + ' matching events in the last ' + firing.windowMinutes +
          ' minutes, at ' + firing.firedAt.replace('T', ' ').slice(0, 16) + '. We kept this firing in the alert history.'
        : 'Rule checked. The count is under the threshold, so no firing was recorded.',
    );
  }

  return (
    <div className="app">
      <header>
        <span className="wordmark">LogSift</span>
        <nav>
          <button onClick={() => setView('home')}>Home</button>
          <button onClick={() => setView('demo')}>Demo workspace</button>
          <button onClick={() => setView('pricing')}>Pricing</button>
          <button onClick={() => setView('help')}>Help</button>
        </nav>
      </header>

      {view === 'home' && (
        <main>
          <h1>Log search and triage for small teams</h1>
          <p>
            We built LogSift for the lead engineer at a small team who finds failures late and
            checks four or five screens to work out what happened. Send your log lines to one
            place, search them fast, and see what failed first.
          </p>
          <button className="primary" onClick={() => setView('demo')}>
            Open the demo workspace
          </button>
          <p>The demo needs no sign in and uses sample data only. Search, filters, the overview, saved searches and alert rules all work there.</p>
          <h2>What we do</h2>
          <ul>
            <li>One search screen with time, level, service and text filters.</li>
            <li>An overview that shows the error rate and the top errors first.</li>
            <li>One alert rule per project in this build, with a firing history in the app.</li>
            <li>Common secret shapes are scrubbed from log lines before we store them.</li>
            <li>Plain pricing by data kept, with a free starting plan.</li>
          </ul>
        </main>
      )}

      {view === 'demo' && (
        <main>
          <h1>Demo workspace</h1>
          <p>Sample data for a fictional shop app. Services: web, api, jobs and mail. This project is read only.</p>

          <div className="filters" role="search">
            <label>
              Range{' '}
              <select value={rangeHours} onChange={(e) => setRangeHours(Number(e.target.value))}>
                <option value={1}>Last hour</option>
                <option value={24}>Last 24 hours</option>
                <option value={168}>Last 7 days</option>
              </select>
            </label>
            <label>
              Level{' '}
              <select value={level} onChange={(e) => setLevel(e.target.value as Level | 'all')}>
                <option value="all">All levels</option>
                <option value="debug">debug</option>
                <option value="info">info</option>
                <option value="warn">warn</option>
                <option value="error">error</option>
                <option value="fatal">fatal</option>
              </select>
            </label>
            <label>
              Service{' '}
              <select value={service} onChange={(e) => setService(e.target.value)}>
                <option value="all">All services</option>
                {SERVICES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Text <input value={text} onChange={(e) => setText(e.target.value)} placeholder="timeout" />
            </label>
          </div>

          <Dashboard overview={overview} />

          <h2>Log lines, {results.length} in range</h2>
          {results.length === 0 ? (
            <p>No log lines match these filters. Loosen one filter and try again.</p>
          ) : (
            <table>
              <thead>
                <tr><th>Time</th><th>Level</th><th>Service</th><th>Message</th></tr>
              </thead>
              <tbody>
                {results.slice(0, 50).map((e) => (
                  <tr key={e.id} onClick={() => setSelected(e)} className="clickable">
                    <td>{e.timestamp.replace('T', ' ').slice(0, 19)}</td>
                    <td className={e.level === 'error' || e.level === 'fatal' ? 'level-error' : ''}>{e.level}</td>
                    <td>{e.service}</td>
                    <td>{e.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p>Showing up to 50 lines. Pick a line to see its full detail.</p>

          {selected && (
            <section aria-label="Log detail" className="detail">
              <h3>Log detail</h3>
              <p><strong>Message:</strong> {selected.message}</p>
              <p><strong>Time:</strong> {selected.timestamp}</p>
              <p><strong>Level:</strong> {selected.level} &nbsp; <strong>Service:</strong> {selected.service}</p>
              <pre>{JSON.stringify(selected.fields, null, 2)}</pre>
              <button onClick={() => navigator.clipboard?.writeText(JSON.stringify(selected, null, 2))}>
                Copy detail
              </button>{' '}
              <button onClick={() => setSelected(null)}>Close</button>
            </section>
          )}

          <h2>Saved search</h2>
          <label>
            Name{' '}
            <input value={saveName} onChange={(e) => setSaveName(e.target.value)} />
          </label>{' '}
          <button
            onClick={() =>
              setSavedSearch({
                id: 'saved-1',
                projectId: DEMO_PROJECT_ID,
                name: saveName,
                filters: { rangeHours, level, service, text },
              })
            }
          >
            Save current filters
          </button>{' '}
          <button onClick={runSavedSearch} disabled={!savedSearch}>Run saved search</button>
          {savedSearch && <p>Saved: {savedSearch.name}. One saved search per project in this build.</p>}

          <h2>Alert rule</h2>
          <p>We check the rule on a schedule when the app runs on its backend. Here we run the same check on demand so the result is easy to see.</p>
          <label>
            Fires at <input type="number" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} /> matching events
          </label>{' '}
          <label>
            in <input type="number" value={windowMinutes} onChange={(e) => setWindowMinutes(Number(e.target.value))} /> minutes
          </label>{' '}
          <button onClick={checkAlertRule}>Check rule now</button>
          {ruleNote && <p>{ruleNote}</p>}

          <h3>Alert history</h3>
          {firings.length === 0 ? (
            <p>No firings yet. When a check passes the threshold, the firing is kept here.</p>
          ) : (
            <ul>
              {firings.map((f) => (
                <li key={f.id}>
                  {f.firedAt.replace('T', ' ').slice(0, 16)}: {f.count} matching events in the last{' '}
                  {f.windowMinutes} minutes.
                </li>
              ))}
            </ul>
          )}

          <h2>Send logs to a real project</h2>
          <p>Sign in, create a project, and we show a project key once. Send a batch like this:</p>
          <pre>{'curl -X POST https://example.invalid/v1/logs \\\n  -H "Authorization: Bearer YOUR_PROJECT_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d \'[{"timestamp":"2026-12-24T12:00:00Z","level":"error","service":"api","message":"database write timeout on orders table","fields":{"status":500}}]\''}</pre>
          <p>Keys are stored as a hash with a short prefix for display. We never keep the full key.</p>
        </main>
      )}

      {view === 'pricing' && (
        <main>
          <Pricing eventCount={ALL_EVENTS.length} />
        </main>
      )}

      {view === 'help' && (
        <main>
          <h1>Help</h1>
          <h2>Event shape</h2>
          <table>
            <thead><tr><th>Field</th><th>Notes</th></tr></thead>
            <tbody>
              <tr><td>timestamp</td><td>ISO 8601 time the event happened.</td></tr>
              <tr><td>level</td><td>One of debug, info, warn, error, fatal.</td></tr>
              <tr><td>service</td><td>The part of your app that wrote the line.</td></tr>
              <tr><td>message</td><td>The log line. Up to 8 KB, longer lines are cut and marked.</td></tr>
              <tr><td>fields</td><td>Extra key and value pairs, such as status or durationMs.</td></tr>
            </tbody>
          </table>
          <h2>Limits</h2>
          <ul>
            <li>1 MB per request and 200 events per batch.</li>
            <li>Search runs inside one project and one time range.</li>
            <li>Text search matches on the message text.</li>
            <li>Alert rules check every five minutes on the backend.</li>
          </ul>
          <h2>What the scrubber removes</h2>
          <p>
            Before we store a line, we replace common secret shapes with a fixed marker: bearer
            tokens, private key blocks, common cloud key shapes, and password or token values in
            text or in a URL query. Scrubbing is a safety net, not a promise. Keep real secrets
            out of log lines where you can.
          </p>
          <h2>Demo data</h2>
          <p>The demo workspace uses sample data we wrote for a fictional shop app. It is synthetic. No real customer data is in it.</p>
        </main>
      )}

      <footer>
        <p>LogSift. Log search and triage for small teams.</p>
      </footer>
    </div>
  );
}
