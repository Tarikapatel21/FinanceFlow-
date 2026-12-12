import { useEffect, useState } from 'react';

function BackendStatus() {
  const [status, setStatus] = useState('Connecting...');

  useEffect(() => {
    fetch('http://127.0.0.1:8000/api/health')
      .then(response => {
        if (!response.ok) {
          throw new Error('Backend error');
        }
        return response.json();
      })
      .then(data => setStatus(data.status))
      .catch(() => setStatus('Backend connection failed'));
  }, []);

  return (
    <div className="backend-status">
      {status}
    </div>
  );
}

export default BackendStatus;