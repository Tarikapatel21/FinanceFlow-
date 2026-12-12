import { useCallback, useEffect, useState } from 'react';
import { PiggyBank, Plus, Target, Wallet, Trash2 } from 'lucide-react';
import {
  addSavingsGoal,
  contributeToSavingsGoal,
  deleteSavingsGoal,
  getSavingsGoals
} from '../services/api';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 2
  }).format(amount);
}

function SavingsGoalsPage({ onGoalsChanged }) {
  const [goals, setGoals] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [contributions, setContributions] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadGoals = useCallback(async () => {
    try {
      setError('');
      setGoals(await getSavingsGoals());
    } catch (err) {
      setError(err.message || 'Unable to load savings goals.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadGoals(); }, [loadGoals]);

  const totalTarget = goals.reduce((sum, goal) => sum + Number(goal.target_amount), 0);
  const totalSaved = goals.reduce((sum, goal) => sum + Number(goal.saved_amount), 0);
  const completedGoals = goals.filter(goal => Number(goal.saved_amount) >= Number(goal.target_amount)).length;

  async function addGoal(event) {
    event.preventDefault();
    const amount = Number(target);
    if (!name.trim() || !Number.isFinite(amount) || amount <= 0) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await addSavingsGoal({ name: name.trim(), target_amount: amount });
      setName('');
      setTarget('');
      setShowForm(false);
      setSuccess('Savings goal created.');
      await loadGoals();
    } catch (err) {
      setError(err.message || 'Unable to save the goal.');
    } finally {
      setBusy(false);
    }
  }

  async function contribute(goal) {
    const amount = Number(contributions[goal.id]);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a contribution amount greater than zero.');
      return;
    }
    const remaining = Number(goal.target_amount) - Number(goal.saved_amount);
    if (amount > remaining) {
      setError(`You can contribute at most ${formatCurrency(remaining)} to "${goal.name}".`);
      return;
    }
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await contributeToSavingsGoal(goal.id, amount);
      setContributions(current => ({ ...current, [goal.id]: '' }));
      setSuccess(`Added ${formatCurrency(amount)} to "${goal.name}".`);
      await loadGoals();
      // refresh dashboard/transactions, since a savings transaction was created
      if (onGoalsChanged) await onGoalsChanged();
    } catch (err) {
      setError(err.message || 'Unable to add the contribution.');
    } finally {
      setBusy(false);
    }
  }

  async function removeGoal(id) {
    if (!window.confirm('Delete this savings goal? Past savings transactions are kept.')) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await deleteSavingsGoal(id);
      setSuccess('Savings goal deleted.');
      await loadGoals();
    } catch (err) {
      setError(err.message || 'Unable to delete the goal.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <header className="topbar">
        <div><h4>Savings Goals</h4><p>Plan your savings and track your financial goals.</p></div>
        <button className="add-button" type="button" onClick={() => setShowForm(!showForm)}>
          <Plus size={18} /> Add Goal
        </button>
      </header>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {success && !error && <div className="alert alert-success" role="status">{success}</div>}

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4"><div className="stat-card"><div className="stat-top"><span>Total Target</span><div className="stat-icon purple"><Target size={21} /></div></div><h3>{formatCurrency(totalTarget)}</h3><small className="text-muted">Across all goals</small></div></div>
        <div className="col-12 col-md-4"><div className="stat-card"><div className="stat-top"><span>Total Saved</span><div className="stat-icon green"><Wallet size={21} /></div></div><h3>{formatCurrency(totalSaved)}</h3><small className="positive">Amount accumulated</small></div></div>
        <div className="col-12 col-md-4"><div className="stat-card"><div className="stat-top"><span>Completed Goals</span><div className="stat-icon blue"><PiggyBank size={21} /></div></div><h3>{completedGoals} / {goals.length}</h3><small className="text-muted">Goals achieved</small></div></div>
      </div>

      {showForm && <div className="content-card mb-4"><h5>Create a Savings Goal</h5><form onSubmit={addGoal}><div className="row g-3 mt-1">
        <div className="col-12 col-md-6"><label className="form-label" htmlFor="goal-name">Goal Name</label><input id="goal-name" className="form-control" value={name} onChange={event => setName(event.target.value)} required maxLength="100" /></div>
        <div className="col-12 col-md-4"><label className="form-label" htmlFor="goal-target">Target Amount (₹)</label><input id="goal-target" className="form-control" type="number" min="0.01" step="0.01" value={target} onChange={event => setTarget(event.target.value)} required /></div>
        <div className="col-12 col-md-2 d-flex align-items-end"><button className="add-button w-100" type="submit" disabled={busy}>Save Goal</button></div>
      </div></form></div>}

      <div className="content-card"><div className="card-heading"><div><h5>My Savings Goals</h5><p>Monitor your progress towards each target.</p></div></div>
        {loading ? <p className="text-muted">Loading savings goals...</p> : <div className="row g-3">
          {goals.map(goal => {
            const targetAmount = Number(goal.target_amount);
            const savedAmount = Number(goal.saved_amount);
            const percentage = Math.min((savedAmount / targetAmount) * 100, 100);
            const remaining = Math.max(targetAmount - savedAmount, 0);
            return <div className="col-12 col-md-6" key={goal.id}><div className="goal-card">
              <div className="d-flex justify-content-between align-items-start"><div className="d-flex gap-3 align-items-center"><div className="stat-icon green"><PiggyBank size={22} /></div><div><h6 className="mb-1">{goal.name}</h6><small className="text-muted">Savings target</small></div></div>
                <button className="icon-button" type="button" title="Delete goal" aria-label={`Delete ${goal.name}`} onClick={() => removeGoal(goal.id)} disabled={busy}><Trash2 size={17} /></button></div>
              <div className="d-flex justify-content-between mt-4"><span className="text-muted">Saved</span><strong>{formatCurrency(savedAmount)}</strong></div>
              <div className="d-flex align-items-center gap-3 mt-3"><div className="ring" role="progressbar" aria-valuenow={Math.round(percentage)} aria-valuemin="0" aria-valuemax="100"><svg width="96" height="96" viewBox="0 0 96 96"><circle className="bg" cx="48" cy="48" r="41" /><circle className="fg" cx="48" cy="48" r="41" strokeDasharray={257.6} strokeDashoffset={257.6 * (1 - percentage / 100)} /></svg><b>{Math.round(percentage)}%</b></div><div className="flex-grow-1 text-muted small">{remaining === 0 ? 'Target reached' : `${formatCurrency(remaining)} to go`}</div></div>
              <div className="d-flex justify-content-between mt-2"><small className="positive">{percentage.toFixed(1)}% completed</small><small className="text-muted">Target: {formatCurrency(targetAmount)}</small></div>
              <div className="summary-row mt-3"><span>{remaining === 0 ? 'Goal completed!' : 'Remaining'}</span><strong className={remaining === 0 ? 'positive' : ''}>{formatCurrency(remaining)}</strong></div>
              {remaining > 0 && <div className="input-group mt-3"><input className="form-control" type="number" min="0.01" step="0.01" aria-label={`Contribution to ${goal.name}`} placeholder="Contribution amount" value={contributions[goal.id] || ''} onChange={event => setContributions(current => ({ ...current, [goal.id]: event.target.value }))} /><button className="add-button" type="button" disabled={busy} onClick={() => contribute(goal)}>Add</button></div>}
            </div></div>;
          })}
          {!goals.length && <div className="col-12 text-center py-5"><PiggyBank size={40} className="text-muted mb-3" /><h5>{error ? 'Savings goals unavailable' : 'No savings goals yet'}</h5><p className="text-muted">Create your first goal to start planning your savings.</p></div>}
        </div>}
      </div>
    </div>
  );
}

export default SavingsGoalsPage;
