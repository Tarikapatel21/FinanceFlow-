
import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank
} from 'lucide-react';

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(amount || 0);

function ReportsAnalyticsPage({
  transactions = [],
  selectedMonth,
  monthlyBalance
}) {
  const report = useMemo(() => {
    const currentTransactions = transactions.filter(
      (item) => item.date?.slice(0, 7) === selectedMonth
    );

    const total = (type) =>
      currentTransactions
        .filter((item) => item.type === type)
        .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    const income = total('income');
    const expenses = total('expense');
    const lent = total('loan');
    const repayments = total('repayment');
    const savings = total('savings');

    const categoryTotals = {};

    currentTransactions
      .filter((item) => item.type === 'expense')
      .forEach((item) => {
        const category = item.category || 'Other';
        categoryTotals[category] =
          (categoryTotals[category] || 0) + Number(item.amount || 0);
      });

    const categoryData = Object.entries(categoryTotals).map(
      ([name, value]) => ({ name, value })
    );

    return {
      income,
      expenses,
      lent,
      repayments,
      savings,
     remainingCash: Number(monthlyBalance?.closing_balance) || 0,
      savingsRate:
        income > 0 ? ((income - expenses) / income) * 100 : 0,
      categoryData
    };
   }, [transactions, selectedMonth, monthlyBalance]);

  const monthlyData = useMemo(() => {
    const months = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date(`${selectedMonth}-01T12:00:00`);
      date.setMonth(date.getMonth() - i);

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, '0')}`;

      const monthTransactions = transactions.filter(
        (item) => item.date?.slice(0, 7) === key
      );

      const sum = (type) =>
        monthTransactions
          .filter((item) => item.type === type)
          .reduce((total, item) => total + Number(item.amount || 0), 0);

      months.push({
        month: date.toLocaleString('en-IN', { month: 'short' }),
        income: sum('income'),
        expenses: sum('expense')
      });
    }

    return months;
  }, [transactions, selectedMonth]);

  const cards = [
    {
      title: 'Total Income',
      value: report.income,
      icon: TrendingUp,
      color: '#059669'
    },
    {
      title: 'Total Expenses',
      value: report.expenses,
      icon: TrendingDown,
      color: '#ef4444'
    },
    {
      title: 'Remaining Cash',
      value: report.remainingCash,
      icon: Wallet,
      color: '#6366f1'
    },
    {
      title: 'Savings Contributions',
      value: report.savings,
      icon: PiggyBank,
      color: '#0ea5e9'
    }
  ];

  const colors = [
    '#10b981',
    '#6366f1',
    '#f59e0b',
    '#ef4444',
    '#0ea5e9',
    '#8b5cf6'
  ];

  const monthLabel = selectedMonth
    ? new Date(`${selectedMonth}-01T12:00:00`).toLocaleString(
        'en-IN',
        { month: 'long', year: 'numeric' }
      )
    : 'Selected Month';

  return (
    <div className="container-fluid px-3 px-md-4 py-3">

      <div className="mb-4">
        <h2 className="fw-bold">Reports & Analytics</h2>
        <p className="text-secondary">
          Understand your financial performance and spending habits.
        </p>
        <span className="badge bg-light text-dark">
          {monthLabel}
        </span>
      </div>

      {/* SUMMARY CARDS */}
      <div className="row g-3 mb-4">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="col-12 col-sm-6 col-xl-3" key={card.title}>
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="text-secondary">
                      {card.title}
                    </span>
                    <Icon color={card.color} size={24} />
                  </div>

                  <h4 className="fw-bold mt-3 mb-0">
                    {formatCurrency(card.value)}
                  </h4>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* MONTHLY TREND */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3 p-md-4">
          <h5 className="fw-bold">Income vs Expenses</h5>
          <p className="text-secondary">
            Your financial performance over the last six months.
          </p>

          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer>
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.15}
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#ef4444"
                  fill="#ef4444"
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">

        {/* EXPENSE CATEGORY CHART */}
        <div className="col-12 col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body p-3 p-md-4">
              <h5 className="fw-bold">Expense Breakdown</h5>
              <p className="text-secondary">
                Where your money is being spent.
              </p>

              {report.categoryData.length > 0 ? (
                <div style={{ width: '100%', height: 300 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={report.categoryData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label
                      >
                        {report.categoryData.map((item, index) => (
                          <Cell
                            key={item.name}
                            fill={colors[index % colors.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(value)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-secondary py-5 text-center">
                  No expense data available for this month.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* SAVINGS SUMMARY */}
        <div className="col-12 col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body p-3 p-md-4">
              <h5 className="fw-bold">Financial Summary</h5>
              <p className="text-secondary">
                A quick look at your money movement.
              </p>

              {[
                ['Money Lent', report.lent],
                ['Loan Repayments', report.repayments],
                ['Savings Contributions', report.savings],
                ['Savings Rate', `${report.savingsRate.toFixed(1)}%`],
                ['Remaining Cash', formatCurrency(report.remainingCash)]
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="d-flex justify-content-between py-3 border-bottom"
                >
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* MONTHLY COMPARISON */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3 p-md-4">
          <h5 className="fw-bold">Monthly Comparison</h5>
          <p className="text-secondary">
            Compare income and expenses month by month.
          </p>

          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Legend />
                <Bar dataKey="income" name="Income" fill="#10b981" />
                <Bar dataKey="expenses" name="Expenses" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

    </div>
  );
}

export default ReportsAnalyticsPage;
