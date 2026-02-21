import json
import os
import threading
from pathlib import Path
import shutil

class DataDir:
    def __init__(self, data_dir="data"):
        self.data_dir = Path(data_dir)
        self.lock = threading.Lock()
        
        # Ensure data directory exists
        if not self.data_dir.exists():
            self.data_dir.mkdir(parents=True, exist_ok=True)

    def _get_path(self, filename):
        return self.data_dir / filename

    def read_json(self, filename):
        """Thread-safe read of a JSON file."""
        filepath = self._get_path(filename)
        if not filepath.exists():
            return []
        
        with self.lock:
            with open(filepath, 'r', encoding='utf-8') as f:
                try:
                    return json.load(f)
                except json.JSONDecodeError:
                    return []

    def write_json(self, filename, data):
        """Atomic write to a JSON file using a temp file and rename."""
        filepath = self._get_path(filename)
        temp_path = filepath.with_suffix('.tmp')
        
        with self.lock:
            with open(temp_path, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            
            # Atomic replace
            os.replace(temp_path, filepath)

# Global instance
storage = DataDir()
