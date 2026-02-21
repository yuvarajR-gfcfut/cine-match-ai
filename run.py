"""
Application entry point.
Starts the FastAPI app using uvicorn (as specified in the academic abstract).

Usage:
    python run.py
    -- or --
    uvicorn backend.app:app --host 0.0.0.0 --port 5000 --reload
"""

import sys
import os

# Ensure project root is on the Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

if __name__ == '__main__':
    import uvicorn

    # Ensure data directory and seed files exist
    os.makedirs('data', exist_ok=True)
    for fname in ('users.json', 'movies.json', 'reviews.json'):
        fpath = os.path.join('data', fname)
        if not os.path.exists(fpath):
            with open(fpath, 'w') as f:
                f.write('[]')

    uvicorn.run(
        'backend.app:app',
        host='0.0.0.0',
        port=5000,
        reload=True,       # hot-reload on file changes (dev mode)
        log_level='info',
    )
