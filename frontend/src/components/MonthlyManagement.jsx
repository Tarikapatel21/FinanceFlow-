
import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  CheckCircle,
  Save,
  RefreshCw
} from 'lucide-react';

import {
  getMonthlyBalance,
  saveMonthlyOpeningBalance
} from '../services/api';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(Number(amount) || 0);
}

function formatMonth(month) {
  if (!month) return '';

  return new Date(`${month}-01T00:00:00`).toLocaleDateString(
    'en-IN',
    { month: 'long', year: 'numeric' }
  );
}

function MonthlyManagement({
  transactions,
  selectedMonth,
  onMonthChange
}) {
  const [monthlyData, setMonthlyData] = useState(null);
  const [openingInput, setOpeningInput] = useState('0');
  const [monthlyHistory, setMonthlyHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Get all months from transactions and include selected month
  const months = useMemo(() => {
    const transactionMonths = transactions
      .map(item => item.date?.slice(0, 7))
      .filter(month => /^\d{4}-\d{2}$/.test(month));

    return [...new Set([...transactionMonths, selectedMonth])]
      .filter(Boolean)
      .sort()
      .reverse();
  }, [transactions, selectedMonth]);

  // Load selected month's balance from backend
  useEffect(() => {
    let active = true;

    async function loadMonthlyData() {
      if (!selectedMonth) return;

      setLoading(true);
      setError('');
      setSuccess('');

      try {
        const data = await getMonthlyBalance(selectedMonth);

        if (!active) return;

        setMonthlyData(data);
        setOpeningInput(String(data.opening_balance));
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load monthly balance.');
          setMonthlyData(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadMonthlyData();

    return () => {
      active = false;
    };
  }, [selectedMonth]);

  // Load monthly history from backend
  useEffect(() => {
    let active = true;

    async function loadHistory() {
      try {
        const history = await Promise.all(
          months.map(async month => {
            try {
              const data = await getMonthlyBalance(month);

              return {
                ...data,
                transactionCount: transactions.filter(
                  item => item.date?.slice(0, 7) === month
                ).length
              };
            } catch {
              return null;
            }
          })
        );

        if (active) {
          setMonthlyHistory(history.filter(Boolean));
        }
      } catch (err) {
        console.error('Unable to load monthly history:', err);
      }
    }

    if (months.length > 0) {
      loadHistory();
    } else {
      setMonthlyHistory([]);
    }

    return () => {
      active = false;
    };
  }, [months, transactions]);

  // Save or update opening balance
  const handleSaveOpeningBalance = async () => {
    const amount = Number(openingInput);

    if (openingInput.trim() === '' || !Number.isFinite(amount) || amount < 0) {
      setError('Please enter a valid non-negative opening balance.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await saveMonthlyOpeningBalance(selectedMonth, amount);

      const updatedData = await getMonthlyBalance(selectedMonth);

      setMonthlyData(updatedData);
      setOpeningInput(String(updatedData.opening_balance));
      setSuccess('Opening balance saved successfully!');

    } catch (err) {
      setError(err.message || 'Unable to save opening balance.');
    } finally {
      setSaving(false);
    }
  };

  const summary = monthlyData || {
    opening_balance: 0,
    previous_closing_balance: null,
    opening_balance_difference: null,
    income: 0,
    total_available_balance: 0,
    expenses: 0,
    money_lent: 0,
    repayments: 0,
    savings: 0,
    closing_balance: 0
  };

  const openingChanged =
    Number(openingInput) !== Number(summary.opening_balance);

  return (
    <div>

      {/* PAGE HEADER */}
      <div className="topbar">
        <div>
          <h4>Monthly Management</h4>
          <p>
            Manage your monthly finances and track your available balance.
          </p>
        </div>
      </div>

      {/* MONTH SELECTOR */}
      <div className="content-card mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">

          <div>
            <h5 className="mb-1">
              <CalendarDays size={19} className="me-2" />
              Monthly Overview
            </h5>

            <p className="text-muted mb-0">
              Select a month to view its financial summary.
            </p>
          </div>

          <select
            className="form-select"
            style={{ maxWidth: '220px' }}
            value={selectedMonth}
            onChange={event => onMonthChange(event.target.value)}
          >
            {months.map(month => (
              <option key={month} value={month}>
                {formatMonth(month)}
              </option>
            ))}
          </select>

        </div>
      </div>

      {/* ERROR AND SUCCESS MESSAGES */}
      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          {success}
        </div>
      )}

      {loading && (
        <div className="alert alert-info">
          <RefreshCw size={16} className="me-2" />
          Loading monthly balance...
        </div>
      )}

      {/* OPENING BALANCE CONFIRMATION */}
      <div className="content-card mb-4">
        <h5>Monthly Opening Balance</h5>

        <p className="text-muted">
          {formatMonth(selectedMonth)} opening balance
        </p>

        <div className="row g-3 align-items-end">

          <div className="col-12 col-md-6">
            <div className="mb-2">
              <small className="text-muted">
                Previous month's closing balance
              </small>

              <h4>
                {summary.previous_closing_balance === null
                  ? 'Not recorded'
                  : formatCurrency(summary.previous_closing_balance)}
              </h4>
            </div>
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label fw-semibold">
              Confirm or enter opening balance
            </label>

            <input
              type="number"
              min="0"
              step="0.01"
              className="form-control mb-2"
              value={openingInput}
              onChange={event => setOpeningInput(event.target.value)}
              disabled={loading || saving}
            />

            <button
              className="btn btn-primary"
              onClick={handleSaveOpeningBalance}
              disabled={loading || saving || !openingChanged}
            >
              <Save size={16} className="me-2" />
              {saving ? 'Saving...' : 'Save Opening Balance'}
            </button>
          </div>

        </div>

        {summary.previous_closing_balance !== null && (
          <div className="mt-3">
            <small className="text-muted">
              Difference from previous month's closing balance:
            </small>

            <h6 className={
              Number(openingInput) - summary.previous_closing_balance < 0
                ? 'text-danger'
                : 'text-success'
            }>
              {formatCurrency(
                Number(openingInput) - summary.previous_closing_balance
              )}
            </h6>
          </div>
        )}

        {!summary.opening_balance_saved && (
          <small className="text-muted d-block mt-2">
            This is a suggested opening balance. Save it to confirm it for this month.
          </small>
        )}
      </div>

      {/* THREE IMPORTANT BALANCES */}
      <div className="row g-3 mb-4">

        <div className="col-12 col-md-4">
          <div className="stat-card">
            <div className="stat-top">
              <span>Previous Balance</span>
              <Wallet />
            </div>

            <h3>
              {formatCurrency(summary.opening_balance)}
            </h3>

            <small className="text-muted">
              Previous month's closing balance
            </small>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="stat-card">
            <div className="stat-top">
              <span>Total Available Balance</span>
              <TrendingUp className="positive" />
            </div>

            <h3 className="positive">
              {formatCurrency(summary.total_available_balance)}
            </h3>

            <small className="text-muted">
              Opening balance + income
            </small>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="stat-card">
            <div className="stat-top">
              <span>Remaining Balance</span>
              <CheckCircle className="positive" />
            </div>

            <h3 className="positive">
              {formatCurrency(summary.closing_balance)}
            </h3>

            <small className="text-muted">
              After deductions and repayments
            </small>
          </div>
        </div>

      </div>

      {/* MONTHLY DETAILS */}
      <div className="row g-3 mb-4">

        <div className="col-12 col-md-6 col-xl-3">
          <div className="stat-card">
            <div className="stat-top">
              <span>Income</span>
              <TrendingUp className="positive" />
            </div>
            <h4>{formatCurrency(summary.income)}</h4>
          </div>
        </div>

        <div className="col-12 col-md-6 col-xl-3">
          <div className="stat-card">
            <div className="stat-top">
              <span>Expenses</span>
              <TrendingDown className="negative" />
            </div>
            <h4>{formatCurrency(summary.expenses)}</h4>
          </div>
        </div>

        <div className="col-12 col-md-6 col-xl-3">
          <div className="stat-card">
            <div className="stat-top">
              <span>Money Lent</span>
              <Wallet />
            </div>
            <h4>{formatCurrency(summary.money_lent)}</h4>
          </div>
        </div>

        <div className="col-12 col-md-6 col-xl-3">
          <div className="stat-card">
            <div className="stat-top">
              <span>Savings</span>
              <PiggyBank />
            </div>
            <h4>{formatCurrency(summary.savings)}</h4>
          </div>
        </div>

      </div>

      {/* MONTHLY CASH CALCULATION */}
      <div className="content-card mb-4">

        <h5>Monthly Cash Calculation</h5>

        <p className="text-muted">
          {formatMonth(selectedMonth)} financial breakdown
        </p>

        <div className="summary-row">
          <span>Opening Balance</span>
          <strong>{formatCurrency(summary.opening_balance)}</strong>
        </div>

        <div className="summary-row">
          <span>+ Income</span>
          <strong className="positive">
            {formatCurrency(summary.income)}
          </strong>
        </div>

        <div className="summary-row">
          <strong>Total Available Before Deductions</strong>
          <strong className="positive">
            {formatCurrency(summary.total_available_balance)}
          </strong>
        </div>

        <hr />

        <div className="summary-row">
          <span>- Expenses</span>
          <strong className="negative">
            {formatCurrency(summary.expenses)}
          </strong>
        </div>

        <div className="summary-row">
          <span>- Money Lent</span>
          <strong className="negative">
            {formatCurrency(summary.money_lent)}
          </strong>
        </div>

        <div className="summary-row">
          <span>+ Loan Repayments</span>
          <strong className="positive">
            {formatCurrency(summary.repayments)}
          </strong>
        </div>

        <div className="summary-row">
          <span>- Savings Contributions</span>
          <strong className="negative">
            {formatCurrency(summary.savings)}
          </strong>
        </div>

        <hr />

        <div className="summary-row">
          <strong>Remaining Balance</strong>
          <strong className="positive">
            {formatCurrency(summary.closing_balance)}
          </strong>
        </div>

      </div>

      {/* MONTHLY HISTORY */}
      <div className="content-card">

        <div className="card-heading">
          <div>
            <h5>Monthly History</h5>
            <p>Previous monthly financial records</p>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table align-middle">

            <thead>
              <tr>
                <th>Month</th>
                <th>Opening Balance</th>
                <th>Income</th>
                <th>Expenses</th>
                <th>Closing Balance</th>
                <th>Transactions</th>
              </tr>
            </thead>

            <tbody>
              {monthlyHistory.map(item => (
                <tr
                  key={item.month}
                  onClick={() => onMonthChange(item.month)}
                  style={{ cursor: 'pointer' }}
                >
                  <td>
                    <strong>{formatMonth(item.month)}</strong>
                  </td>

                  <td>{formatCurrency(item.opening_balance)}</td>

                  <td className="positive">
                    {formatCurrency(item.income)}
                  </td>

                  <td className="negative">
                    {formatCurrency(item.expenses)}
                  </td>

                  <td className="fw-bold">
                    {formatCurrency(item.closing_balance)}
                  </td>

                  <td>{item.transactionCount}</td>
                </tr>
              ))}

              {monthlyHistory.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center py-4">
                    No monthly records available.
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>

      </div>

    </div>
  );
}

export default MonthlyManagement;
