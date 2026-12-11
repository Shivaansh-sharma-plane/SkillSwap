import { useState } from "react";
import "./Auth.css";

export default function Auth({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    if (mode === "signup") {
      if (!name.trim()) {
        setError("Please enter your full name.");
        return;
      }

      if (password.length < 6) {
        setError("Password must contain at least 6 characters.");
        return;
      }

      const users = JSON.parse(
        localStorage.getItem("skillswap_users") || "[]"
      );

      const existingUser = users.find(
        (user) => user.email === cleanEmail
      );

      if (existingUser) {
        setError("An account with this email already exists.");
        return;
      }

      const newUser = {
        id: Date.now(),
        name: name.trim(),
        email: cleanEmail,
        password: password
      };

      users.push(newUser);

      localStorage.setItem(
        "skillswap_users",
        JSON.stringify(users)
      );

      loginUser(newUser);
      return;
    }

    const users = JSON.parse(
      localStorage.getItem("skillswap_users") || "[]"
    );

    const matchedUser = users.find(
      (user) =>
        user.email === cleanEmail &&
        user.password === password
    );

    if (!matchedUser) {
      setError("Incorrect email or password. Please try again.");
      return;
    }

    loginUser(matchedUser);
  }

  function loginUser(user) {
    const session = {
      id: user.id,
      name: user.name,
      email: user.email
    };

    if (remember) {
      localStorage.setItem(
        "skillswap_session",
        JSON.stringify(session)
      );
    } else {
      sessionStorage.setItem(
        "skillswap_session",
        JSON.stringify(session)
      );
    }

    onAuthenticated(session);
  }

  return (
    <main className="auth-page">
      <div className="auth-card">

        {/* LEFT SIDE: LOGIN FORM */}
        <section className="auth-form-side">

          <div className="auth-logo">
            <div className="auth-logo-icon">S</div>
            <span>SkillSwap</span>
          </div>

          <div className="auth-heading">
            <p className="auth-eyebrow">
              YOUR SKILLS HAVE VALUE
            </p>

            <h1>
              {mode === "login"
                ? "Welcome to SkillSwap"
                : "Create your account"}
            </h1>

            <p className="auth-subtitle">
              {mode === "login"
                ? "Log in and continue learning with your community."
                : "Join a community where everyone has something to teach."}
            </p>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={mode === "login" ? "selected" : ""}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Log In
            </button>

            <button
              type="button"
              className={mode === "signup" ? "selected" : ""}
              onClick={() => {
                setMode("signup");
                setError("");
              }}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit}>

            {mode === "signup" && (
              <div className="auth-field">
                <label htmlFor="fullName">Full name</label>

                <input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="email">Email address</label>

              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="password">Password</label>

              <div className="password-wrapper">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={
                    mode === "login"
                      ? "current-password"
                      : "new-password"
                  }
                  required
                />

                <button
                  type="button"
                  className="show-password"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {mode === "signup" && (
                <small className="password-hint">
                  Use at least 6 characters.
                </small>
              )}
            </div>

            <div className="auth-options">
              <label className="remember-option">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />

                <span>Remember me</span>
              </label>

              <span className="auth-secure-label">
                Personal account
              </span>
            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="auth-submit">
              {mode === "login"
                ? "LOG IN"
                : "CREATE ACCOUNT"}

              <span>→</span>
            </button>

          </form>

          <p className="auth-switch">
            {mode === "login"
              ? "Don't have an account?"
              : "Already have an account?"}

            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError("");
              }}
            >
              {mode === "login" ? "Create one" : "Log in"}
            </button>
          </p>

          <div className="auth-bottom">
            Learn something new. Share what you know.
          </div>

        </section>

        {/* RIGHT SIDE: PURPLE WELCOME PANEL */}
        <section className="auth-welcome-side">

          <div className="welcome-decoration decoration-one"></div>
          <div className="welcome-decoration decoration-two"></div>
          <div className="welcome-decoration decoration-three"></div>

          <div className="welcome-content">

            <div className="welcome-pill">
              <span className="welcome-dot"></span>
              LEARN · SHARE · GROW
            </div>

            <h2>
              Hey
              <br />
              Learner<span>.</span>
            </h2>

            <p className="welcome-description">
              Your next skill is closer than you think.
              Exchange knowledge, meet passionate people,
              and grow together.
            </p>

            <div className="welcome-divider"></div>

            <div className="welcome-feature">
              <div className="feature-icon">✦</div>

              <div>
                <strong>Learn by exchanging</strong>
                <p>Trade your skills, not your money.</p>
              </div>
            </div>

            <div className="welcome-feature">
              <div className="feature-icon">↗</div>

              <div>
                <strong>Grow together</strong>
                <p>Everyone has something worth sharing.</p>
              </div>
            </div>

            <div className="welcome-bottom">
              <span className="welcome-orbit">✳</span>
              <span>A community built on shared skills.</span>
            </div>

          </div>
        </section>

      </div>

      <p className="auth-copyright">
        © {new Date().getFullYear()} SkillSwap · Learn together, grow together.
      </p>
    </main>
  );
}