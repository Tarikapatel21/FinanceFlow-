
import { useMemo, useState } from 'react';
import {
  Search,
  Filter,
  Pencil,
  Trash2
} from 'lucide-react';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(amount);
}

function TransactionsPage({ transactions, onEdit, onDelete }) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');

  const categories = [
    ...new Set(transactions.map((item) => item.category))
  ];

  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.category.toLowerCase().includes(search.toLowerCase());

      const matchesType =
        typeFilter === 'all' || item.type === typeFilter;

      const matchesCategory =
        categoryFilter === 'all' ||
        item.category === categoryFilter;

      const matchesMonth =
        monthFilter === 'all' ||
        item.date.slice(0, 7) === monthFilter;

      return (
        matchesSearch &&
        matchesType &&
        matchesCategory &&
        matchesMonth
      );
    });
  }, [transactions, search, typeFilter, categoryFilter, monthFilter]);

  const months = [
    ...new Set(transactions.map((item) => item.date.slice(0, 7)))
  ].sort().reverse();

  function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  function getSign(type) {
    return ['income', 'repayment'].includes(type) ? '+' : '-';
  }

  function getColor(type) {
    return ['income', 'repayment'].includes(type)
      ? 'positive'
      : type === 'expense'
        ? 'negative'
        : '';
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <h4>Transactions</h4>
          <p>Manage and review your financial activities.</p>
        </div>
      </div>

      <div className="content-card mb-4">
        <div className="d-flex align-items-center gap-2 mb-3">
          <Filter size={18} />
          <strong>Search and Filters</strong>
        </div>

        <div className="row g-3">
          <div className="col-12 col-md-6 col-xl-3">
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={17} />
              </span>
              <input
                className="form-control"
                placeholder="Search transactions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="col-12 col-md-6 col-xl-3">
            <select
              className="form-select"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="all">All transaction types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="loan">Money Lent</option>
              <option value="repayment">Loan Repayment</option>
              <option value="savings">Savings Contribution</option>
            </select>
          </div>

          <div className="col-12 col-md-6 col-xl-3">
            <select
              className="form-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-6 col-xl-3">
            <select
              className="form-select"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
            >
              <option value="all">All months</option>
              {months.map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="content-card transactions-card">
        <div className="card-heading">
          <div>
            <h5>All Transactions</h5>
            <p>
              Showing {filteredTransactions.length} of {transactions.length} records
            </p>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>Transaction</th>
                <th>Category</th>
                <th>Type</th>
                <th>Date</th>
                <th className="text-end">Amount</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                  </td>

                  <td>
                    <span className="category-badge">
                      {item.category}
                    </span>
                  </td>

                  <td>{item.type}</td>

                  <td>{formatDate(item.date)}</td>

                  <td className={`text-end fw-semibold ${getColor(item.type)}`}>
                    {getSign(item.type)}{formatCurrency(item.amount)}
                  </td>

                  <td className="text-end">
                    <button
                      className="btn btn-sm btn-light me-2"
                      title="Edit"
                      onClick={() => onEdit(item)}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      className="btn btn-sm btn-light text-danger"
                      title="Delete"
                      onClick={() => {
                        if (window.confirm(
                          `Delete transaction "${item.name}"?`
                        )) {
                          onDelete(item.id);
                        }
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}

              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center py-4">
                    No matching transactions found.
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

export default TransactionsPage;
