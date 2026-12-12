
import { useEffect, useMemo, useState } from 'react';

import {
  LayoutDashboard,
  ArrowLeftRight,
  CalendarDays,
  HandCoins,
  PiggyBank,
  ChartNoAxesCombined,
  Settings,
  Bell,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  TrendingUp,
  Sun,
  Moon
} from 'lucide-react';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

import TransactionModal from './components/TransactionModal';
import TransactionsPage from './components/TransactionsPage';
import MonthlyManagement from './components/MonthlyManagement';
import LoansRepaymentsPage from './components/LoansRepaymentsPage';
import SavingsGoalsPage from './components/SavingsGoalsPage';
import ReportsAnalyticsPage from './components/ReportsAnalyticsPage';
import AuthPage from './components/AuthPage';
import CountUp from './components/CountUp';
import CommandPalette from './components/CommandPalette';

import {
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  getCurrentUser,
  getMonthlyBalance,
  getToken,
  removeToken,
  UNAUTHORIZED_EVENT
} from './services/api';

// SIDEBAR MENU
const menuItems = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Transactions', icon: ArrowLeftRight },
  { name: 'Monthly Management', icon: CalendarDays },
  { name: 'Loans & Repayments', icon: HandCoins },
  { name: 'Savings Goals', icon: PiggyBank },
  { name: 'Reports & Analytics', icon: ChartNoAxesCombined }
];

// CURRENCY FORMAT
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(amount);
}

// MONTH FORMAT
function formatMonth(month) {
  return new Date(`${month}-01T00:00:00`).toLocaleDateString(
    'en-IN',
    {
      month: 'long',
      year: 'numeric'
    }
  );
}

// MAIN APP
function App() {

  // TRANSACTION DATA
  const [transactions, setTransactions] = useState([]);

  // AUTHENTICATION
const [currentUser, setCurrentUser] = useState(null);
const [authChecking, setAuthChecking] = useState(true);
const [authNotice, setAuthNotice] = useState('');

  // LOADING AND ERROR STATES
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  // NAVIGATION
  const [activePage, setActivePage] = useState('Dashboard');

  // SELECTED MONTH
  const [selectedMonth, setSelectedMonth] = useState(
    () => new Date().toISOString().slice(0, 7)
  );

  // MONTHLY BALANCE FROM BACKEND
const [monthlyBalance, setMonthlyBalance] = useState(null);
const [monthlyBalanceLoading, setMonthlyBalanceLoading] = useState(false);
const [monthlyBalanceError, setMonthlyBalanceError] = useState('');

  // UI PREFERENCES
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('financeflow_theme') || 'dark'; }
    catch { return 'dark'; }
  });
  const [collapsed, setCollapsed] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [series, setSeries] = useState({ income: true, expenses: true });

  // MODAL STATES
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  // LOAD TRANSACTIONS FROM SQLITE

async function loadTransactions({ keepMonth = false } = {}) {
  try {
    setApiError('');

    const data = await getTransactions();

    setTransactions(data);

    // Find valid transaction months
    const validMonths = data
      .filter(item =>
        item.date &&
        /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
        !Number.isNaN(
          new Date(`${item.date}T00:00:00`).getTime()
        )
      )
      .map(item => item.date.slice(0, 7))
      .sort()
      .reverse();

    if (keepMonth) {
      // keep the month the user is currently viewing
    } else if (validMonths.length > 0) {
      setSelectedMonth(validMonths[0]);
    } else {
      setSelectedMonth(
        new Date().toISOString().slice(0, 7)
      );
    }

  } catch (error) {
    console.error('Unable to load transactions:', error);
    setApiError(
      error.message || 'Unable to connect to the backend.'
    );
  } finally {
    setLoading(false);
  }
}

 // CHECK LOGIN SESSION WHEN APP OPENS
