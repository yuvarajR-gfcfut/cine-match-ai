"""
OTT Review Intelligence System — FastAPI Backend
=================================================
Academic abstract alignment:
  - FastAPI (replaces Flask)
  - Pydantic request/response models
  - JWT auth via Bearer token dependency
  - ABSA + NER + Sarcasm + SHAP endpoints
  - /api/insights — platform-level sentiment dashboard
"""

from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from contextlib import asynccontextmanager
import uuid
import os
import datetime

load_dotenv()

# Support both: `python run.py` (from root) and `python backend/app.py` (from backend/)
try:
    from backend.storage import storage
    from backend.auth import hash_password, check_password, create_token, decode_token
    from backend.recommender import get_recommendations, get_related_movies
    from backend.sentiment import (
        analyze_review,
        aggregate_aspect_scores,
        compute_platform_trends,
    )
except ModuleNotFoundError:
    import sys, os
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from storage import storage
    from auth import hash_password, check_password, create_token, decode_token
    from recommender import get_recommendations, get_related_movies
    from sentiment import (
        analyze_review,
        aggregate_aspect_scores,
        compute_platform_trends,
    )

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup logic
    os.makedirs("data", exist_ok=True)
    for fname in ("users.json", "movies.json", "reviews.json"):
        fpath = os.path.join("data", fname)
        if not os.path.exists(fpath):
            with open(fpath, "w") as f:
                f.write("[]")
    yield
    # Shutdown logic (none needed)

app = FastAPI(
    title="OTT Review Intelligence API",
    description=(
        "NLP-based system for aspect-level sentiment analysis of multilingual OTT reviews. "
        "Powered by ABSA, XLM-R/mBERT, Sarcasm Detection, NER, and SHAP explainability."
    ),
    version="3.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS — allow React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Auth dependency
# ---------------------------------------------------------------------------
_bearer = HTTPBearer(auto_error=False)

def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(_bearer),
):
    """FastAPI dependency: validates JWT Bearer token, returns payload."""
    if not creds:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token missing")
    payload = decode_token(creds.credentials)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalid or expired")
    return payload


# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------
class RegisterBody(BaseModel):
    name:     str = Field(..., min_length=1)
    email:    str = Field(..., min_length=3)
    password: str = Field(..., min_length=6)

class LoginBody(BaseModel):
    email:    str
    password: str

class ReviewBody(BaseModel):
    movie_id:          str
    rating:            float = Field(..., ge=1.0, le=5.0)
    text:              str   = Field(..., min_length=1)
    use_transformer:   bool  = False   # set True to use XLM-R/mBERT if installed


# ---------------------------------------------------------------------------
# Root
# ---------------------------------------------------------------------------
@app.get("/", tags=["Info"])
def index():
    return {
        "message": "OTT Review Intelligence API — v3 (FastAPI + ABSA + NLP)",
        "docs":    "/docs",
        "endpoints": {
            "movies":        "/api/movies",
            "reviews":       "/api/reviews  [POST, JWT]",
            "insights":      "/api/insights",
            "auth_register": "/api/auth/register",
            "auth_login":    "/api/auth/login",
        },
    }


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------
@app.post("/api/auth/register", tags=["Auth"], status_code=201)
def register(body: RegisterBody):
    users = storage.read_json("users.json")
    if any(u.get("email") == body.email for u in users):
        raise HTTPException(status_code=409, detail="Email already registered")

    user_id  = str(uuid.uuid4())
    new_user = {
        "id":       user_id,
        "name":     body.name,
        "email":    body.email,
        "password": hash_password(body.password),
    }
    users.append(new_user)
    storage.write_json("users.json", users)

    token     = create_token(user_id, body.name, body.email)
    user_resp = {k: v for k, v in new_user.items() if k != "password"}
    return {"user": user_resp, "token": token}


