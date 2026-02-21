import json
import os
import sys

# Add parent directory to path so we can import from backend
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from backend.storage import storage

# A larger, diverse dataset of popular movies
LARGE_MOVIE_DATASET = [
    {
        "id": "m1",
        "title": "Inception",
        "genres": ["Sci-Fi", "Action", "Thriller"],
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
        "genres": ["Sci-Fi", "Drama", "Adventure"],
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
        "genres": ["Drama", "Crime"],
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
        "genres": ["Action", "Sci-Fi", "Adventure"],
        "description": "After the devastating events of Infinity War, the universe is in ruins. With the help of remaining allies, the Avengers assemble once more in order to reverse Thanos' actions and restore balance to the universe."
    },
    {
        "id": "m12",
        "title": "Coco",
        "genres": ["Animation", "Adventure", "Family"],
        "description": "Aspiring musician Miguel, confronted with his family's ancestral ban on music, enters the Land of the Dead to find his great-great-grandfather, a legendary singer."
    },
    {
        "id": "m13",
        "title": "Parasite",
        "genres": ["Thriller", "Drama", "Comedy"],
        "description": "Greed and class discrimination threaten the newly formed symbiotic relationship between the wealthy Park family and the destitute Kim clan."
    },
    {
        "id": "m14",
        "title": "Spirited Away",
        "genres": ["Animation", "Adventure", "Family"],
        "description": "During her family's move to the suburbs, a sullen 10-year-old girl wanders into a world ruled by gods, witches, and spirits, and where humans are changed into beasts."
    },
    {
        "id": "m15",
        "title": "The Lion King",
        "genres": ["Animation", "Adventure", "Drama"],
        "description": "Lion prince Simba and his father are targeted by his bitter uncle, who wants to ascend the throne himself."
    },
    {
        "id": "m16",
        "title": "Back to the Future",
        "genres": ["Adventure", "Comedy", "Sci-Fi"],
        "description": "Marty McFly, a 17-year-old high school student, is accidentally sent thirty years into the past in a time-traveling DeLorean invented by his close friend, the eccentric scientist Doc Brown."
    },
    {
        "id": "m17",
        "title": "Jurassic Park",
        "genres": ["Adventure", "Sci-Fi", "Thriller"],
        "description": "A pragmatic paleontologist touring an almost complete theme park on an island in Central America is tasked with protecting a couple of kids after a power failure causes the park's cloned dinosaurs to run loose."
    },
    {
        "id": "m18",
        "title": "The Silence of the Lambs",
        "genres": ["Crime", "Drama", "Thriller"],
        "description": "A young F.B.I. cadet must receive the help of an incarcerated and manipulative cannibal killer to help catch another serial killer, a madman who skins his victims."
    },
    {
        "id": "m19",
        "title": "Star Wars: Episode IV - A New Hope",
        "genres": ["Action", "Adventure", "Fantasy"],
        "description": "Luke Skywalker joins forces with a Jedi Knight, a cocky pilot, a Wookiee and two droids to save the galaxy from the Empire's world-destroying battle station, while also attempting to rescue Princess Leia from the mysterious Darth Vader."
    },
    {
        "id": "m20",
        "title": "Goodfellas",
        "genres": ["Biography", "Crime", "Drama"],
        "description": "The story of Henry Hill and his life in the mob, covering his relationship with his wife Karen Hill and his mob partners Jimmy Conway and Tommy DeVito in the Italian-American crime syndicate."
    },
    {
        "id": "m21",
        "title": "Se7en",
        "genres": ["Crime", "Drama", "Mystery"],
        "description": "Two detectives, a rookie and a veteran, hunt a serial killer who uses the seven deadly sins as his motives."
    },
    {
        "id": "m22",
        "title": "City of God",
        "genres": ["Crime", "Drama"],
        "description": "In the slums of Rio, two kids' paths diverge as one struggles to become a photographer and the other a kingpin."
    },
    {
        "id": "m23",
        "title": "Life Is Beautiful",
        "genres": ["Comedy", "Drama", "Romance"],
        "description": "When an open-minded Jewish librarian and his son become victims of the Holocaust, he uses a perfect mixture of will, humor, and imagination to protect his son from the dangers around their camp."
    },
    {
        "id": "m24",
        "title": "It's a Wonderful Life",
        "genres": ["Drama", "Family", "Fantasy"],
        "description": "An angel is sent from Heaven to help a desperately frustrated businessman by showing him what life would have been like if he had never existed."
    },
    {
        "id": "m25",
        "title": "Whiplash",
        "genres": ["Drama", "Music"],
        "description": "A promising young drummer enrolls at a cut-throat music conservatory where his dreams of greatness are mentored by an instructor who will stop at nothing to realize a student's potential."
    },
    {
        "id": "m26",
        "title": "The Prestige",
        "genres": ["Drama", "Mystery", "Sci-Fi"],
        "description": "After a tragic accident, two stage magicians engage in a battle to create the ultimate illusion while sacrificing everything they have to outwit each other."
    },
    {
        "id": "m27",
        "title": "The Departed",
        "genres": ["Crime", "Drama", "Thriller"],
        "description": "An undercover cop and a mole in the police attempt to identify each other while infiltrating an Irish gang in South Boston."
    },
    {
        "id": "m28",
        "title": "Gladiator",
        "genres": ["Action", "Adventure", "Drama"],
        "description": "A former Roman General sets out to exact vengeance against the corrupt emperor who murdered his family and sent him into slavery."
    },
    {
        "id": "m29",
        "title": "Memento",
        "genres": ["Mystery", "Thriller"],
        "description": "A man with short-term memory loss attempts to track down his wife's murderer."
    },
    {
        "id": "m30",
        "title": "Apocalypse Now",
        "genres": ["Drama", "Mystery", "War"],
        "description": "A U.S. Army officer serving in Vietnam is tasked with assassinating a renegade Special Forces Colonel who sees himself as a god."
    }
]

def seed():
    print("Seeding large dataset...")
    
    # Ensure data directory exists
    if not os.path.exists('data'):
        os.makedirs('data')
        print("Created data/ directory.")

    # Write movies
    storage.write_json('movies.json', LARGE_MOVIE_DATASET)
    print(f"Seeded {len(LARGE_MOVIE_DATASET)} movies.")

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
