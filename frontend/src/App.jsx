import { useState, useEffect } from "react";
import Login from "./Login";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000";

const CODE_SAMPLES = {
  sql_injection: {
    name: "Python: SQL Injection & Missing Validation",
    lang: "Python",
    code: `import sqlite3

def get_user_data(user_id):
    # Potential vulnerability: Raw string formatting in SQL query
    conn = sqlite3.connect("users.db")
    cursor = conn.cursor()
    query = "SELECT * FROM users WHERE id = " + str(user_id)
    cursor.execute(query)
    record = cursor.fetchone()
    # Missing connection close!
    return record

def calculate_average(nums):
    # Potential bug: Division by zero if nums is empty
    total = sum(nums)
    return total / len(nums)
`
  },
  async_leak: {
    name: "JavaScript: Memory Leak & Unhandled Async",
    lang: "JavaScript",
    code: `// Unhandled promise rejections & global variable leak
let eventListeners = [];

async function fetchUserMetrics(userId) {
  var url = "https://api.example.com/users/" + userId;
  const res = await fetch(url);
  const data = await res.json();
  
  // Bug: Adding listener on each call without cleanup
  window.addEventListener('resize', () => {
    console.log('Window resized for user:', userId, data);
  });
  
  return data;
}

function processUserData(users) {
  for (var i = 0; i < users.length; i++) {
    setTimeout(function() {
      console.log('User index:', i, users[i]); // Var closure issue
    }, 100);
  }
}
`
  },
  broken_auth: {
    name: "Python: Insecure Password & Broken Token",
    lang: "Python",
    code: `import hashlib
import time

USERS = {}

def create_user(username, plain_password):
    # Security issue: MD5 is insecure and no salt used
    hashed = hashlib.md5(plain_password.encode()).hexdigest()
    USERS[username] = hashed
    return True

def generate_session_token(username):
    # Weak pseudo-random token generation
    return f"{username}_{time.time()}"

def authenticate(username, password):
    if username in USERS:
        if USERS[username] == hashlib.md5(password.encode()).hexdigest():
            return generate_session_token(username)
    return None
`
  },
  fibonacci_bug: {
    name: "C++: Recursive Fibonacci with Stack Overflow Risk",
    lang: "C++",
    code: `#include <iostream>

// Exponential O(2^n) time complexity and stack overflow for large n
long long fibonacci(int n) {
    if (n < 0) {
        return -1; // Unchecked invalid input handling
    }
    if (n == 0) return 0;
    if (n == 1) return 1;
    return fibonacci(n - 1) + fibonacci(n - 2);
}

int main() {
    int n = 45;
    std::cout << "Fibonacci of " << n << " is " << fibonacci(n) << std::endl;
    return 0;
}
`
  }
};

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [role, setRole] = useState(() => localStorage.getItem("role"));
  const [username, setUsername] = useState(() => localStorage.getItem("username"));

  const [code, setCode] = useState(CODE_SAMPLES.sql_injection.code);
  const [language, setLanguage] = useState("Python");
  const [reviewResult, setReviewResult] = useState("");
  const [modelUsed, setModelUsed] = useState("");
  const [loading, setLoading] = useState(false);
  const [backendOnline, setBackendOnline] = useState(null);
  const [viewMode, setViewMode] = useState("structured"); // "structured" | "raw"
  const [copiedReview, setCopiedReview] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Check backend connectivity on mount
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch(`${API_BASE}/`);
        if (res.ok) {
          setBackendOnline(true);
        } else {
          setBackendOnline(false);
        }
      } catch {
        setBackendOnline(false);
      }
    };
    checkHealth();
  }, []);

  const handleLoginSuccess = (newToken, userRole, name) => {
    localStorage.setItem("token", newToken);
    localStorage.setItem("role", userRole);
    localStorage.setItem("username", name);

    setToken(newToken);
    setRole(userRole);
    setUsername(name);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("username");

    setToken(null);
    setRole(null);
    setUsername(null);
    setReviewResult("");
  };

  const handleSelectSample = (key) => {
    if (CODE_SAMPLES[key]) {
      setCode(CODE_SAMPLES[key].code);
      setLanguage(CODE_SAMPLES[key].lang);
    }
  };

  const handleReviewCode = async () => {
    if (!code.trim()) {
      alert("Please paste or write some code to review!");
      return;
    }

    setLoading(true);
    setReviewResult("");
    setModelUsed("");
    setCopiedReview(false);
    setCopiedCode(false);

    try {
      const response = await fetch(`${API_BASE}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          code: code.trim(),
          language: language
        })
      });

      const data = await response.json();

      if (response.ok) {
        setReviewResult(data.review || "No review content returned.");
        setModelUsed(data.model_used || "Groq LLM");
        setBackendOnline(true);
      } else {
        setReviewResult(`Error: ${data.detail || "Unable to complete review."}`);
      }
    } catch (error) {
      console.error("Review request error:", error);
      setReviewResult("Failed to connect to backend server. Make sure Uvicorn is running on http://127.0.0.1:8000");
      setBackendOnline(false);
    } finally {
      setLoading(false);
    }
  };

  const parseReviewSections = (text) => {
    if (!text) return [];
    
    // Split by Markdown H2 headings ## Heading
    const sections = [];
    const lines = text.split("\n");
    let currentHeading = "Summary";
    let currentContent = [];

    for (const line of lines) {
      const headingMatch = line.match(/^##\s+(.*)/);
      if (headingMatch) {
        if (currentContent.length > 0 || currentHeading !== "Summary") {
          sections.push({
            title: currentHeading,
            content: currentContent.join("\n").trim()
          });
        }
        currentHeading = headingMatch[1].trim();
        currentContent = [];
      } else {
        currentContent.push(line);
      }
    }

    if (currentContent.length > 0) {
      sections.push({
        title: currentHeading,
        content: currentContent.join("\n").trim()
      });
    }

    return sections;
  };

  const extractScore = (text) => {
    if (!text) return null;
    const match = text.match(/(\d+(?:\.\d+)?)\s*\/\s*10/i);
    if (match) {
      return parseFloat(match[1]);
    }
    return null;
  };

  const extractRefactoredCode = (text) => {
    if (!text) return "";
    const codeBlockMatch = text.match(/```(?:[a-zA-Z0-9_\-]+)?\n([\s\S]*?)```/);
    if (codeBlockMatch) {
      return codeBlockMatch[1].trim();
    }
    return "";
  };

  const copyToClipboard = (text, setFlag) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setFlag(true);
    setTimeout(() => setFlag(false), 2000);
  };

  const downloadMarkdownReport = () => {
    if (!reviewResult) return;
    const blob = new Blob([reviewResult], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `code-review-${Date.now()}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getSectionIcon = (title) => {
    const t = title.toLowerCase();
    if (t.includes("summary")) return "📋";
    if (t.includes("bug")) return "🐛";
    if (t.includes("security")) return "🛡️";
    if (t.includes("performance")) return "⚡";
    if (t.includes("smell") || t.includes("maintain")) return "🧼";
    if (t.includes("practice")) return "💡";
    if (t.includes("refactor")) return "🛠️";
    if (t.includes("score")) return "🏆";
    return "📌";
  };

  const getSectionClass = (title) => {
    const t = title.toLowerCase();
    if (t.includes("bug")) return "section-card-bugs";
    if (t.includes("security")) return "section-card-security";
    if (t.includes("performance")) return "section-card-perf";
    if (t.includes("refactor")) return "section-card-refactor";
    if (t.includes("score")) return "section-card-score";
    return "section-card-default";
  };

  if (!token) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const score = extractScore(reviewResult);
  const refactoredCode = extractRefactoredCode(reviewResult);
  const parsedSections = parseReviewSections(reviewResult);
  const lineCount = code.split("\n").length;
  const charCount = code.length;

  return (
    <div className="app-layout">
      {/* Top Navigation */}
      <header className="navbar">
        <div className="nav-brand">
          <div className="nav-logo">⚡</div>
          <div className="nav-title-group">
            <h1 className="nav-title">AI Code Review Assistant</h1>
            <span className="nav-badge-ai">Powered by Groq Ultra-Fast LLM</span>
          </div>
        </div>

        <div className="nav-actions">
          <div className="status-indicator">
            <span className={`status-dot ${backendOnline ? "online" : backendOnline === false ? "offline" : "checking"}`}></span>
            <span className="status-label">
              {backendOnline ? "API Online (8000)" : backendOnline === false ? "API Offline" : "Connecting..."}
            </span>
          </div>

          <div className="user-profile-badge">
            <div className="user-avatar">{username ? username[0].toUpperCase() : "U"}</div>
            <div className="user-meta">
              <span className="user-name">{username || "Developer"}</span>
              <span className={`role-pill ${role === "admin" ? "admin" : "user"}`}>
                {role === "admin" ? "👑 Admin" : "💻 User"}
              </span>
            </div>
          </div>

          <button onClick={handleLogout} className="btn btn-outline btn-sm">
            Logout
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="main-content">
        {/* Left Column: Code Input & Controls */}
        <section className="panel editor-panel">
          <div className="panel-header">
            <div className="panel-header-left">
              <span className="panel-icon">📝</span>
              <h2 className="panel-title">Source Code Input</h2>
            </div>

            <div className="panel-controls">
              {/* Language Selector */}
              <select
                className="select-dropdown"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="auto">Auto-Detect Language</option>
                <option value="Python">Python</option>
                <option value="JavaScript">JavaScript</option>
                <option value="TypeScript">TypeScript</option>
                <option value="Java">Java</option>
                <option value="C++">C++</option>
                <option value="Go">Go</option>
                <option value="Rust">Rust</option>
                <option value="SQL">SQL</option>
                <option value="HTML/CSS">HTML / CSS</option>
                <option value="PHP">PHP</option>
              </select>

              {/* Sample Loader */}
              <div className="sample-dropdown-wrapper">
                <select
                  className="select-dropdown select-sample"
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      handleSelectSample(e.target.value);
                      e.target.value = "";
                    }
                  }}
                >
                  <option value="" disabled>Load Example Buggy Code...</option>
                  {Object.entries(CODE_SAMPLES).map(([key, sample]) => (
                    <option key={key} value={key}>
                      {sample.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Editor Container */}
          <div className="editor-container">
            <div className="editor-gutter">
              {Array.from({ length: Math.max(lineCount, 15) }).map((_, i) => (
                <div key={i} className="gutter-num">{i + 1}</div>
              ))}
            </div>

            <textarea
              className="code-textarea"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Paste or write code here to inspect for bugs, security vulnerabilities, code smells, and performance bottlenecks..."
              spellCheck="false"
            />
          </div>

          {/* Editor Footer / Action Bar */}
          <div className="editor-footer">
            <div className="editor-stats">
              <span>{lineCount} lines</span>
              <span className="stats-separator">•</span>
              <span>{charCount} chars</span>
              <span className="stats-separator">•</span>
              <span>{language}</span>
            </div>

            <div className="editor-buttons">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setCode("")}
                disabled={!code || loading}
              >
                Clear
              </button>

              <button
                type="button"
                className="btn btn-primary btn-run"
                onClick={handleReviewCode}
                disabled={loading || !code.trim()}
              >
                {loading ? (
                  <span className="spinner-wrapper">
                    <span className="spinner"></span>
                    <span>Auditing Code...</span>
                  </span>
                ) : (
                  <span>🚀 Run AI Code Review</span>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: AI Review Results */}
        <section className="panel review-panel">
          <div className="panel-header">
            <div className="panel-header-left">
              <span className="panel-icon">🔍</span>
              <h2 className="panel-title">AI Review & Security Audit</h2>
              {modelUsed && <span className="model-tag">Model: {modelUsed}</span>}
            </div>

            {reviewResult && (
              <div className="panel-header-actions">
                <div className="view-toggle-pills">
                  <button
                    className={`toggle-pill ${viewMode === "structured" ? "active" : ""}`}
                    onClick={() => setViewMode("structured")}
                  >
                    Structured
                  </button>
                  <button
                    className={`toggle-pill ${viewMode === "raw" ? "active" : ""}`}
                    onClick={() => setViewMode("raw")}
                  >
                    Raw MD
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => copyToClipboard(reviewResult, setCopiedReview)}
                  title="Copy full review markdown"
                >
                  {copiedReview ? "✅ Copied" : "📋 Copy"}
                </button>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={downloadMarkdownReport}
                  title="Download Markdown Report"
                >
                  💾 Download
                </button>
              </div>
            )}
          </div>

          {/* Results Body */}
          <div className="review-content-area">
            {loading ? (
              <div className="loading-state">
                <div className="pulsing-radar">
                  <div className="radar-circle"></div>
                  <div className="radar-circle circle-2"></div>
                  <span className="radar-icon">🤖</span>
                </div>
                <h3 className="loading-title">AI Engine Analyzing Codebase</h3>
                <p className="loading-subtitle">
                  Scanning abstract syntax trees, identifying security flaws, evaluating complexity, and generating refactored code...
                </p>
                <div className="loading-steps">
                  <span className="step-badge">1. Syntax & Logic Validation</span>
                  <span className="step-badge">2. Vulnerability Detection</span>
                  <span className="step-badge">3. Performance Profiling</span>
                </div>
              </div>
            ) : !reviewResult ? (
              <div className="empty-state">
                <div className="empty-icon">🛡️</div>
                <h3 className="empty-title">Ready for Code Review</h3>
                <p className="empty-desc">
                  Paste your code on the left or select a sample snippet, then click <strong>"Run AI Code Review"</strong>.
                </p>
                <div className="features-grid">
                  <div className="feature-card">
                    <span className="feature-icon">🐛</span>
                    <h4>Bug Detection</h4>
                    <p>Catches logic bugs, off-by-one errors, and null pointer exceptions.</p>
                  </div>
                  <div className="feature-card">
                    <span className="feature-icon">🔒</span>
                    <h4>Security Audits</h4>
                    <p>Scans for injection, unvalidated data, and insecure crypto.</p>
                  </div>
                  <div className="feature-card">
                    <span className="feature-icon">⚡</span>
                    <h4>Performance</h4>
                    <p>Optimizes algorithms, memory leaks, and I/O bottlenecks.</p>
                  </div>
                  <div className="feature-card">
                    <span className="feature-icon">🛠️</span>
                    <h4>Refactoring</h4>
                    <p>Provides production-ready refactored code with best practices.</p>
                  </div>
                </div>
              </div>
            ) : viewMode === "raw" ? (
              <div className="raw-markdown-view">
                <pre>{reviewResult}</pre>
              </div>
            ) : (
              <div className="structured-review-view">
                {/* Score Banner if present */}
                {score !== null && (
                  <div className={`score-banner score-${score >= 8 ? "high" : score >= 5 ? "med" : "low"}`}>
                    <div className="score-number-box">
                      <span className="score-value">{score}</span>
                      <span className="score-max">/10</span>
                    </div>
                    <div className="score-details">
                      <h4 className="score-title">
                        {score >= 8 ? "🌟 High Code Quality" : score >= 5 ? "⚠️ Needs Minor Improvements" : "🚨 Critical Refactoring Required"}
                      </h4>
                      <p className="score-desc">
                        {score >= 8
                          ? "The code is well-structured with minimal security or performance concerns."
                          : score >= 5
                          ? "Functional but contains design smells, unhandled edge cases, or optimizations."
                          : "High risk of security vulnerabilities, runtime crashes, or severe anti-patterns."}
                      </p>
                    </div>
                  </div>
                )}

                {/* Structured Sections */}
                <div className="sections-container">
                  {parsedSections.map((sec, idx) => (
                    <div key={idx} className={`section-card ${getSectionClass(sec.title)}`}>
                      <div className="section-card-header">
                        <span className="sec-icon">{getSectionIcon(sec.title)}</span>
                        <h3 className="sec-title">{sec.title}</h3>

                        {sec.title.toLowerCase().includes("refactor") && refactoredCode && (
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost btn-copy-code"
                            onClick={() => copyToClipboard(refactoredCode, setCopiedCode)}
                          >
                            {copiedCode ? "✅ Code Copied" : "📋 Copy Code"}
                          </button>
                        )}
                      </div>

                      <div className="sec-body">
                        {sec.content.split("\n").map((line, lIdx) => {
                          if (line.startsWith("```")) {
                            return null; // Handle code blocks cleanly or render as pre
                          }
                          if (line.startsWith("- ") || line.startsWith("* ")) {
                            return (
                              <div key={lIdx} className="sec-bullet">
                                <span className="sec-bullet-dot">•</span>
                                <span className="sec-bullet-text">{line.substring(2)}</span>
                              </div>
                            );
                          }
                          if (line.match(/^\d+\.\s+/)) {
                            return (
                              <div key={lIdx} className="sec-numbered">
                                <span className="sec-num">{line.match(/^\d+\./)[0]}</span>
                                <span className="sec-numbered-text">{line.replace(/^\d+\.\s+/, "")}</span>
                              </div>
                            );
                          }
                          if (!line.trim()) {
                            return <div key={lIdx} className="sec-spacing"></div>;
                          }
                          return (
                            <p key={lIdx} className="sec-paragraph">
                              {line}
                            </p>
                          );
                        })}

                        {/* If Refactored code section, render clean code block */}
                        {sec.title.toLowerCase().includes("refactor") && refactoredCode && (
                          <div className="refactored-code-block">
                            <pre>
                              <code>{refactoredCode}</code>
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;