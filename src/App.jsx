import { useState, useEffect } from "react";
import "./App.css";

const ADMIN_EMAIL = "admin@skillswap.com";
const ADMIN_PASSWORD = "Admin@123";
const API = "http://localhost:8081/api";
async function api(path, options = {}) {
  const token = localStorage.getItem("skillswap_token");
  const response = await fetch(`${API}${path}`, {
    ...options, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) }
  });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.detail || data.error || "Something went wrong. Please try again.");
  return data;
}

const initialSkills = [
  {
    id: 1,
    title: "Guitar Lessons",
    category: "Music",
    teacher: "Alex Morgan",
    level: "Beginner Friendly",
    image:
      "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=900&q=85",
    description: "Learn chords, strumming and your favourite songs.",
  },
  {
    id: 2,
    title: "Web Development",
    category: "Technology",
    teacher: "Sarah Chen",
    level: "Intermediate",
    image:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=85",
    description: "Build websites using HTML, CSS, JavaScript and React.",
  },
  {
    id: 3,
    title: "Photography",
    category: "Creative",
    teacher: "Daniel Wilson",
    level: "All Levels",
    image:
      "https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=900&q=85",
    description: "Learn composition, lighting and photo editing.",
  },
  {
    id: 4,
    title: "Cooking Skills",
    category: "Lifestyle",
    teacher: "Emily Davis",
    level: "Beginner Friendly",
    image:
      "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=85",
    description: "Discover simple recipes and improve your cooking.",
  },
  {
    id: 5,
    title: "UI/UX Design",
    category: "Technology",
    teacher: "Olivia Brown",
    level: "Intermediate",
    image:
      "https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=900&q=85",
    description: "Design clean, beautiful and user-friendly interfaces.",
  },
  {
    id: 6,
    title: "Yoga & Wellness",
    category: "Lifestyle",
    teacher: "Noah Miller",
    level: "All Levels",
    image:
      "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=900&q=85",
    description: "Build a relaxing and sustainable daily wellness routine.",
  },
];

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function App() {
  const [users, setUsers] = useState([]);

  const [currentUser, setCurrentUser] = useState(() => localStorage.getItem("skillswap_token") ? readStorage("skillswap_session", null) : null);

  const [page, setPage] = useState("home");
  const [authMode, setAuthMode] = useState("login");
  const [authError, setAuthError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [savedSkills, setSavedSkills] = useState([]);
  const [requests, setRequests] = useState([]);

  const [skills, setSkills] = useState([]);
  const [newSkill, setNewSkill] = useState("");
  const [newCategory, setNewCategory] = useState("Technology");

  const [notice, setNotice] = useState("");

  async function loadData(user = currentUser) {
    try {
      const [skillRows, savedRows, requestRows] = await Promise.all([
        api("/skills"), api("/saved"), api("/requests")
      ]);
      setSkills(skillRows);
      setSavedSkills(savedRows);
      setRequests(requestRows.map(r => ({ ...r, skillId: r.skill_id, skillTitle: r.skill_title, requester: r.requester_email, requesterName: r.requester_name })));
      if (user?.role === "admin") setUsers(await api("/admin/users"));
    } catch (error) { showNotice(error.message); }
  }

  useEffect(() => {
    if (currentUser) loadData(currentUser);
    else api("/skills").then(setSkills).catch(() => {});
  }, [currentUser]);

  const categories = [
    "All",
    "Technology",
    "Music",
    "Creative",
    "Lifestyle",
  ];

  function showNotice(message) {
    setNotice(message);
    setTimeout(() => setNotice(""), 3000);
  }

  function saveUsers(updatedUsers) {
    setUsers(updatedUsers);
    localStorage.setItem(
      "skillswap_users",
      JSON.stringify(updatedUsers)
    );
  }

  async function login(event) {
    event.preventDefault(); setAuthError("");
    try {
      const result = await api("/auth/login", { method: "POST", body: JSON.stringify({ email: email.trim(), password }) });
      localStorage.setItem("skillswap_token", result.token);
      localStorage.setItem("skillswap_session", JSON.stringify(result.user));
      setCurrentUser(result.user); setPage(result.user.role === "admin" ? "admin" : "home");
    } catch (error) { setAuthError(error.message); }
  }

  async function signup(event) {
    event.preventDefault(); setAuthError("");
    if (!name.trim()) { setAuthError("Please enter your name."); return; }
    if (password.length < 6) { setAuthError("Password must contain at least 6 characters."); return; }
    try {
      const result = await api("/auth/register", { method: "POST", body: JSON.stringify({ name: name.trim(), email: email.trim(), password }) });
      localStorage.setItem("skillswap_token", result.token);
      localStorage.setItem("skillswap_session", JSON.stringify(result.user));
      setCurrentUser(result.user); setName(""); setPassword(""); setPage("home");
    } catch (error) { setAuthError(error.message); }
  }

  async function logout() {
    try { await api("/auth/logout", { method: "POST" }); } catch {}
    localStorage.removeItem("skillswap_token"); localStorage.removeItem("skillswap_session");
    setCurrentUser(null); setUsers([]); setRequests([]); setSavedSkills([]); setPage("home"); setAuthMode("login"); setEmail(""); setPassword(""); setAuthError("");
  }

  async function requestSwap(skill) {
    try { const r = await api("/requests", { method: "POST", body: JSON.stringify({ skillId: skill.id }) });
      setRequests(previous => [...previous, { ...r, skillId: r.skill_id, skillTitle: r.skill_title, requester: r.requester_email, requesterName: r.requester_name }]); showNotice("Swap request sent successfully!");
    } catch (error) { showNotice(error.message); }
  }

  async function toggleSaved(skillId) {
    try { await api(`/saved/${skillId}`, { method: "POST" }); setSavedSkills(previous => previous.includes(skillId) ? previous.filter(id => id !== skillId) : [...previous, skillId]); }
    catch (error) { showNotice(error.message); }
  }

  async function addSkill(event) {
    event.preventDefault(); if (!newSkill.trim()) return;
    try { const skill = await api("/skills", { method: "POST", body: JSON.stringify({ title: newSkill.trim(), category: newCategory }) }); setSkills(previous => [skill, ...previous]); setNewSkill(""); showNotice("Your skill has been added!"); setPage("home"); }
    catch (error) { showNotice(error.message); }
  }

  async function deleteSkill(id) {
    try { await api(`/skills/${id}`, { method: "DELETE" }); setSkills(previous => previous.filter(skill => skill.id !== id)); showNotice("Skill removed."); }
    catch (error) { showNotice(error.message); }
  }

  async function updateRequest(id, status) {
    try { await api(`/requests/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); setRequests(previous => previous.map(request => request.id === id ? { ...request, status } : request)); showNotice(`Request ${status.toLowerCase()}.`); }
    catch (error) { showNotice(error.message); }
  }

  const filteredSkills = skills.filter((skill) => {
    const matchesSearch =
      skill.title.toLowerCase().includes(search.toLowerCase()) ||
      skill.teacher.toLowerCase().includes(search.toLowerCase()) ||
      skill.category.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || skill.category === category;

    return matchesSearch && matchesCategory;
  });

  // Login and signup screen
  if (!currentUser) {
    return (
      <div className="auth-page">
        <div className="auth-left">
          <a
            href="#"
            className="brand auth-brand"
            onClick={(event) => event.preventDefault()}
          >
            <span className="brand-icon">S</span>
            SkillSwap
          </a>

          <div className="auth-hero">
            <span className="eyebrow">LEARN • SHARE • GROW</span>

            <h1>
              Your skills are
              <br />
              <span>worth sharing.</span>
            </h1>

            <p>
              Join a community where people exchange knowledge,
              learn together, and grow without exchanging money.
            </p>

            <div className="auth-benefits">
              <div>
                <span className="benefit-icon">✓</span>
                Learn something new
              </div>
              <div>
                <span className="benefit-icon">✓</span>
                Share what you know
              </div>
              <div>
                <span className="benefit-icon">✓</span>
                Connect with learners
              </div>
            </div>

            <div className="auth-image-grid">
              {initialSkills.slice(0, 3).map((skill) => (
                <img
                  key={skill.id}
                  src={skill.image}
                  alt={skill.title}
                />
              ))}
            </div>

            <p className="image-caption">
              One community. Endless possibilities.
            </p>
          </div>
        </div>

        <div className="auth-right">
          <div className="auth-card">
            <div className="auth-card-top">
              <span className="small-label">
                {authMode === "login"
                  ? "YOUR NEXT CHAPTER STARTS HERE"
                  : "BECOME PART OF THE COMMUNITY"}
              </span>

              <h2>Hey Learner 👋</h2>

              <p>
                {authMode === "login"
                  ? "Sign in to continue your learning journey."
                  : "Create your account and start swapping skills."}
              </p>
            </div>

            <div className="auth-tabs">
              <button
                className={authMode === "login" ? "active" : ""}
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                }}
              >
                Log in
              </button>

              <button
                className={authMode === "signup" ? "active" : ""}
                onClick={() => {
                  setAuthMode("signup");
                  setAuthError("");
                }}
              >
                Sign up
              </button>
            </div>

            <form
              onSubmit={authMode === "login" ? login : signup}
              className="auth-form"
            >
              {authMode === "signup" && (
                <label>
                  Full name
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </label>
              )}

              <label>
                Email address
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>

              {authError && (
                <div className="error-message">{authError}</div>
              )}

              <button className="primary-button auth-submit">
                {authMode === "login"
                  ? "Log in to SkillSwap →"
                  : "Create my account →"}
              </button>
            </form>

            <div className="auth-divider">
              <span>BUILT FOR CURIOUS MINDS</span>
            </div>

            <p className="auth-footer">
              By continuing, you agree to use SkillSwap respectfully
              and help build a supportive learning community.
            </p>

            <div className="admin-hint">
              <strong>Admin demo access</strong>
              <span>Sign in with your administrator account.</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Admin dashboard
  if (currentUser.role === "admin") {
    return (
      <div className="app-shell">
        <aside className="sidebar">
          <a href="#" className="brand" onClick={(e) => e.preventDefault()}>
            <span className="brand-icon">S</span>
            SkillSwap
          </a>

          <p className="sidebar-label">ADMINISTRATION</p>

          <button
            className={page === "admin" ? "side-link selected" : "side-link"}
            onClick={() => setPage("admin")}
          >
            <span>▦</span> Dashboard
          </button>

          <button
            className={page === "users" ? "side-link selected" : "side-link"}
            onClick={() => setPage("users")}
          >
            <span>♙</span> Users
          </button>

          <button
            className={page === "requests" ? "side-link selected" : "side-link"}
            onClick={() => setPage("requests")}
          >
            <span>⇄</span> Swap Requests
          </button>

          <button
            className={page === "manageSkills" ? "side-link selected" : "side-link"}
            onClick={() => setPage("manageSkills")}
          >
            <span>◇</span> Manage Skills
          </button>

          <div className="sidebar-bottom">
            <div className="mini-profile">
              <div className="avatar admin-avatar">A</div>
              <div>
                <strong>Administrator</strong>
                <span>Admin account</span>
              </div>
            </div>

            <button className="side-link logout-link" onClick={logout}>
              ↪ Log out
            </button>
          </div>
        </aside>

        <main className="main-area">
          <header className="topbar">
            <div>
              <p className="breadcrumb">Workspace / Admin</p>
              <h2>
                {page === "admin"
                  ? "Admin Dashboard"
                  : page === "users"
                  ? "Manage Users"
                  : page === "requests"
                  ? "Swap Requests"
                  : "Manage Skills"}
              </h2>
            </div>

            <div className="topbar-profile">
              <div className="avatar admin-avatar">A</div>
              <div>
                <strong>Administrator</strong>
                <span>Super Admin</span>
              </div>
            </div>
          </header>

          {page === "admin" && (
            <>
              <section className="welcome-banner">
                <div>
                  <span className="eyebrow">YOUR CONTROL CENTER</span>
                  <h1>Hey, Administrator! 👋</h1>
                  <p>
                    Here's what's happening in your SkillSwap
                    community.
                  </p>
                </div>
                <div className="welcome-symbol">✦</div>
              </section>

              <section className="stats-grid">
                <div className="stat-card">
                  <span className="stat-icon purple">♙</span>
                  <p>Total Registered Users</p>
                  <h2>{users.length}</h2>
                  <span className="stat-note">Community accounts</span>
                </div>

                <div className="stat-card">
                  <span className="stat-icon green">◇</span>
                  <p>Available Skills</p>
                  <h2>{skills.length}</h2>
                  <span className="stat-note">Skills listed</span>
                </div>

                <div className="stat-card">
                  <span className="stat-icon orange">⇄</span>
                  <p>Total Swap Requests</p>
                  <h2>{requests.length}</h2>
                  <span className="stat-note">All requests</span>
                </div>

                <div className="stat-card">
                  <span className="stat-icon blue">✓</span>
                  <p>Completed Requests</p>
                  <h2>
                    {requests.filter((r) => r.status === "Accepted").length}
                  </h2>
                  <span className="stat-note">Accepted requests</span>
                </div>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Administrator Profile</h3>
                    <p>Your account information and access details.</p>
                  </div>
                  <span className="role-badge">ADMIN</span>
                </div>

                <div className="profile-details">
                  <div className="profile-avatar-large">A</div>

                  <div className="profile-info">
                    <h2>Administrator</h2>
                    <p>Platform Administrator</p>

                    <div className="detail-row">
                      <span>Email address</span>
                      <strong>{currentUser.email}</strong>
                    </div>

                    <div className="detail-row">
                      <span>Account role</span>
                      <strong>Administrator</strong>
                    </div>

                    <div className="detail-row">
                      <span>Account status</span>
                      <strong className="status-active">● Active</strong>
                    </div>
                  </div>
                </div>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Recent Swap Requests</h3>
                    <p>Review the latest community activity.</p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => setPage("requests")}
                  >
                    View all →
                  </button>
                </div>

                {requests.length === 0 ? (
                  <div className="empty-state">
                    <span>⇄</span>
                    <h3>No swap requests yet</h3>
                    <p>
                      Requests made by users will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>REQUESTER</th>
                          <th>SKILL</th>
                          <th>STATUS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {requests.slice(-5).reverse().map((request) => (
                          <tr key={request.id}>
                            <td>{request.requesterName}</td>
                            <td>{request.skillTitle}</td>
                            <td>
                              <span className="status-badge">
                                {request.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {page === "users" && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Registered Users</h3>
                  <p>Accounts created on this browser.</p>
                </div>
              </div>

              {users.length === 0 ? (
                <div className="empty-state">
                  <span>♙</span>
                  <h3>No registered users</h3>
                  <p>New user accounts will appear here.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>NAME</th>
                        <th>EMAIL</th>
                        <th>ROLE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.email}>
                          <td>{user.name}</td>
                          <td>{user.email}</td>
                          <td>
                            <span className="status-badge">User</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {page === "requests" && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h3>All Swap Requests</h3>
                  <p>Review and update request status.</p>
                </div>
              </div>

              {requests.length === 0 ? (
                <div className="empty-state">
                  <span>⇄</span>
                  <h3>No requests found</h3>
                  <p>User swap requests will appear here.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>REQUESTER</th>
                        <th>SKILL</th>
                        <th>STATUS</th>
                        <th>ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {requests.map((request) => (
                        <tr key={request.id}>
                          <td>{request.requesterName}</td>
                          <td>{request.skillTitle}</td>
                          <td>{request.status}</td>
                          <td className="action-buttons">
                            <button
                              onClick={() =>
                                updateRequest(request.id, "Accepted")
                              }
                            >
                              Accept
                            </button>
                            <button
                              onClick={() =>
                                updateRequest(request.id, "Rejected")
                              }
                            >
                              Reject
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {page === "manageSkills" && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Manage Skills</h3>
                  <p>Remove skills from the marketplace.</p>
                </div>
              </div>

              <div className="admin-skills-grid">
                {skills.map((skill) => (
                  <div className="admin-skill-row" key={skill.id}>
                    <img src={skill.image} alt={skill.title} />
                    <div>
                      <strong>{skill.title}</strong>
                      <span>{skill.category}</span>
                    </div>
                    <button
                      className="danger-button"
                      onClick={() => deleteSkill(skill.id)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>

        {notice && <div className="toast">{notice}</div>}
      </div>
    );
  }

  // Main SkillSwap website for normal users
  return (
    <div className="website">
      <header className="site-header">
        <a
          href="#home"
          className="brand"
          onClick={() => setPage("home")}
        >
          <span className="brand-icon">S</span>
          SkillSwap
        </a>

        <nav className="site-nav">
          <button
            className={page === "home" ? "nav-active" : ""}
            onClick={() => setPage("home")}
          >
            Discover
          </button>

          <button
            className={page === "saved" ? "nav-active" : ""}
            onClick={() => setPage("saved")}
          >
            Saved Skills
          </button>

          <button
            className={page === "myRequests" ? "nav-active" : ""}
            onClick={() => setPage("myRequests")}
          >
            My Swaps
          </button>

          <button
            className={page === "profile" ? "nav-active" : ""}
            onClick={() => setPage("profile")}
          >
            My Profile
          </button>
        </nav>

        <div className="header-user">
          <div className="avatar">
            {currentUser.name.charAt(0).toUpperCase()}
          </div>

          <div className="header-user-info">
            <strong>{currentUser.name}</strong>
            <span>SkillSwap Learner</span>
          </div>

          <button
            className="logout-button"
            onClick={logout}
            title="Log out"
          >
            ↪
          </button>
        </div>
      </header>

      <main className="site-content">
        {page === "home" && (
          <>
            <section className="hero-banner">
              <div className="hero-content">
                <span className="eyebrow">YOUR SKILLS HAVE VALUE</span>

                <h1>
                  Trade skills,
                  <br />
                  <span>not cash.</span>
                </h1>

                <p>
                  Learn something new by sharing what you already
                  know. Connect with people, exchange skills, and
                  grow together.
                </p>

                <button
                  className="primary-button hero-button"
                  onClick={() =>
                    document
                      .getElementById("explore-skills")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  Explore skills <span>→</span>
                </button>

                <div className="hero-trust">
                  <div className="avatar-stack">
                    <span>A</span>
                    <span>J</span>
                    <span>M</span>
                  </div>
                  <span>
                    <strong>Community-powered</strong>
                    <br />
                    Learning without limits
                  </span>
                </div>
              </div>

              <div className="hero-visual">
                <div className="hero-photo-main">
                  <img
                    src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1100&q=85"
                    alt="People learning and collaborating"
                  />
                </div>

                <div className="floating-card floating-top">
                  <span className="floating-icon">✦</span>
                  <div>
                    <strong>Share your talent</strong>
                    <span>Help someone grow</span>
                  </div>
                </div>

                <div className="floating-card floating-bottom">
                  <span className="floating-icon green-bg">✓</span>
                  <div>
                    <strong>Learn by exchanging</strong>
                    <span>Everyone has something to teach</span>
                  </div>
                </div>

                <div className="hero-decoration">✳</div>
              </div>
            </section>

            <section className="benefits-strip">
              <div>
                <span>↔</span>
                <div>
                  <strong>Skill for skill</strong>
                  <p>No money required</p>
                </div>
              </div>

              <div>
                <span>♧</span>
                <div>
                  <strong>Real connections</strong>
                  <p>Learn from your community</p>
                </div>
              </div>

              <div>
                <span>✧</span>
                <div>
                  <strong>Grow together</strong>
                  <p>Share knowledge freely</p>
                </div>
              </div>
            </section>

            <section className="skills-section" id="explore-skills">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">FIND YOUR NEXT SKILL</span>
                  <h2>Explore the community</h2>
                  <p>
                    Discover something interesting or share a skill
                    of your own.
                  </p>
                </div>

                <button
                  className="outline-button"
                  onClick={() => setPage("addSkill")}
                >
                  + Share a skill
                </button>
              </div>

              <div className="search-bar">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search skills, categories or people..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {search && (
                  <button onClick={() => setSearch("")}>
                    Clear
                  </button>
                )}
              </div>

              <div className="category-list">
                {categories.map((item) => (
                  <button
                    key={item}
                    className={
                      category === item ? "category-active" : ""
                    }
                    onClick={() => setCategory(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="skills-grid">
                {filteredSkills.map((skill) => (
                  <article className="skill-card" key={skill.id}>
                    <div className="skill-image">
                      <img
                        src={skill.image}
                        alt={skill.title}
                        loading="lazy"
                      />

                      <span className="skill-category">
                        {skill.category}
                      </span>

                      <button
                        className={
                          savedSkills.includes(skill.id)
                            ? "save-button saved"
                            : "save-button"
                        }
                        onClick={() => toggleSaved(skill.id)}
                        title="Save skill"
                      >
                        {savedSkills.includes(skill.id) ? "♥" : "♡"}
                      </button>
                    </div>

                    <div className="skill-card-body">
                      <span className="skill-level">{skill.level}</span>
                      <h3>{skill.title}</h3>
                      <p>{skill.description}</p>

                      <div className="skill-card-footer">
                        <div className="teacher">
                          <div className="avatar small-avatar">
                            {skill.teacher.charAt(0)}
                          </div>
                          <div>
                            <span>Offered by</span>
                            <strong>{skill.teacher}</strong>
                          </div>
                        </div>

                        <button
                          className="swap-button"
                          onClick={() => requestSwap(skill)}
                        >
                          Swap →
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {filteredSkills.length === 0 && (
                <div className="empty-state">
                  <span>⌕</span>
                  <h3>No skills found</h3>
                  <p>Try another search or category.</p>
                  <button
                    className="outline-button"
                    onClick={() => {
                      setSearch("");
                      setCategory("All");
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </section>

            <section className="share-banner">
              <div>
                <span className="eyebrow">EVERYONE HAS A SKILL</span>
                <h2>What can you teach someone?</h2>
                <p>
                  Your knowledge might be exactly what another
                  learner is looking for.
                </p>
              </div>

              <button
                className="primary-button"
                onClick={() => setPage("addSkill")}
              >
                Share your skill →
              </button>
            </section>
          </>
        )}

        {page === "saved" && (
          <section className="page-section">
            <span className="eyebrow">YOUR COLLECTION</span>
            <h1>Saved Skills</h1>
            <p className="page-description">
              The skills you want to explore later.
            </p>

            <div className="skills-grid">
              {skills
                .filter((skill) => savedSkills.includes(skill.id))
                .map((skill) => (
                  <article className="skill-card" key={skill.id}>
                    <div className="skill-image">
                      <img src={skill.image} alt={skill.title} />
                    </div>
                    <div className="skill-card-body">
                      <span className="skill-level">
                        {skill.category}
                      </span>
                      <h3>{skill.title}</h3>
                      <p>{skill.description}</p>
                      <button
                        className="swap-button"
                        onClick={() => requestSwap(skill)}
                      >
                        Request swap →
                      </button>
                      <button
                        className="text-button"
                        onClick={() => toggleSaved(skill.id)}
                      >
                        Remove from saved
                      </button>
                    </div>
                  </article>
                ))}
            </div>

            {savedSkills.length === 0 && (
              <div className="empty-state">
                <span>♡</span>
                <h3>No saved skills yet</h3>
                <p>Save skills from Discover to find them here.</p>
                <button
                  className="primary-button"
                  onClick={() => setPage("home")}
                >
                  Explore skills
                </button>
              </div>
            )}
          </section>
        )}

        {page === "myRequests" && (
          <section className="page-section">
            <span className="eyebrow">YOUR LEARNING JOURNEY</span>
            <h1>My Swap Requests</h1>
            <p className="page-description">
              Track the skill exchanges you have requested.
            </p>

            <div className="panel">
              {requests.filter(
                (request) => request.requester === currentUser.email
              ).length === 0 ? (
                <div className="empty-state">
                  <span>⇄</span>
                  <h3>No swap requests yet</h3>
                  <p>
                    Explore the marketplace and request your first
                    skill exchange.
                  </p>
                  <button
                    className="primary-button"
                    onClick={() => setPage("home")}
                  >
                    Discover skills
                  </button>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>SKILL</th>
                        <th>TEACHER</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {requests
                        .filter(
                          (request) =>
                            request.requester === currentUser.email
                        )
                        .map((request) => (
                          <tr key={request.id}>
                            <td>{request.skillTitle}</td>
                            <td>{request.teacher}</td>
                            <td>
                              <span className="status-badge">
                                {request.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {page === "profile" && (
          <section className="page-section">
            <span className="eyebrow">YOUR ACCOUNT</span>
            <h1>My Profile</h1>
            <p className="page-description">
              Your SkillSwap account information.
            </p>

            <div className="panel user-profile-panel">
              <div className="profile-avatar-large">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>

              <h2>{currentUser.name}</h2>
              <p>{currentUser.email}</p>

              <div className="detail-row">
                <span>Account type</span>
                <strong>Community Learner</strong>
              </div>

              <div className="detail-row">
                <span>Saved skills</span>
                <strong>{savedSkills.length}</strong>
              </div>

              <div className="detail-row">
                <span>Swap requests</span>
                <strong>
                  {
                    requests.filter(
                      (request) =>
                        request.requester === currentUser.email
                    ).length
                  }
                </strong>
              </div>

              <button className="outline-button" onClick={logout}>
                Log out
              </button>
            </div>
          </section>
        )}

        {page === "addSkill" && (
          <section className="page-section">
            <span className="eyebrow">GIVE KNOWLEDGE, GAIN KNOWLEDGE</span>
            <h1>Share a Skill</h1>
            <p className="page-description">
              Add a skill you can teach to the community.
            </p>

            <form className="add-skill-form panel" onSubmit={addSkill}>
              <label>
                Skill name
                <input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="e.g. Graphic Design"
                  required
                />
              </label>

              <label>
                Category
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                >
                  {categories
                    .filter((item) => item !== "All")
                    .map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                </select>
              </label>

              <button className="primary-button">
                Add skill to marketplace →
              </button>
            </form>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <a
          href="#home"
          className="brand"
          onClick={() => setPage("home")}
        >
          <span className="brand-icon">S</span>
          SkillSwap
        </a>

        <p>Trade skills, not cash. Grow together.</p>
        <span>© 2026 SkillSwap Community</span>
      </footer>

      {notice && <div className="toast">{notice}</div>}
    </div>
  );
}

export default App;