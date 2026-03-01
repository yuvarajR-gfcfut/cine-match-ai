import os
from groq import Groq
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import linear_kernel

# Initialize Groq client
client = None
if os.getenv("GROQ_API_KEY"):
    client = Groq(api_key=os.getenv("GROQ_API_KEY"))

def build_tfidf_matrix(movies):
    """
    Builds a TF-IDF matrix from movie descriptions and genres.
    Returns: vectorizer, tfidf_matrix, lookup_indices
    """
    if not movies:
        return None, None, {}

    # Combine title, genre, and description for a rich feature set
    corpus = []
    ids = []
    for m in movies:
        title = m.get('title', '')
        genre = " ".join(m.get('genres', []))
        desc = m.get('description', '')
        text = f"{title} {genre} {desc}"
        corpus.append(text)
        ids.append(m['id'])
    
    tfidf = TfidfVectorizer(stop_words='english')
    tfidf_matrix = tfidf.fit_transform(corpus)
    
    id_to_index = {movie_id: idx for idx, movie_id in enumerate(ids)}
    return tfidf, tfidf_matrix, id_to_index

def _build_user_aspect_profile(user_reviews: list) -> dict:
    """Derives which aspects a user typically praises."""
    aspect_counts = {}
    for review in user_reviews:
        if review.get('rating', 0) >= 3.0:
            for aspect, sentiment in review.get('aspects', {}).items():
                if aspect not in aspect_counts:
                    aspect_counts[aspect] = {'positive': 0, 'negative': 0}
                if sentiment == 'positive':
                    aspect_counts[aspect]['positive'] += 1
                elif sentiment == 'negative':
                    aspect_counts[aspect]['negative'] += 1

    preferred = {}
    for aspect, counts in aspect_counts.items():
        total = counts['positive'] + counts['negative']
        if total > 0 and counts['positive'] / total >= 0.6:
            preferred[aspect] = 'positive'
    return preferred

def _generate_llm_reason(movie_title, movie_desc, preferred_aspects):
    """Uses Groq to generate a personalized reason for recommendation."""
    if not client:
        return f"Based on your interest in {', '.join(preferred_aspects.keys())}."
    
    aspects_list = ", ".join(preferred_aspects.keys())
    prompt = f"""
    Movie: {movie_title}
    Description: {movie_desc}
    User Prefers: {aspects_list}
    
    Generate a very short, one-sentence personalized reason why the user might like this movie. 
    Focus on how the movie matches their preferred aspects. Be cinematic and engaging.
    Keep it under 15 words.
    """
    
    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=50,
        )
        return completion.choices[0].message.content.strip()
    except Exception:
        return f"A great match for your love of {aspects_list}!"

def _compute_aspect_bonus(movie_id: str, all_reviews: list, preferred_aspects: dict) -> float:
    """Computes an aspect-match bonus for a movie."""
    if not preferred_aspects: return 0.0
    movie_reviews = [r for r in all_reviews if r['movie_id'] == movie_id]
    if not movie_reviews: return 0.0

    match_count = 0
    for review in movie_reviews:
        for aspect in preferred_aspects:
            if review.get('aspects', {}).get(aspect) == 'positive':
                match_count += 1

    bonus = min(match_count / (len(movie_reviews) * max(len(preferred_aspects), 1)), 1.0) * 0.3
    return bonus

def get_recommendations(user_id, user_reviews, movies, top_k=10, all_reviews=None):
    """Generates aspect-aware content-based recommendations with LLM explanations."""
    if not movies: return []
    tfidf, tfidf_matrix, id_to_index = build_tfidf_matrix(movies)
    if tfidf_matrix is None: return []

    liked_movie_ids = [r['movie_id'] for r in user_reviews if r['rating'] >= 3.0]
    seen_movie_ids = set(r['movie_id'] for r in user_reviews)

    if not liked_movie_ids:
        recommendations = [m for m in movies if m['id'] not in seen_movie_ids]
        return recommendations[:top_k]

    liked_indices = [id_to_index[mid] for mid in liked_movie_ids if mid in id_to_index]
    if not liked_indices: return movies[:top_k]

    import numpy as np
    user_profile = tfidf_matrix[liked_indices].mean(axis=0)
    user_profile = np.asarray(user_profile)
    cosine_sim = linear_kernel(user_profile, tfidf_matrix).flatten()

    preferred_aspects = _build_user_aspect_profile(user_reviews)
    all_revs = all_reviews or []
    related_docs_indices = cosine_sim.argsort()[::-1]

    recommendations = []
    for idx in related_docs_indices:
        movie_id = movies[idx]['id']
        if movie_id not in seen_movie_ids:
            movie_data = movies[idx].copy()
            base_score = float(cosine_sim[idx])
            aspect_bonus = _compute_aspect_bonus(movie_id, all_revs, preferred_aspects)
            movie_data['_sim_score'] = round(base_score + aspect_bonus, 4)
            movie_data['_aspect_match'] = list(preferred_aspects.keys())
            
            # Generate LLM reason for the top 5
            if len(recommendations) < 5 and preferred_aspects:
                movie_data['recommendation_reason'] = _generate_llm_reason(
                    movie_data['title'], movie_data.get('description', ''), preferred_aspects
                )
            
            recommendations.append(movie_data)
            if len(recommendations) >= top_k:
                break

    recommendations.sort(key=lambda m: m['_sim_score'], reverse=True)
    return recommendations

def get_related_movies(movie_id, movies, top_k=8):
    """
    Finds movies related to the given movie_id based on improved genre overlap logic.
    Requirements:
    1. Exclude the selected movie itself.
    2. If selected movie has "Action", recommended movies MUST have "Action".
    3. Must have at least 2 matching genres total.
    4. Sort by matching genre count (highest first), then by latest year.
    5. Return top 8 results.
    """
    selected_movie = next((m for m in movies if m['id'] == movie_id), None)
    if not selected_movie:
        return []

    selected_genres = set(selected_movie.get('genres', []))
    has_action = "Action" in selected_genres

    related_candidates = []
    for m in movies:
        if m['id'] == movie_id:
            continue
        
        movie_genres = set(m.get('genres', []))
        common_genres = selected_genres.intersection(movie_genres)
        num_matches = len(common_genres)

        # Constraint: At least 2 matches
        if num_matches < 2:
            continue
        
        # Constraint: Mandatory "Action" match if selected movie has "Action"
        if has_action and "Action" not in movie_genres:
            continue

        # Add match count for sorting
        m_with_meta = m.copy()
        m_with_meta['_match_count'] = num_matches
        related_candidates.append(m_with_meta)

    def sort_key(m):
        # Primary: number of matching genres
        # Secondary: year
        year = 0
        try:
            year = int(m.get('year', 0))
        except (ValueError, TypeError):
            pass
        return (m['_match_count'], year)

    # Sort DESCENDING by (match_count, year)
    related_candidates.sort(key=sort_key, reverse=True)

    # Remove temporary meta key before returning
    results = []
    for m in related_candidates[:top_k]:
        m.pop('_match_count', None)
        results.append(m)

    return results

