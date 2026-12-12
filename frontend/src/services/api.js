
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

// Get the saved login token
export const getToken = () => localStorage.getItem("financeflow_token");

// Save login token
export const saveToken = (token) => {
  localStorage.setItem("financeflow_token", token);
};

// Remove login token
export const removeToken = () => {
  localStorage.removeItem("financeflow_token");
};

// Error that keeps the HTTP status so callers can react to 401s
export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// Fired when the server rejects our token (expired / invalid / missing)
export const UNAUTHORIZED_EVENT = "financeflow:unauthorized";

// Turn FastAPI error details (string or validation array) into text
const extractMessage = (detail) => {
  if (!detail) return "Something went wrong";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => item.msg || JSON.stringify(item))
      .join(", ");
  }
  return "Something went wrong";
};

// Common response handler
const handleResponse = async (response, sentToken) => {
  if (!response.ok) {
    let message = "Something went wrong";

    try {
      const error = await response.json();
      message = extractMessage(error.detail);
    } catch {
      // response had no JSON body
    }

    // Token rejected while logged in -> clear it and tell the app.
    // Only do this if the token we SENT is still the saved one. A late 401
    // from a request made with an OLD token must not wipe a newer login.
    if (response.status === 401 && sentToken && sentToken === getToken()) {
      removeToken();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }

    throw new ApiError(message, response.status);
  }

  return response.json();
};

// Common API request with authentication
const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Please check your internet connection or try again later."
    );
  }

  return handleResponse(response, token);
};

// REGISTER
export const registerUser = (user) => {
  removeToken();
  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(user),
  });
};

// LOGIN
export const loginUser = (credentials) => {
  removeToken(); // never send a stale token while logging in
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
};

// GET CURRENT USER
export const getCurrentUser = () => {
  return apiRequest("/auth/me");
};

// CHECK BACKEND
export const checkBackend = async () => {
  return apiRequest("/health");
};

// GET TRANSACTIONS
export const getTransactions = async () => {
  const data = await apiRequest("/transactions");

  return data.map((item) => ({
    ...item,
    id: Number(item.id),
    amount: Number(item.amount),
    name: item.description || item.category,
  }));
};

// ADD TRANSACTION
export const addTransaction = (transaction) => {
  return apiRequest("/transactions", {
    method: "POST",
    body: JSON.stringify({
      type: transaction.type,
      amount: Number(transaction.amount),
      category: transaction.category,
      description:
        transaction.description ||
        transaction.name ||
        transaction.category,
      date: transaction.date,
    }),
  });
};

// UPDATE TRANSACTION
export const updateTransaction = (id, transaction) => {
  return apiRequest(`/transactions/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      type: transaction.type,
      amount: Number(transaction.amount),
      category: transaction.category,
      description:
        transaction.description ||
        transaction.name ||
        transaction.category,
      date: transaction.date,
    }),
  });
};

// DELETE TRANSACTION
export const deleteTransaction = (id) => {
  return apiRequest(`/transactions/${id}`, {
    method: "DELETE",
  });
};

// ========================================
// MONTHLY BALANCE APIs
// ========================================

// GET MONTHLY BALANCE
export const getMonthlyBalance = (month) => {
  return apiRequest(`/monthly-balances/${month}`);
};

// SAVE OR UPDATE MONTHLY OPENING BALANCE
export const saveMonthlyOpeningBalance = (month, openingBalance) => {
  return apiRequest(`/monthly-balances/${month}`, {
    method: "PUT",
    body: JSON.stringify({
      opening_balance: Number(openingBalance),
    }),
  });
};

// SAVINGS GOALS
export const getSavingsGoals = () => apiRequest("/savings-goals");

export const addSavingsGoal = (goal) => apiRequest("/savings-goals", {
  method: "POST",
  body: JSON.stringify(goal),
});

export const contributeToSavingsGoal = (id, amount) => apiRequest(
  `/savings-goals/${id}/contribute`,
  { method: "POST", body: JSON.stringify({ amount: Number(amount) }) },
);

export const deleteSavingsGoal = (id) => apiRequest(`/savings-goals/${id}`, {
  method: "DELETE",
});
