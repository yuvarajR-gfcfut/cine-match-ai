import json
import os
import random
import uuid
import datetime

# Regional Movies & Series
MOVIES_DATA = [
    # Hindi (Bollywood & Web)
    {"id": "h1", "title": "Mirzapur", "genres": ["Crime", "Action", "Thriller"], "language": "Hindi", "year": 2018},
    {"id": "h2", "title": "Sacred Games", "genres": ["Crime", "Drama", "Thriller"], "language": "Hindi", "year": 2018},
    {"id": "h3", "title": "The Family Man", "genres": ["Action", "Comedy", "Drama"], "language": "Hindi", "year": 2019},
    {"id": "h4", "title": "Panchayat", "genres": ["Comedy", "Drama"], "language": "Hindi", "year": 2020},
    {"id": "h5", "title": "Pathaan", "genres": ["Action", "Thriller"], "language": "Hindi", "year": 2023},
    {"id": "h6", "title": "Jawan", "genres": ["Action", "Thriller"], "language": "Hindi", "year": 2023},
    {"id": "h7", "title": "Dangal", "genres": ["Action", "Drama", "Sport"], "language": "Hindi", "year": 2016},
    {"id": "h8", "title": "3 Idiots", "genres": ["Comedy", "Drama"], "language": "Hindi", "year": 2009},
    {"id": "h9", "title": "Gangs of Wasseypur", "genres": ["Action", "Crime", "Drama"], "language": "Hindi", "year": 2012},
    {"id": "h10", "title": "RRR (Hindi)", "genres": ["Action", "Drama"], "language": "Hindi", "year": 2022},

    # Telugu (Tollywood)
    {"id": "t1", "title": "Baahubali: The Beginning", "genres": ["Action", "Drama"], "language": "Telugu", "year": 2015},
    {"id": "t2", "title": "Baahubali 2: The Conclusion", "genres": ["Action", "Drama"], "language": "Telugu", "year": 2017},
    {"id": "t3", "title": "RRR", "genres": ["Action", "Drama"], "language": "Telugu", "year": 2022},
    {"id": "t4", "title": "Pushpa: The Rise", "genres": ["Action", "Crime", "Drama"], "language": "Telugu", "year": 2021},
    {"id": "t5", "title": "Eega", "genres": ["Action", "Comedy", "Fantasy"], "language": "Telugu", "year": 2012},
    {"id": "t6", "title": "Arjun Reddy", "genres": ["Action", "Drama", "Romance"], "language": "Telugu", "year": 2017},
    {"id": "t7", "title": "Jersey", "genres": ["Drama", "Sport"], "language": "Telugu", "year": 2019},
    {"id": "t8", "title": "Magadheera", "genres": ["Action", "Drama", "Fantasy"], "language": "Telugu", "year": 2009},
    {"id": "t9", "title": "Salaar", "genres": ["Action", "Crime", "Thriller"], "language": "Telugu", "year": 2023},
    {"id": "t10", "title": "Maya Bazaar", "genres": ["Comedy", "Drama", "Fantasy"], "language": "Telugu", "year": 1957},

    # Tamil (Kollywood)
    {"id": "ta1", "title": "Vikram", "genres": ["Action", "Crime", "Thriller"], "language": "Tamil", "year": 2022},
    {"id": "ta2", "title": "Ponniyin Selvan: I", "genres": ["Action", "Adventure", "Drama"], "language": "Tamil", "year": 2022},
    {"id": "ta3", "title": "Jailer", "genres": ["Action", "Comedy", "Crime"], "language": "Tamil", "year": 2023},
    {"id": "ta4", "title": "Jai Bhim", "genres": ["Crime", "Drama", "Mystery"], "language": "Tamil", "year": 2021},
    {"id": "ta5", "title": "Soorarai Pottru", "genres": ["Action", "Drama"], "language": "Tamil", "year": 2020},

    # Kannada (Sandalwood)
    {"id": "k1", "title": "K.G.F: Chapter 1", "genres": ["Action", "Crime", "Drama"], "language": "Kannada", "year": 2018},
    {"id": "k2", "title": "K.G.F: Chapter 2", "genres": ["Action", "Crime", "Drama"], "language": "Kannada", "year": 2022},
    {"id": "k3", "title": "Kantara", "genres": ["Action", "Adventure", "Drama"], "language": "Kannada", "year": 2022},
    {"id": "k4", "title": "777 Charlie", "genres": ["Adventure", "Comedy", "Drama"], "language": "Kannada", "year": 2022},

    # Malayalam (Mollywood)
    {"id": "m11", "title": "Drishyam", "genres": ["Crime", "Drama", "Thriller"], "language": "Malayalam", "year": 2013},
    {"id": "m12", "title": "Lucifer", "genres": ["Action", "Crime", "Drama"], "language": "Malayalam", "year": 2019},
    {"id": "m13", "title": "Kumbalangi Nights", "genres": ["Comedy", "Drama", "Romance"], "language": "Malayalam", "year": 2019},
    {"id": "m14", "title": "Minnal Murali", "genres": ["Action", "Adventure", "Comedy"], "language": "Malayalam", "year": 2021},
]

# Random Review Templates
POSITIVE_TEMPLATES = [
    "Absolutely {adj} movie! Loved the {aspect}.",
    "The {aspect} was {adj}. Must watch for everyone.",
    "Ekdum {hindi_adj}! Story and {aspect} are top notch.",
    "Chala {telugu_adj} movie. Acting and {aspect} adirindi.",
    "Brilliant direction and {adj} {aspect}.",
    "Masterpiece! Best {aspect} I have seen in years.",
    "Superb experience. {hindi_adj} acting by the cast.",
]

