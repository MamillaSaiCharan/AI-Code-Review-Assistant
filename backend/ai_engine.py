import os
import re
from dotenv import load_dotenv
from groq import Groq

# Load environment variables from .env
load_dotenv()

GROQ_MODELS = [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.6-27b",
    "groq/compound"
]

def review_code(code: str, language: str = "auto") -> str:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return "Configuration Error: GROQ_API_KEY is missing in backend/.env"

    client = Groq(api_key=api_key)
    prompt = f"""Review the following code and provide a detailed analysis:
Language: {language}

## Overall Summary
## Bugs Found
## Security Issues
## Performance Improvements
## Code Smells & Maintainability
## Best Practices
## Refactored Code
## Code Quality Score (Out of 10)

Code:
```
{code}
```
"""

    last_error = None
    for model in GROQ_MODELS:
        try:
            response = client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": "You are an expert AI Code Reviewer."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2,
                max_tokens=3000
            )
            content = response.choices[0].message.content or ""
            return re.sub(r"<think>.*?</think>", "", content, flags=re.DOTALL).strip()
        except Exception as e:
            last_error = str(e)
            continue

    return f"AI Error: {last_error}"