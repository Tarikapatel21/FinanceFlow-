
import { useState } from "react";
import { Wallet, Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import { registerUser, loginUser, saveToken } from "../services/api";

function AuthPage({ onLoginSuccess, notice = "" }) {
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(event) {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const email = formData.email.trim().toLowerCase();

      if (isRegister) {
        await registerUser({
          name: formData.name.trim(),
          email,
          password: formData.password
        });
      }

      // Login after registration, or directly for existing users.
      const result = await loginUser({
        email,
        password: formData.password
      });

      saveToken(result.access_token);
      onLoginSuccess(result.user);

    } catch (err) {
      setError(err.message || "Unable to authenticate. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setIsRegister(!isRegister);
    setError("");
    setFormData({
      name: "",
      email: "",
      password: ""
    });
  }

  return (
    <div className="auth-shell">
      <section className="auth-hero">
        <div className="brand"><div className="brand-icon"><Wallet size={22} /></div>FinanceFlow</div>
        <h1>Know where<br />every rupee <em>went.</em></h1>
        <div className="ticker">
          <span><i>Opening balance</i><b>₹ 48,200.00</b></span>
          <span><i>Savings this month</i><b>+ ₹ 6,500.00</b></span>
          <span><i>Goals on track</i><b>3 / 4</b></span>
        </div>
      </section>
      <div className="auth-card">
        <div>

          <div className="text-center mb-4">
            <div
              className="d-inline-flex align-items-center justify-content-center rounded-3 mb-3"
              style={{
                width: "55px",
                height: "55px",
                background: "#eee9ff",
                color: "#7055d9"
              }}
            >
              <Wallet size={28} />
            </div>

            <h3 className="fw-bold mb-1">FinanceFlow</h3>

            <p className="text-muted">
              {isRegister
                ? "Create your personal finance account"
                : "Welcome back! Sign in to continue."}
            </p>
          </div>

          <h5 className="fw-semibold mb-1">
            {isRegister ? "Create Account" : "Sign In"}
          </h5>

          <p className="text-muted small mb-4">
            {isRegister
              ? "Enter your details to get started."
              : "Enter your account details below."}
          </p>

          {notice && !error && (
            <div className="alert alert-warning py-2" role="alert">
              {notice}
            </div>
          )}

          {error && (
            <div className="alert alert-danger py-2" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {isRegister && (
              <div className="mb-3">
                <label className="form-label">Full Name</label>

                <input
                  type="text"
                  name="name"
                  className="form-control"
                  placeholder="Enter your name"
                  value={formData.name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={100}
                  required
                />
              </div>
            )}

            <div className="mb-3">
              <label className="form-label">Email Address</label>

              <input
                type="email"
                name="email"
                className="form-control"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="mb-4">
              <label className="form-label">Password</label>

              <div className="input-group">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  className="form-control"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  minLength={8}
                  maxLength={128}
                  required
                />

                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />}
                </button>
              </div>

              {isRegister && (
                <small className="text-muted">
                  Password must contain at least 8 characters.
                </small>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary w-100 py-2"
              disabled={loading}
            >
              {loading ? (
                "Please wait..."
              ) : (
                <>
                  {isRegister
                    ? <UserPlus size={17} className="me-2" />
                    : <LogIn size={17} className="me-2" />}
                  {isRegister ? "Create Account" : "Sign In"}
                </>
              )}
            </button>

          </form>

          <div className="text-center mt-4">
            <span className="text-muted small">
              {isRegister
                ? "Already have an account? "
                : "Don't have an account? "}
            </span>

            <button
              type="button"
              className="btn btn-link btn-sm text-decoration-none p-0"
              onClick={switchMode}
            >
              {isRegister ? "Sign In" : "Create Account"}
            </button>
          </div>

          <hr className="my-4" />

          <p className="text-center text-muted small mb-0">
            Your personal finance management system
          </p>

        </div>
      </div>
    </div>
  );
}

export default AuthPage;
