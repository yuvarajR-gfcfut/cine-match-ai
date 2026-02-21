# OTT Review Intelligence - Local Prototype

A local, JSON-backed OTT personalization service built with Flask. Features JWT authentication, movie catalog management, reviews, and content-based recommendations (TF-IDF).

## Features

- **Authentication**: User registration and login with JWT tokens.
- **Movies**: Browse a catalog of movies.
- **Reviews**: proper users can rate and review movies.
- **Recommendations**: Content-based filtering using TF-IDF on movie descriptions/genres.
- **Storage**: Thread-safe JSON file storage (no database required).

## Installation

1.  **Clone the repository** (if applicable) or download the source.
2.  **Create a virtual environment**:
    ```bash
    python -m venv venv
    venv\Scripts\activate  # Windows
    # source venv/bin/activate  # macOS/Linux
    ```
3.  **Install dependencies**:
    ```bash
    pip install -r requirements.txt
    ```
4.  **Configuration**:
    Copy `.env.example` to `.env` (optional, defaults provided in code).
    ```bash
    cp .env.example .env
    ```

## Running the Application

1.  **Seed Data**:
    Run the seed script to generate sample movies and initialize JSON files.
    ```bash
    python scripts/seed_data.py
    ```
2.  **Start the Server**:
    ```bash
    python run.py
    # OR
    python -m backend.app
    ```
    The server will start at `http://127.0.0.1:5000`.

3.  **Start the Frontend**:
    Open a new terminal window:
    ```bash
    cd frontend
    npm install  # First time only
    npm run dev
    ```
    The frontend will start at `http://localhost:5173`.

## API Usage (Curl Examples)

### 1. Register a User
```bash
curl -X POST http://127.0.0.1:5000/api/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"name\": \"Alice\", \"email\": \"alice@example.com\", \"password\": \"secret123\"}"
```
*Response*:
```json
{
  "token": "eyJhbG...",
  "user": { "email": "alice@example.com", "id": "...", "name": "Alice" }
}
```

### 2. Login
```bash
curl -X POST http://127.0.0.1:5000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\": \"alice@example.com\", \"password\": \"secret123\"}"
```
*Note the `token` from the response for subsequent requests.*

### 3. List Movies
```bash
curl http://127.0.0.1:5000/api/movies
```

### 4. Post a Review (Auth Required)
Replace `<TOKEN>` with your actual JWT token.
```bash
curl -X POST http://127.0.0.1:5000/api/reviews ^
  -H "Authorization: Bearer <TOKEN>" ^
  -H "Content-Type: application/json" ^
  -d "{\"movie_id\": \"m1\", \"rating\": 5.0, \"text\": \"Amazing movie!\"}"
```

### 5. Get Recommendations
Replace `<USER_ID>` with the ID returned during login/register.
```bash
curl http://127.0.0.1:5000/api/recommendations/<USER_ID>
```

## Running Tests

Run the test suite using `pytest`:

```bash
python -m pytest
```

## Project Structure

- `backend/`: Flask application modules (`app.py`, `auth.py`, `storage.py`, `recommender.py`).
- `data/`: JSON storage files (`movies.json`, `users.json`, `reviews.json`).
- `scripts/`: Utility scripts (`seed_data.py`).
- `tests/`: Pytest suite.
