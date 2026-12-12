
import { useState } from 'react';
import { X } from 'lucide-react';

const initialForm = {
  type: 'expense',
  amount: '',
  category: '',
  description: '',
  date: new Date().toISOString().slice(0, 10)
};

const categories = {
  income: [
    'Salary',
    'Pending Salary',
    'Bonus',
    'Incentive',
    'Freelance',
    'Business',
    'Other Income'
  ],
  expense: [
    'Food',
    'Travel',
    'Shopping',
    'Bills',
    'Education',
    'Health',
    'Other'
  ],
  loan: [
    'Personal Loan',
    'Other'
  ],
  repayment: [
    'Loan Repayment'
  ],
  savings: [
    'Emergency Fund',
    'Personal Savings',
    'Other Goal'
  ]
};

function TransactionModal({ onClose, onSave, initialTransaction }) {

  // Load existing transaction when editing
  const [form, setForm] = useState(() =>
    initialTransaction
      ? {
          type: initialTransaction.type,
          amount: String(initialTransaction.amount),
          category: initialTransaction.category,
          description:
            initialTransaction.description || initialTransaction.name,
          date: initialTransaction.date
        }
      : initialForm
  );

  const [error, setError] = useState('');

  // Handle transaction type change
  function handleTypeChange(type) {
    setForm({
      ...form,
      type,
      category: ''
    });

    setError('');
  }

  // Save transaction
  function handleSubmit(event) {
    event.preventDefault();

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Please enter an amount greater than zero.');
      return;
    }

    if (!form.category || !form.date) {
      setError('Please select a category and date.');
      return;
    }

    onSave({
      ...form,
      amount,
      description: form.description.trim() || form.category
    });
  }

  return (
    <div
      className="transaction-overlay"
      onClick={onClose}
    >
      <div
        className="transaction-modal"
        onClick={(event) => event.stopPropagation()}
      >

        {/* MODAL HEADER */}
        <div className="modal-heading">
          <div>
            <h4>
              {initialTransaction
                ? 'Edit Transaction'
                : 'Add Transaction'}
            </h4>

            <p>Record your financial activity</p>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* TRANSACTION FORM */}
        <form onSubmit={handleSubmit}>

          <label className="form-label">
            Transaction Type
          </label>

          <select
            className="form-select mb-3"
            value={form.type}
            onChange={(event) =>
              handleTypeChange(event.target.value)
            }
          >
            <option value="income">Income</option>
            <option value="expense">Expense</option>
            <option value="loan">Money Lent</option>
            <option value="repayment">Loan Repayment Received</option>
            <option value="savings">Savings Contribution</option>
          </select>

          <label className="form-label">
            Amount (₹)
          </label>

          <input
            type="number"
            className="form-control mb-3"
            placeholder="Enter amount"
            min="0.01"
            step="0.01"
            value={form.amount}
            onChange={(event) =>
              setForm({
                ...form,
                amount: event.target.value
              })
            }
            required
          />

          <label className="form-label">
            Category
          </label>

          <select
            className="form-select mb-3"
            value={form.category}
            onChange={(event) =>
              setForm({
                ...form,
                category: event.target.value
              })
            }
            required
          >
            <option value="">Select category</option>

            {categories[form.type].map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <label className="form-label">
            Description
          </label>

          <input
            type="text"
            className="form-control mb-3"
            placeholder="Transaction description"
            value={form.description}
            onChange={(event) =>
              setForm({
                ...form,
                description: event.target.value
              })
            }
          />

          <label className="form-label">
            Date
          </label>

          <input
            type="date"
            className="form-control mb-3"
            value={form.date}
            onChange={(event) =>
              setForm({
                ...form,
                date: event.target.value
              })
            }
            required
          />

          {error && (
            <div className="alert alert-danger py-2">
              {error}
            </div>
          )}

          {/* BUTTONS */}
          <div className="modal-actions">

            <button
              type="button"
              className="cancel-button"
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="save-button"
            >
              {initialTransaction
                ? 'Update Transaction'
                : 'Save Transaction'}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}

export default TransactionModal;