@app.post("/api/auth/login", tags=["Auth"])
def login(body: LoginBody):
    users = storage.read_json("users.json")
    user  = next((u for u in users if u.get("email") == body.email), None)
    if not user or not check_password(body.password, user.get("password", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token     = create_token(user["id"], user["name"], body.email)
    user_resp = {k: v for k, v in user.items() if k != "password"}
    return {"user": user_resp, "token": token}


# ---------------------------------------------------------------------------
# Movies
# ---------------------------------------------------------------------------
@app.get("/api/movies", tags=["Movies"])
def list_movies():
    return storage.read_json("movies.json")


@app.get("/api/movies/{movie_id}", tags=["Movies"])
def get_movie(movie_id: str):
    movies = storage.read_json("movies.json")
    movie  = next((m for m in movies if m["id"] == movie_id), None)
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")
    return movie


@app.get("/api/movies/{movie_id}/recommendations", tags=["Movies"])
def get_movie_recommendations(movie_id: str):
    """
    Get related movies based on genre overlap, prioritized by language and year.
    """
    movies = storage.read_json("movies.json")
    return get_related_movies(movie_id, movies)


@app.get("/api/movies/{movie_id}/aspects", tags=["Movies"])
def get_movie_aspects(movie_id: str):
    """Aggregated aspect-level sentiment scores for a movie (ABSA output)."""
    reviews       = storage.read_json("reviews.json")
    movie_reviews = [r for r in reviews if r["movie_id"] == movie_id]
    return aggregate_aspect_scores(movie_reviews)


# ---------------------------------------------------------------------------
# Reviews
# ---------------------------------------------------------------------------
@app.post("/api/reviews", tags=["Reviews"], status_code=201)
def add_review(body: ReviewBody, user: dict = Depends(get_current_user)):
    """
    Submit a review. Runs the full NLP pipeline:
      - ABSA (story, acting, pacing, music, direction, visuals)
      - Sarcasm detection
      - Named Entity Recognition
      - SHAP-style keyword highlighting
      - Optional: XLM-R / mBERT overall sentiment (use_transformer=true)
    """
    analysis = analyze_review(body.text, use_transformer=body.use_transformer)

    new_review = {
        "id":                 str(uuid.uuid4()),
        "user_id":            user["sub"],
        "movie_id":           body.movie_id,
        "rating":             body.rating,
        "text":               body.text,
        "timestamp":          datetime.datetime.utcnow().isoformat(),
        # ABSA enrichment
        "aspects":            analysis["aspects"],
        "overall_sentiment":  analysis["overall_sentiment"],
        "summary":            analysis["summary"],
        "is_sarcastic":       analysis["is_sarcastic"],
        "sarcasm_confidence": analysis["sarcasm_confidence"],
        "sarcasm_signals":    analysis["sarcasm_signals"],
        "entities":           analysis["entities"],
        "keyword_highlights": analysis["keyword_highlights"],
        "transformer_used":   analysis["transformer_used"],
    }

    reviews = storage.read_json("reviews.json")
    reviews.append(new_review)
    storage.write_json("reviews.json", reviews)
    return {"review": new_review}


@app.get("/api/reviews/movie/{movie_id}", tags=["Reviews"])
def get_movie_reviews(movie_id: str):
    reviews = storage.read_json("reviews.json")
    return [r for r in reviews if r["movie_id"] == movie_id]


# ---------------------------------------------------------------------------
# Recommendations
# ---------------------------------------------------------------------------
@app.get("/api/recommendations/{user_id}", tags=["Recommendations"])
def get_user_recommendations(user_id: str):
    # We no longer strictly check if user exists in users.json 
    # to be resilient against database refreshes/seedings.
    # The recommender only needs the user's reviews and the movie list.
    reviews      = storage.read_json("reviews.json")
    user_reviews = [r for r in reviews if r["user_id"] == user_id]
    movies       = storage.read_json("movies.json")
    return get_recommendations(user_id, user_reviews, movies)


# ---------------------------------------------------------------------------
# Insights Dashboard
# ---------------------------------------------------------------------------
@app.get("/api/insights", tags=["Insights"])
def get_platform_insights():
    """
    Platform-wide sentiment intelligence dashboard data.
    Returns aggregated: sentiment distribution, aspect trends,
    sarcasm count, NER entity mentions, and day-by-day timeline.
    """
    reviews = storage.read_json("reviews.json")
    return compute_platform_trends(reviews)



