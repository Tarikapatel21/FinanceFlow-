
import {
  HandCoins,
  Wallet,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight
} from 'lucide-react';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(amount);
}

function LoansRepaymentsPage({ transactions, onNavigateTransactions }) {
  const loans = transactions.filter(item => item.type === 'loan');

  const repayments = transactions.filter(
    item => item.type === 'repayment'
  );

  const totalLent = loans.reduce(
    (total, item) => total + Number(item.amount), 0
  );

  const totalRepaid = repayments.reduce(
    (total, item) => total + Number(item.amount), 0
  );

  const outstanding = totalLent - totalRepaid;

  const records = [...loans, ...repayments].sort(
    (a, b) => b.date.localeCompare(a.date)
  );

  return (
    <div>
      {/* HEADER */}
      <header className="topbar">
        <div>
          <h4>Loans & Repayments</h4>
          <p>Track money you have lent and repayments received.</p>
        </div>

        <button
          className="add-button"
          onClick={onNavigateTransactions}
        >
          Manage Transactions
        </button>
      </header>

      {/* SUMMARY CARDS */}
      <div className="row g-3 mb-4">

        <div className="col-12 col-md-4">
          <div className="stat-card">
            <div className="stat-top">
              <span>Total Money Lent</span>
              <div className="stat-icon purple">
                <HandCoins size={21} />
              </div>
            </div>
            <h3>{formatCurrency(totalLent)}</h3>
            <small className="text-muted">Total loan amount given</small>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="stat-card">
            <div className="stat-top">
              <span>Total Repaid</span>
              <div className="stat-icon green">
                <TrendingUp size={21} />
              </div>
            </div>
            <h3>{formatCurrency(totalRepaid)}</h3>
            <small className="positive">Money received back</small>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="stat-card">
            <div className="stat-top">
              <span>Outstanding Amount</span>
              <div className="stat-icon red">
                <Wallet size={21} />
              </div>
            </div>
            <h3>{formatCurrency(outstanding)}</h3>
            <small className="text-muted">Lent minus repayments</small>
          </div>
        </div>

      </div>

      {/* FINANCIAL EXPLANATION */}
      <div className="content-card mb-4">
        <h5>Loan Summary</h5>
        <p className="text-muted">
          Your overall lending and repayment position.
        </p>

        <div className="summary-row">
          <span>
            <ArrowUpRight size={16} className="me-2" />
            Total Money Lent
          </span>
          <strong>{formatCurrency(totalLent)}</strong>
        </div>

        <div className="summary-row">
          <span>
            <ArrowDownLeft size={16} className="me-2" />
            Total Repayments Received
          </span>
          <strong className="positive">
            {formatCurrency(totalRepaid)}
          </strong>
        </div>

        <div className="summary-row">
          <strong>Outstanding Amount</strong>
          <strong className={outstanding > 0 ? 'negative' : 'positive'}>
            {formatCurrency(outstanding)}
          </strong>
        </div>

        {outstanding < 0 && (
          <p className="text-danger mt-2 mb-0">
            Warning: repayments exceed the total amount lent.
            Please check your transaction records.
          </p>
        )}
      </div>

      {/* TRANSACTION HISTORY */}
      <div className="content-card">
        <div className="card-heading">
          <div>
            <h5>Loan Activity</h5>
            <p>History of loans and repayments</p>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>Description</th>
                <th>Category</th>
                <th>Date</th>
                <th>Type</th>
                <th className="text-end">Amount</th>
              </tr>
            </thead>

            <tbody>
              {records.map(item => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name || item.description}</strong>
                  </td>
                  <td>{item.category}</td>
                  <td>
                    {new Date(`${item.date}T00:00:00`).toLocaleDateString(
                      'en-IN'
                    )}
                  </td>
                  <td>
                    <span className="category-badge">
                      {item.type === 'loan' ? 'Money Lent' : 'Repayment'}
                    </span>
                  </td>
                  <td className={`text-end fw-semibold ${
                    item.type === 'repayment' ? 'positive' : 'negative'
                  }`}>
                    {item.type === 'loan' ? '-' : '+'}
                    {formatCurrency(Number(item.amount))}
                  </td>
                </tr>
              ))}

              {records.length === 0 && (
                <tr>
                  <td colSpan="5" className="text-center py-4">
                    No loan or repayment records found.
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

export default LoansRepaymentsPage;