useEffect(() => {
  async function checkLoginSession() {
    try {
      if (!getToken()) {
        return;
      }

      const user = await getCurrentUser();

      setCurrentUser(user);
      await loadTransactions();

    } catch (error) {
      console.error("Session verification failed:", error);

      // Only drop the token when the server says it is invalid.
      // A network error must not log the user out.
      if (error.status === 401) {
        removeToken();
        setCurrentUser(null);
      } else {
        setApiError(error.message || 'Unable to reach the backend.');
      }

    } finally {
      setLoading(false);
      setAuthChecking(false);
    }
  }

  checkLoginSession();
}, []);

// LOG OUT AUTOMATICALLY WHEN THE SERVER REJECTS THE TOKEN
useEffect(() => {
  function handleUnauthorized() {
    setCurrentUser(null);
    setTransactions([]);
    setMonthlyBalance(null);
    setActivePage('Dashboard');
    setApiError('');
    setLoading(false);
    setAuthNotice('Your session has expired. Please sign in again.');
  }

  window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);

  return () => {
    window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  };
}, []);
  
// AVAILABLE MONTHS
const availableMonths = useMemo(() => {
  const months = [
    ...new Set(
      transactions
        .filter(item =>
          item.date &&
          /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
          !Number.isNaN(
            new Date(`${item.date}T00:00:00`).getTime()
          )
        )
        .map(item => item.date.slice(0, 7))
    )
  ].sort().reverse();

  // Keep selected month available
  if (selectedMonth && !months.includes(selectedMonth)) {
    months.push(selectedMonth);
    months.sort().reverse();
  }

  return months;
}, [transactions, selectedMonth]);
   
// LOAD MONTHLY BALANCE FROM BACKEND
useEffect(() => {
  let isActive = true;

  async function loadMonthlyBalance() {
    if (!currentUser || !selectedMonth) return;

    setMonthlyBalanceLoading(true);
    setMonthlyBalanceError('');

    try {
      const data = await getMonthlyBalance(selectedMonth);

      if (isActive) {
        setMonthlyBalance(data);
      }
    } catch (error) {
      if (isActive) {
        setMonthlyBalanceError(
          error.message || 'Unable to load monthly balance.'
        );
        setMonthlyBalance(null);
      }
    } finally {
      if (isActive) {
        setMonthlyBalanceLoading(false);
      }
    }
  }

  loadMonthlyBalance();

  return () => {
    isActive = false;
  };
}, [currentUser, selectedMonth, transactions]);
  
  // TRANSACTIONS FOR SELECTED MONTH
  const monthTransactions = useMemo(() => {
    return transactions.filter(
      item => item.date.slice(0, 7) === selectedMonth
    );
  }, [transactions, selectedMonth]);

  // MONTHLY TOTAL INCOME
  const totalIncome = monthTransactions
    .filter(item => item.type === 'income')
    .reduce((total, item) => total + Number(item.amount), 0);

  // MONTHLY TOTAL EXPENSES
  const totalExpenses = monthTransactions
    .filter(item => item.type === 'expense')
    .reduce((total, item) => total + Number(item.amount), 0);

  // MONTHLY MONEY LENT
  const totalLent = monthTransactions
    .filter(item => item.type === 'loan')
    .reduce((total, item) => total + Number(item.amount), 0);

  // MONTHLY LOAN REPAYMENTS
  const totalRepayments = monthTransactions
    .filter(item => item.type === 'repayment')
    .reduce((total, item) => total + Number(item.amount), 0);

  // MONTHLY SAVINGS
  const totalSavings = monthTransactions
    .filter(item => item.type === 'savings')
    .reduce((total, item) => total + Number(item.amount), 0);

  // MONTHLY BALANCE CALCULATIONS
const openingBalance =
  Number(monthlyBalance?.opening_balance) || 0;

const totalAvailableBalance =
  Number(monthlyBalance?.total_available_balance) || 0;

const remainingBalance =
  Number(monthlyBalance?.closing_balance) || 0;

