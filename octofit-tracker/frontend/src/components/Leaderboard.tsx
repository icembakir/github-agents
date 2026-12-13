import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Ranking[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => { setLeaderboard(data.leaderboard); setStatus('ready'); })
      .catch((caught: Error) => { setError(caught.message); setStatus('error'); });
  }, []);

  return <section className="card h-100"><div className="card-body"><h2 className="h4">Leaderboard</h2>
    {status === 'loading' && <p role="status">Loading leaderboard...</p>}
    {status === 'error' && <p role="alert">Unable to load leaderboard: {error}</p>}
    {status === 'ready' && leaderboard.length === 0 && <p>No leaderboard rankings found.</p>}
    {status === 'ready' && <ol>{leaderboard.map((entry) => <li key={entry.teamName}>{entry.teamName}: {entry.totalPoints} points</li>)}</ol>}
  </div></section>;
}
