# 🚀 AI-Powered Code Review Assistant

An intelligent, full-stack code analysis and review platform powered by FastAPI, Groq LLM (Llama 3), React, and Vite. It provides deep automated code inspections, security auditing, time/space complexity estimations, automated refactoring suggestions, and downloadable review reports.

---

## ✨ Features

- 🧠 **AI-Powered Code Analysis**: Real-time code reviews with detailed insights into bug risks, code smells, performance bottlenecks, and style improvements.
- 🔒 **Security & Vulnerability Detection**: Identifies potential security risks (e.g., injection, unsanitized inputs, hardcoded secrets).
- ⏱️ **Complexity Insights**: Estimates Time & Space Big-O complexity for reviewed functions.
- ⚡ **Automated Code Refactoring**: Generates clean, production-ready, improved versions of submitted code with diff highlights.
- 🌐 **Multi-Language Support**: Python, JavaScript, TypeScript, Java, C++, Go, Rust, and more.
- 🔑 **Authentication & User Profiles**: Secure JWT authentication and optional Firebase integration.
- 📜 **Review History**: Saves previous reviews for easy comparison and tracking.
- 🎨 **Modern Futuristic UI**: Cyberpunk/Glassmorphic sleek dark-mode UI with live interactive statistics and status badges.

---

## 🛠️ Tech Stack

### Backend
- **Framework**: [FastAPI](https://fastapi.tiangolo.com/) (Python 3.10+)
- **LLM Engine**: [Groq API](https://groq.com/) (`llama-3.3-70b-versatile` / `mixtral-8x7b-32768`)
- **Authentication**: OAuth2 / JWT (python-jose, passlib, bcrypt)
- **Server**: Uvicorn

### Frontend
- **Framework**: [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Styling**: Modern CSS with Glassmorphism, CSS Custom Properties & Responsive Design
- **Icons**: Lucide React

---

## 📦 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [Python](https://www.python.org/) (v3.10+)
- [Groq API Key](https://console.groq.com/) (Free tier available)

---

### 1. Backend Setup

1. Open a terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:
   ```bash
   # Windows
   python -m venv venv
   .\venv\Scripts\activate

   # macOS / Linux
   python3 -m venv venv
   source venv/bin/activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Create your `.env` configuration file:
   ```bash
   cp .env.example .env
   ```
   Add your Groq API key inside `backend/.env`:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   ```

5. Start the FastAPI backend server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```
   *The API will be live at `http://127.0.0.1:8000` (Interactive docs at `http://127.0.0.1:8000/docs`).*

---

### 2. Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *Open `http://localhost:5173` in your browser.*

---

## 📁 Project Structure

```
AI-Code-Review-Assistant/
├── backend/
│   ├── .env.example       # Example environment variables
│   ├── ai_engine.py       # Groq LLM integration & prompt engineering
│   ├── auth.py            # JWT authentication & password hashing
│   ├── main.py            # FastAPI application endpoints
│   ├── schemas.py         # Pydantic request/response models
│   └── requirements.txt   # Backend dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Main application dashboard
│   │   ├── App.css        # Dashboard styling & animations
│   │   ├── Login.jsx      # Authentication component
│   │   └── main.jsx       # React entry point
│   ├── index.html
│   └── package.json
├── .gitignore             # Git ignore configuration
└── README.md              # Project documentation
```

---

## 🛡️ License

This project is open source and available under the [MIT License](LICENSE).
