import pytest
import os
import shutil
import tempfile
import sys
from pathlib import Path

# Add project root to python path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from backend.app import app
from backend.storage import storage

@pytest.fixture
def test_client():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

@pytest.fixture
def temp_data_dir():
    """Create a temporary data directory for tests."""
    # Create a temp dir
    temp_dir = tempfile.mkdtemp()
    
    # Save original data dir
    original_data_dir = storage.data_dir
    
    # Point storage to temp dir
    storage.data_dir = Path(temp_dir)
    
    # Create empty files
    for f in ['users.json', 'movies.json', 'reviews.json']:
        with open(os.path.join(temp_dir, f), 'w') as file:
            file.write('[]')
            
    yield temp_dir
    
    # Cleanup
    shutil.rmtree(temp_dir)
    storage.data_dir = original_data_dir