// DYNAMIC CHART DATA
const chartData = useMemo(() => {
  const validMonths = availableMonths
    .filter(month => /^\d{4}-\d{2}$/.test(month))
    .slice()
    .sort();

  return validMonths.map(month => {
    const monthlyItems = transactions.filter(
      item => item.date?.slice(0, 7) === month
    );

    const income = monthlyItems
      .filter(item => item.type === 'income')
      .reduce((total, item) => total + Number(item.amount), 0);

    const expenses = monthlyItems
      .filter(item => item.type === 'expense')
      .reduce((total, item) => total + Number(item.amount), 0);

    return {
      month: new Date(`${month}-01T00:00:00`)
        .toLocaleDateString('en-IN', { month: 'short' }),
      income,
      expenses
    };
  });
}, [transactions, availableMonths]);


  // APPLY THEME
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('financeflow_theme', theme); } catch { /* ignore */ }
  }, [theme]);

  // CTRL / CMD + K OPENS THE COMMAND PALETTE
  useEffect(() => {
    function onKey(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setShowPalette(open => !open);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // CARD SPOTLIGHT FOLLOWS THE CURSOR
  function handleSpotlight(event) {
    const card = event.target.closest?.('.stat-card, .content-card, .goal-card');
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${event.clientX - box.left}px`);
    card.style.setProperty('--my', `${event.clientY - box.top}px`);
  }

  function toggleTheme() {
    setTheme(current => (current === 'dark' ? 'light' : 'dark'));
  }

  // OPEN ADD MODAL
  function handleAddTransaction() {
    setEditingTransaction(null);
    setShowTransactionModal(true);
  }

  // OPEN EDIT MODAL
  function handleEditTransaction(transaction) {
    setEditingTransaction(transaction);
    setShowTransactionModal(true);
  }

  // SAVE OR UPDATE TRANSACTION IN SQLITE

async function handleSaveTransaction(data) {
  try {
    setApiError('');

    // Save or update transaction in the database
    if (editingTransaction) {
      await updateTransaction(editingTransaction.id, data);
    } else {
      await addTransaction(data);
    }

    // Close modal immediately after successful save
    setShowTransactionModal(false);
    setEditingTransaction(null);

    // Select the month of the saved transaction
    setSelectedMonth(data.date.slice(0, 7));

    // Refresh dashboard data
    await loadTransactions({ keepMonth: true });

  } catch (error) {
    console.error('Unable to save transaction:', error);
    setApiError(error.message || 'Unable to save transaction.');
  }
}


  // DELETE TRANSACTION FROM SQLITE
  async function handleDeleteTransaction(id) {
    try {
      setApiError('');

      await deleteTransaction(id);

      // Refresh the latest database records
      await loadTransactions({ keepMonth: true });

    } catch (error) {
      console.error('Unable to delete transaction:', error);
      setApiError(error.message || 'Unable to delete transaction.');
    }
  }

  // TRANSACTION SIGN
  function getTransactionSign(type) {
    return ['income', 'repayment'].includes(type) ? '+' : '-';
  }

  // TRANSACTION COLOR
  function getTransactionClass(type) {
    if (['income', 'repayment'].includes(type)) {
      return 'positive';
    }

    if (type === 'expense') {
      return 'negative';
    }

    return '';
  }

  // FORMAT DATE
  function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }
    );
  }
// HANDLE SUCCESSFUL LOGIN
function handleLoginSuccess(user) {
  setAuthNotice('');
  setApiError('');
  setCurrentUser(user);
  setActivePage('Dashboard');
  setLoading(true);
  loadTransactions();
}

// HANDLE LOGOUT
function handleLogout() {
  removeToken();
  setCurrentUser(null);
  setTransactions([]);
  setMonthlyBalance(null);
  setActivePage('Dashboard');
  setApiError('');
  setAuthNotice('');
  setLoading(false);
}
// WAIT WHILE CHECKING LOGIN SESSION
if (authChecking) {
  return (
    <div className="min-vh-100 d-flex justify-content-center align-items-center">
      <p>Checking your login session...</p>
    </div>
  );
}

// SHOW LOGIN OR REGISTRATION
if (!currentUser) {
  return (
    <>
      <AuthPage onLoginSuccess={handleLoginSuccess} notice={authNotice} />
      <button type="button" className="icon-button theme-toggle" onClick={toggleTheme}
        aria-label="Toggle light and dark theme">
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </>
  );
}

return (
  <div className={`app-layout ${collapsed ? 'collapsed' : ''}`} onMouseMove={handleSpotlight}>

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand" title="Collapse sidebar" onClick={() => setCollapsed(c => !c)}>
          <div className="brand-icon">
            <Wallet size={23} />
          </div>

          <span>FinanceFlow</span>
        </div>

        <p className="menu-label">MAIN MENU</p>

        <nav>
          {menuItems.map(item => {
            const Icon = item.icon;

            return (
              <div
                key={item.name}
                className={`menu-item ${
                  activePage === item.name ? 'active' : ''
                }`}
                onClick={() => setActivePage(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </div>
            );
          })}
        </nav>

        <div className="sidebar-bottom">

          <div
            className={`menu-item ${
              activePage === 'Settings' ? 'active' : ''
            }`}
            onClick={() => setActivePage('Settings')}
          >
            <Settings size={19} />
            <span>Settings</span>
          </div>
<div className="profile">
  <div className="avatar">
    {currentUser.name.charAt(0).toUpperCase()}
  </div>

  <div>
    <strong>{currentUser.name}</strong>
    <small>Personal Finance</small>
  </div>
</div>

<button
  type="button"
  className="btn btn-outline-danger btn-sm w-100 mt-3"
  onClick={handleLogout}
>
  Logout
</button>

        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* API ERROR MESSAGE */}
        {apiError && (
          <div className="alert alert-danger" role="alert">
            {apiError}
            <button
              type="button"
              className="btn btn-sm btn-outline-danger ms-3"
              onClick={() => loadTransactions({ keepMonth: true })}
            >
              Retry
            </button>
          </div>
        )}

        {/* LOADING MESSAGE */}
        {loading && (
          <div className="text-center py-4">
            Loading your transactions...
          </div>
        )}

        {!loading && (
          <>

            {/* DASHBOARD */}
            {activePage === 'Dashboard' && (

              <>

                {/* HEADER */}
                <header className="topbar">

                  <div>
                    <h4>Dashboard</h4>
                    <p>
                      Welcome back! Here's your financial overview.
                    </p>
                  </div>

                  <div className="header-actions">

                    <button
                      className="icon-button"
                      type="button"
                      onClick={() => setShowPalette(true)}
                    >
                      <Search size={19} /> <kbd>Ctrl K</kbd>
                    </button>

                    <button
                      className="icon-button"
                      type="button"
                    >
                      <Bell size={19} />
                    </button>

                    <button
                      className="add-button"
                      type="button"
                      onClick={handleAddTransaction}
                    >
                      <Plus size={18} />
                      Add Transaction
                    </button>

                  </div>
                </header>

                {/* FINANCIAL OVERVIEW */}
                <div className="dashboard-heading">

                  <div>
                    <h5>Financial Overview</h5>
                    <span>
                      Track your money and spending habits.
                    </span>
                  </div>

                  <select
                    className="form-select month-select"
                    value={selectedMonth}
                    onChange={event =>
                      setSelectedMonth(event.target.value)
                    }
                  >
                    {availableMonths.map(month => (
                      <option key={month} value={month}>
                        {formatMonth(month)}
                      </option>
                    ))}
                  </select>

                </div>

                {monthlyBalanceLoading && (
                  <div className="alert alert-info py-2" role="status">
                    Loading monthly balances...
                  </div>
                )}

                {monthlyBalanceError && (
                  <div className="alert alert-warning py-2" role="alert">
                    {monthlyBalanceError}
                  </div>
                )}

                {/* SUMMARY CARDS */}
                <div className="row g-3 mb-4">

                  {/* OPENING BALANCE */}
                  <div className="col-12 col-md-6 col-xl-4">
                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Opening Balance</span>
                        <div className="stat-icon purple">
                          <Wallet size={21} />
                        </div>
                      </div>
                      <h3><CountUp value={openingBalance} format={formatCurrency} /></h3>
                      <small className="text-muted">
                        Confirmed starting balance
                      </small>
                    </div>
                  </div>

                  {/* TOTAL AVAILABLE BALANCE */}
                  <div className="col-12 col-md-6 col-xl-4">
                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Total Available Balance</span>
                        <div className="stat-icon green">
                          <TrendingUp size={21} />
                        </div>
                      </div>
                      <h3 className="positive">
                        <CountUp value={totalAvailableBalance} format={formatCurrency} />
                      </h3>
                      <small className="positive">
                        Before expenses and deductions
                      </small>
                    </div>
                  </div>

                  {/* REMAINING BALANCE */}
                  <div className="col-12 col-md-6 col-xl-4">
                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Remaining Balance</span>
                        <div className="stat-icon blue">
                          <Wallet size={21} />
                        </div>
                      </div>
                      <h3 className="positive">
                        <CountUp value={remainingBalance} format={formatCurrency} />
                      </h3>
                      <small className="text-muted">
                        After all deductions
                      </small>
                    </div>
                  </div>

                  {/* TOTAL INCOME */}
                  <div className="col-12 col-md-6 col-xl-4">
                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Total Income</span>
                        <div className="stat-icon green">
                          <ArrowDownRight size={21} />
                        </div>
                      </div>
                      <h3><CountUp value={totalIncome} format={formatCurrency} /></h3>
                      <small className="positive">
                        Income received this month
                      </small>
                    </div>
                  </div>

                  {/* TOTAL EXPENSES */}
                  <div className="col-12 col-md-6 col-xl-4">
                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Total Expenses</span>
                        <div className="stat-icon red">
                          <ArrowUpRight size={21} />
                        </div>
                      </div>
                      <h3><CountUp value={totalExpenses} format={formatCurrency} /></h3>
                      <small className="negative">
                        Expenses recorded this month
                      </small>
                    </div>
                  </div>

                  {/* TOTAL SAVINGS */}
                  <div className="col-12 col-md-6 col-xl-4">
                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Total Savings</span>
                        <div className="stat-icon blue">
                          <PiggyBank size={21} />
                        </div>
                      </div>
                      <h3><CountUp value={totalSavings} format={formatCurrency} /></h3>
                      <small className="positive">
                        Contributions recorded
                      </small>
                    </div>
                  </div>

                </div>

                {/* CHART AND SUMMARY */}
                <div className="row g-3 mb-4">

                  {/* CHART */}
                  <div className="col-12 col-xl-8">
                    <div className="content-card">

                      <div className="card-heading">
                        <div>
                          <h5>Income vs Expenses</h5>
                          <p>Tap a series to show or hide it</p>
                        </div>
                        <div className="chips">
                          <button type="button" className={`chip inc ${series.income ? 'on' : ''}`}
                            onClick={() => setSeries(c => ({ ...c, income: !c.income }))}>Income</button>
                          <button type="button" className={`chip exp ${series.expenses ? 'on' : ''}`}
                            onClick={() => setSeries(c => ({ ...c, expenses: !c.expenses }))}>Expenses</button>
                        </div>
                      </div>

                      <div className="chart-container">

                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData}>

                            <defs>

                              <linearGradient
                                id="incomeColor"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="5%"
                                  stopColor="#16a36a"
                                  stopOpacity={0.25}
                                />
                                <stop
                                  offset="95%"
                                  stopColor="#16a36a"
                                  stopOpacity={0}
                                />
                              </linearGradient>

                              <linearGradient
                                id="expenseColor"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                              >
                                <stop
                                  offset="5%"
                                  stopColor="#ef6464"
                                  stopOpacity={0.2}
                                />
                                <stop
                                  offset="95%"
                                  stopColor="#ef6464"
                                  stopOpacity={0}
                                />
                              </linearGradient>

                            </defs>

                            <CartesianGrid
                              strokeDasharray="3 3"
                              vertical={false}
                            />

                            <XAxis dataKey="month" />
                            <YAxis />

                            <Tooltip
                              formatter={value =>
                                formatCurrency(value)
                              }
                            />

                            <Area
                              type="monotone"
                              dataKey="income"
                              name="Income"
                              hide={!series.income}
                              stroke="#16a36a"
                              fill="url(#incomeColor)"
                              strokeWidth={2}
                            />

                            <Area
                              type="monotone"
                              dataKey="expenses"
                              name="Expenses"
                              hide={!series.expenses}
                              stroke="#ef6464"
                              fill="url(#expenseColor)"
                              strokeWidth={2}
                            />

                          </AreaChart>
                        </ResponsiveContainer>

                      </div>
                    </div>
                  </div>

                  {/* QUICK SUMMARY */}
                  <div className="col-12 col-xl-4">
                    <div className="content-card quick-card">

                      <h5>Quick Summary</h5>

                      <p className="text-muted">
                        Your financial snapshot
                      </p>

                      <div className="summary-row">
                        <span>Money Lent</span>
                        <strong>{formatCurrency(totalLent)}</strong>
                      </div>

                      <div className="summary-row">
                        <span>Loan Repayments</span>
                        <strong>{formatCurrency(totalRepayments)}</strong>
                      </div>

                      <div className="summary-row">
                        <span>Savings Contributions</span>
                        <strong>{formatCurrency(totalSavings)}</strong>
                      </div>

                      <div className="summary-row">
                        <span>Remaining Balance</span>
                        <strong className="positive">
                          {formatCurrency(remainingBalance)}
                        </strong>
                      </div>

                    </div>
                  </div>

                </div>

                {/* RECENT TRANSACTIONS */}
                <div className="content-card transactions-card">

                  <div className="card-heading">
                    <div>
                      <h5>Recent Transactions</h5>
                      <p>Your latest financial activities</p>
                    </div>

                    <button
                      className="view-button"
                      type="button"
                      onClick={() => setActivePage('Transactions')}
                    >
                      View All
                    </button>
                  </div>

                  <div className="table-responsive">
                    <table className="table align-middle">

                      <thead>
                        <tr>
                          <th>Transaction</th>
                          <th>Category</th>
                          <th>Date</th>
                          <th className="text-end">Amount</th>
                        </tr>
                      </thead>

                      <tbody>

                        {monthTransactions.slice(0, 5).map(item => (
                          <tr key={item.id}>

                            <td>
                              <strong>{item.name}</strong>
                            </td>

                            <td>
                              <span className="category-badge">
                                {item.category}
                              </span>
                            </td>

                            <td>{formatDate(item.date)}</td>

                            <td
                              className={`text-end fw-semibold ${
                                getTransactionClass(item.type)
                              }`}
                            >
                              {getTransactionSign(item.type)}
                              {formatCurrency(item.amount)}
                            </td>

                          </tr>
                        ))}

                        {monthTransactions.length === 0 && (
                          <tr>
                            <td colSpan="4" className="text-center py-4">
                              No transactions for this month.
                            </td>
                          </tr>
                        )}

                      </tbody>
                    </table>
                  </div>
                </div>

                <footer className="footer">
                  FinanceFlow © 2026 | Personal Finance Management
                </footer>

              </>
            )}

            {/* TRANSACTIONS PAGE */}
            {activePage === 'Transactions' && (
              <TransactionsPage
                transactions={transactions}
                onEdit={handleEditTransaction}
                onDelete={handleDeleteTransaction}
              />
            )}

            {/* LOANS & REPAYMENTS PAGE */}
            {activePage === 'Loans & Repayments' && (
              <LoansRepaymentsPage
                transactions={transactions}
                onNavigateTransactions={() =>
                  setActivePage('Transactions')
                }
              />
            )}

            {/* SAVINGS GOALS PAGE */}
            {activePage === 'Savings Goals' && (
              <SavingsGoalsPage
                onGoalsChanged={() =>
                  loadTransactions({ keepMonth: true })
                }
              />
            )}

            {/* MONTHLY MANAGEMENT PAGE */}
            {activePage === 'Monthly Management' && (
              <MonthlyManagement
                transactions={transactions}
                selectedMonth={selectedMonth}
                onMonthChange={setSelectedMonth}
              />
            )}

            {/* REPORTS AND ANALYTICS PAGE */}
            {activePage === 'Reports & Analytics' && (
              <ReportsAnalyticsPage
               transactions={transactions}
               selectedMonth={selectedMonth}
                monthlyBalance={monthlyBalance}
             />
            )}
{/* SETTINGS PAGE */}
{activePage === 'Settings' && (
  <div className="settings-page">
    <div className="content-card">
      <h4>Settings</h4>
      <p className="text-muted">
        Manage your account and application preferences.
      </p>

      <hr />

      <h5>Account Information</h5>

      <div className="settings-item">
        <strong>Name</strong>
        <span>{currentUser.name}</span>
      </div>

      <div className="settings-item">
        <strong>Account Type</strong>
        <span>Personal Finance</span>
      </div>

      <hr />

      <h5>Appearance</h5>
      <p className="text-muted">
        Choose your preferred theme.
      </p>

      <div className="d-flex gap-2 flex-wrap">
        <button
          type="button"
          className={`btn ${
            theme === 'light'
              ? 'btn-primary'
              : 'btn-outline-secondary'
          }`}
          onClick={() => setTheme('light')}
        >
          <Sun size={17} className="me-2" />
          Light Mode
        </button>

        <button
          type="button"
          className={`btn ${
            theme === 'dark'
              ? 'btn-primary'
              : 'btn-outline-secondary'
          }`}
          onClick={() => setTheme('dark')}
        >
          <Moon size={17} className="me-2" />
          Dark Mode
        </button>
      </div>

      <hr />

      <h5>Session</h5>
      <p className="text-muted">
        Manage your current login session.
      </p>

      <button
        type="button"
        className="btn btn-outline-danger"
        onClick={handleLogout}
      >
        Logout
      </button>

      <hr />

      <h5>About FinanceFlow</h5>
      <p className="text-muted mb-0">
        FinanceFlow — Personal Finance Management Application.
      </p>
      <small className="text-muted">
        Version 1.0
      </small>
    </div>
  </div>
)}

{/* OTHER PAGES */}
{![
  'Dashboard',
  'Transactions',
  'Monthly Management',
  'Loans & Repayments',
  'Savings Goals',
  'Reports & Analytics',
  'Settings'
].includes(activePage) && (
  <div className="content-card">
    <h4>{activePage}</h4>

    <p className="text-muted">
      This section will be developed in a future step.
    </p>

    <button
      className="add-button"
      onClick={() => setActivePage('Dashboard')}
    >
      Back to Dashboard
    </button>
  </div>
)}

          </>
        )}

      </main>

      <button type="button" className="icon-button theme-toggle" onClick={toggleTheme}
        aria-label="Toggle light and dark theme">
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      {showPalette && (
        <CommandPalette
          onClose={() => setShowPalette(false)}
          commands={[
            ...menuItems.map(item => ({ label: `Go to ${item.name}`, run: () => setActivePage(item.name) })),
            { label: 'Add transaction', hint: 'N', run: handleAddTransaction },
            { label: 'Toggle light / dark theme', run: toggleTheme },
            { label: 'Collapse / expand sidebar', run: () => setCollapsed(c => !c) },
            { label: 'Log out', run: handleLogout }
          ]}
        />
      )}

      {/* ADD / EDIT MODAL */}
      {showTransactionModal && (
        <TransactionModal
          initialTransaction={editingTransaction}
          onClose={() => {
            setShowTransactionModal(false);
            setEditingTransaction(null);
          }}
          onSave={handleSaveTransaction}
        />
      )}

    </div>
  );
}

export default App;
