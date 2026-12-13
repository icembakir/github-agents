import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = { name: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => { setTeams(data.teams); setStatus('ready'); })
      .catch((caught: Error) => { setError(caught.message); setStatus('error'); });
  }, []);

  return <section className="card h-100"><div className="card-body"><h2 className="h4">Teams</h2>
    {status === 'loading' && <p role="status">Loading teams...</p>}
    {status === 'error' && <p role="alert">Unable to load teams: {error}</p>}
    {status === 'ready' && teams.length === 0 && <p>No teams found.</p>}
    {status === 'ready' && <ul>{teams.map((team, index) => <li key={index}>{team.name} ({team.members.length} members)</li>)}</ul>}
  </div></section>;
}
