import type { Overview } from '../lib/search';

export function Dashboard({ overview }: { overview: Overview }) {
  const maxHour = Math.max(1, ...overview.perHour.map((h) => h.count));
  return (
    <section aria-label="Overview dashboard">
      <h2>Overview</h2>
      <div className="cards">
        <div className="card">
          <span className="card-number">{overview.total}</span>
          <span>events in range</span>
        </div>
        <div className="card">
          <span className="card-number">{overview.errorRate}%</span>
          <span>error rate, {overview.errorCount} error and fatal events</span>
        </div>
      </div>

      <h3>Events per hour</h3>
      <div className="bars" role="img" aria-label="Bar chart of events per hour">
        {overview.perHour.slice(-24).map((h) => (
          <div key={h.hour} className="bar-wrap" title={h.hour + ': ' + h.count}>
            <div className="bar" style={{ height: Math.max(4, (h.count / maxHour) * 90) + 'px' }} />
            <span className="bar-label">{h.hour.slice(11)}</span>
          </div>
        ))}
      </div>

      <h3>Top error messages</h3>
      {overview.topErrors.length === 0 ? (
        <p>No errors in this range.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Message</th><th>Count</th><th>First seen</th><th>Last seen</th></tr>
          </thead>
          <tbody>
            {overview.topErrors.map((row) => (
              <tr key={row.message}>
                <td>{row.message}</td><td>{row.count}</td>
                <td>{row.firstSeen.replace('T', ' ').slice(0, 16)}</td>
                <td>{row.lastSeen.replace('T', ' ').slice(0, 16)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3>Events by service</h3>
      <ul>
        {overview.byService.map((row) => (
          <li key={row.service}>{row.service}: {row.count}</li>
        ))}
      </ul>
    </section>
  );
}
