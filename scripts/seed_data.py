import json
import os
import sys

# Add parent directory to path so we can import from backend
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from backend.storage import storage

SAMPLE_MOVIES = [
    {
        "id": "m1",
        "title": "Inception",
        "genres": ["Sci-Fi", "Action"],
        "description": "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O."
    },
    {
        "id": "m2",
        "title": "The Matrix",
        "genres": ["Sci-Fi", "Action"],
        "description": "A computer hacker learns from mysterious rebels about the true nature of his reality and his role in the war against its controllers."
    },
    {
        "id": "m3",
        "title": "Interstellar",
        "genres": ["Sci-Fi", "Drama"],
        "description": "A team of explorers travel through a wormhole in space in an attempt to ensure humanity's survival."
    },
    {
        "id": "m4",
        "title": "The Dark Knight",
        "genres": ["Action", "Crime", "Drama"],
        "description": "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice."
    },
    {
        "id": "m5",
        "title": "Pulp Fiction",
        "genres": ["Crime", "Drama"],
        "description": "The lives of two mob hitmen, a boxer, a gangster and his wife, and a pair of diner bandits intertwine in four tales of violence and redemption."
    },
    {
        "id": "m6",
        "title": "The Godfather",
        "genres": ["Crime", "Drama"],
        "description": "The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant son."
    },
    {
        "id": "m7",
        "title": "Fight Club",
        "genres": ["Drama"],
        "description": "An insomniac office worker and a devil-may-care soap maker form an underground fight club that evolves into something much, much more."
    },
    {
        "id": "m8",
        "title": "Forrest Gump",
        "genres": ["Drama", "Romance"],
        "description": "The presidencies of Kennedy and Johnson, the events of Vietnam, Watergate and other historical events unfold from the perspective of an Alabama man with an IQ of 75, whose only desire is to be reunited with his childhood sweetheart."
    },
    {
        "id": "m9",
        "title": "The Shawshank Redemption",
        "genres": ["Drama"],
        "description": "Two imprisoned men bond over a number of years, finding solace and eventual redemption through acts of common decency."
    },
    {
        "id": "m10",
        "title": "Gladiator",
        "genres": ["Action", "Drama", "Adventure"],
        "description": "A former Roman General sets out to exact vengeance against the corrupt emperor who murdered his family and sent him into slavery."
    },
    {
        "id": "m11",
        "title": "Avengers: Endgame",
        "genres": ["Action", "Sci-Fi"],
        "description": "After the devastating events of Infinity War, the universe is in ruins. With the help of remaining allies, the Avengers assemble once more in order to reverse Thanos' actions and restore balance to the universe."
    },
    {
        "id": "m12",
        "title": "Coco",
        "genres": ["Animation", "Adventure", "Family"],
        "description": "Aspiring musician Miguel, confronted with his family's ancestral ban on music, enters the Land of the Dead to find his great-great-grandfather, a legendary singer."
    }
]

def seed():
    print("Seeding data...")
    
    # Ensure data directory exists
    if not os.path.exists('data'):
        os.makedirs('data')
        print("Created data/ directory.")

    # Write movies
    storage.write_json('movies.json', SAMPLE_MOVIES)
    print(f"Seeded {len(SAMPLE_MOVIES)} movies.")

    # Create empty users and reviews if they don't exist
    if not os.path.exists('data/users.json'):
        storage.write_json('users.json', [])
        print("Created empty users.json.")
        
    if not os.path.exists('data/reviews.json'):
        storage.write_json('reviews.json', [])
        print("Created empty reviews.json.")

    print("Seeding complete.")

if __name__ == '__main__':
    seed()
