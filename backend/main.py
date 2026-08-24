import os
import re
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
from dotenv import load_dotenv
from groq import Groq

from schemas import UserCreate, UserLogin, Token
from auth import hash_password, verify_password, create_access_token

# Load environment variables
load_dotenv()

# Available Groq models for fallback
GROQ_MODELS = [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.6-27b",
    "groq/compound"
]

def get_groq_client():
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise ValueError("GROQ_API_KEY is not set in backend/.env file")
    return Groq(api_key=api_key)

app = FastAPI(
    title="AI Code Review Assistant API",
    description="Automated AI-powered code analysis, bug detection, security scanning, and refactoring recommendations.",
    version="1.0.0"
)

# Enable CORS for local dev and frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Admin Credentials
ADMIN_USERNAME = "charan"
ADMIN_PASSWORD_HASH = hash_password("charan")

# In-memory User Database (pre-populated with demo user)
fake_users_db = {
    "developer": {
        "username": "developer",
        "email": "dev@example.com",
        "password": hash_password("developer123"),
        "role": "user"
    }
}

# Request Model
class CodeRequest(BaseModel):
    code: str
    language: Optional[str] = "auto"


@app.get("/")
def home():
    return {
        "status": "healthy",
        "message": "AI Code Review Assistant API is Running!",
        "admin_user": ADMIN_USERNAME,
        "supported_models": GROQ_MODELS
    }


@app.post("/register")
def register(user: UserCreate):
    if user.username == ADMIN_USERNAME or user.username in fake_users_db:
        raise HTTPException(status_code=400, detail="Username already exists")

    fake_users_db[user.username] = {
        "username": user.username,
        "email": user.email,
        "password": hash_password(user.password),
        "role": "user"
    }

    return {"message": "User registered successfully"}


@app.post("/login", response_model=Token)
def login(user: UserLogin):
    if user.username == ADMIN_USERNAME:
        if not verify_password(user.password, ADMIN_PASSWORD_HASH):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid Admin credentials"
            )

        token = create_access_token(
            data={"sub": user.username, "role": "admin"}
        )

        return {
            "access_token": token,
            "token_type": "bearer",
            "role": "admin"
        }

    db_user = fake_users_db.get(user.username)

    if not db_user or not verify_password(
        user.password,
        db_user["password"]
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )

    token = create_access_token(
        data={"sub": user.username, "role": "user"}
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": "user"
    }


@app.post("/review")
def review_code(request: CodeRequest):
    if not request.code.strip():
        raise HTTPException(
            status_code=400,
            detail="Code cannot be empty"
        )

    lang_hint = f"Language: {request.language}\n" if request.language and request.language != "auto" else ""

    prompt = f"""You are a Principal Software Engineer and Security Auditor conducting a rigorous, actionable code review.

{lang_hint}Analyze the following code and provide a clear, structured review using EXACTLY the following Markdown headings:

## Overall Summary
(A concise assessment of code quality, readability, and intent)

## Bugs Found
(List each bug, explain why it happens, line numbers if applicable, or state "No critical bugs detected.")

## Security Issues
(Vulnerabilities such as injection, unsanitized inputs, memory leaks, weak crypto, auth bypass, or state "No obvious security vulnerabilities found.")

## Performance Improvements
(Algorithmic complexity optimizations, memory efficiency, redundant calls, I/O efficiency)

## Code Smells & Maintainability
(Anti-patterns, improper naming, dead code, DRY violations, lack of error handling)

## Best Practices
(Idiomatic conventions, typing/annotations, docstrings, testing recommendations)

## Refactored Code
(Provide the complete, clean, optimized, production-ready refactored version of the code inside appropriate markdown code fences)

## Code Quality Score (Out of 10)
(Give a single numeric score e.g., 7.5/10 along with a brief 1-sentence justification)

Source Code:
```
{request.code}
```
"""

    try:
        client = get_groq_client()
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Configuration error: {str(e)}"
        )

    last_error = None
    for model_name in GROQ_MODELS:
        try:
            response = client.chat.completions.create(
                model=model_name,
                messages=[
                    {
                        "role": "system",
                        "content": "You are a world-class AI Code Reviewer and Security Auditor. Provide structured, precise, and highly practical engineering feedback."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                temperature=0.2,
                max_tokens=3000
            )

            review = response.choices[0].message.content or ""
            # Remove internal reasoning blocks if present (e.g. <think>...</think>)
            review = re.sub(r"<think>.*?</think>", "", review, flags=re.DOTALL).strip()

            return {
                "review": review,
                "model_used": model_name
            }
        except Exception as err:
            last_error = err
            continue

    raise HTTPException(
        status_code=500,
        detail=f"Groq AI service error: {str(last_error)}"
    )