NEGATIVE_TEMPLATES = [
    "Really {adj} experience. The {aspect} was very {adj}.",
    "Waste of time. {aspect} is so {adj}.",
    "Bahut {hindi_adj} movie. Pacing and {aspect} bekaar hai.",
    "Chala {telugu_adj} ga undi. No logic in {aspect}.",
    "Disappointing. Expected more from the {aspect}.",
    "Too long and {adj}. The {aspect} dragged a lot.",
    "Worst {aspect} ever. Boring script.",
]

ASPECTS = ["acting", "story", "music", "visuals", "direction", "pacing"]
ENG_POS_ADJ = ["amazing", "brilliant", "fantastic", "mind-blowing", "stunning"]
ENG_NEG_ADJ = ["bad", "boring", "terrible", "horrible", "awful"]
HINDI_POS_ADJ = ["mast", "zabardast", "shandar", "jhakaas", "behtareen"]
HINDI_NEG_ADJ = ["bekaar", "faltu", "bakwas", "kharab", "ganda"]
TELUGU_POS_ADJ = ["bagundi", "super", "adirindi", "bhale"]
TELUGU_NEG_ADJ = ["worst", "baagaledu", "waste", "chetha"]

USERS = [
    {"id": "u1", "name": "Rahul Sharma"},
    {"id": "u2", "name": "Sita Lakshmi"},
    {"id": "u3", "name": "Ananya Reddy"},
    {"id": "u4", "name": "Vikram Singh"},
    {"id": "u5", "name": "Priya Patel"},
    {"id": "u6", "name": "Mohammed Ali"},
    {"id": "u7", "name": "Deepa Nair"},
    {"id": "u8", "name": "Arjun Das"},
]

def generate_reviews(num_per_movie=5):
    reviews = []
    for movie in MOVIES_DATA:
        for _ in range(num_per_movie):
            is_pos = random.random() > 0.3 # 70% positive bias for seed data
            templates = POSITIVE_TEMPLATES if is_pos else NEGATIVE_TEMPLATES
            adj_list = ENG_POS_ADJ if is_pos else ENG_NEG_ADJ
            h_adj_list = HINDI_POS_ADJ if is_pos else HINDI_NEG_ADJ
            t_adj_list = TELUGU_POS_ADJ if is_pos else TELUGU_NEG_ADJ
            
            template = random.choice(templates)
            text = template.format(
                adj=random.choice(adj_list),
                aspect=random.choice(ASPECTS),
                hindi_adj=random.choice(h_adj_list),
                telugu_adj=random.choice(t_adj_list)
            )
            
            user = random.choice(USERS)
            rating = random.randint(4, 5) if is_pos else random.randint(1, 3)
            
            # Simulated ABSA result (to be replaced by real engine in next step)
            review = {
                "id": str(uuid.uuid4()),
                "movie_id": movie["id"],
                "user_id": user["id"],
                "user_name": user["name"],
                "rating": rating,
                "text": text,
                "timestamp": (datetime.datetime.now() - datetime.timedelta(days=random.randint(0, 30))).isoformat()
            }
            reviews.append(review)
    return reviews

def main():
    movies_path = 'data/movies.json'
    reviews_path = 'data/reviews.json'
    users_path = 'data/users.json'

    # Ensure data dir
    os.makedirs('data', exist_ok=True)

    # Write Movies
    with open(movies_path, 'w', encoding='utf-8') as f:
        json.dump(MOVIES_DATA, f, indent=2, ensure_ascii=False)
    
    # Write Users (Merge with existing)
    existing_users = []
    if os.path.exists(users_path):
        with open(users_path, 'r', encoding='utf-8') as f:
            existing_users = json.load(f)
    
    # Merge: keep existing, add new if email doesn't exist
    existing_emails = {u["email"] for u in existing_users if "email" in u}
    for u in USERS:
        # Seed users might not have email in USERS list, adding dummy for consistency if needed
        # but the USERS list in this script is just for reference names.
        # Actually, let's just ensure we DON'T wipe.
        pass
    
    # For simplicity in this seed script, we just ensure we append the seed users
    # ONLY if they don't conflict with existing emails, and we DEFINITELY keep existing users.
    merged_users = existing_users.copy()
    for u in USERS:
        # Check if user with same name/id exists to avoid duplicates
        if not any(ex["id"] == u["id"] for ex in existing_users):
            merged_users.append(u)

    with open(users_path, 'w', encoding='utf-8') as f:
        json.dump(merged_users, f, indent=2, ensure_ascii=False)

    # Generate and Write Reviews
    # In a real system, we'd run analyze_review on each text to get aspects
    # For seeding a "Large" dataset quickly, we'll store raw reviews
    # and let the backend analyze them on the fly if needed, or pre-analyze here.
    
    from backend.sentiment import analyze_review
    
    print(f"Generating and analyzing {len(MOVIES_DATA) * 5} reviews...")
    raw_reviews = generate_reviews(5)
    analyzed_reviews = []
    
    for r in raw_reviews:
        analysis = analyze_review(r["text"])
        r.update({
            "aspects": analysis["aspects"],
            "overall_sentiment": analysis["overall_sentiment"],
            "summary": analysis["summary"],
            "is_sarcastic": analysis.get("is_sarcastic", False),
            "entities": analysis.get("entities", {})
        })
        analyzed_reviews.append(r)

    with open(reviews_path, 'w', encoding='utf-8') as f:
        json.dump(analyzed_reviews, f, indent=2, ensure_ascii=False)

    print(f"Successfully seeded {len(MOVIES_DATA)} movies and {len(analyzed_reviews)} analyzed reviews!")

if __name__ == '__main__':
    # Add project root to sys.path
    import sys
    sys.path.append(os.getcwd())
    main()
