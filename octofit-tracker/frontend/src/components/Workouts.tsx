import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Workout = { title: string; reason: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona@example.com')
      .then((data) => { setSuggestions(data.suggestions); setStatus('ready'); })
      .catch((caught: Error) => { setError(caught.message); setStatus('error'); });
  }, []);

  return <section className="card h-100"><div className="card-body"><h2 className="h4">Workout suggestions</h2>
    {status === 'loading' && <p role="status">Loading workout suggestions...</p>}
    {status === 'error' && <p role="alert">Unable to load workout suggestions: {error}</p>}
    {status === 'ready' && suggestions.length === 0 && <p>No workout suggestions found.</p>}
    {status === 'ready' && <ul>{suggestions.map((workout, index) => <li key={index}><strong>{workout.title}</strong>: {workout.reason}</li>)}</ul>}
  </div></section>;
}
