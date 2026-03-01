import pytest
from backend.recommender import get_recommendations, build_tfidf_matrix, get_related_movies

def test_tfidf_matrix_build():
    movies = [
        {"id": "1", "title": "Action Movie", "genres": ["Action"], "description": "Explosions and fights"},
        {"id": "2", "title": "Romance Movie", "genres": ["Romance"], "description": "Love and hearts"},
    ]
    tfidf, matrix, index_map = build_tfidf_matrix(movies)
    assert matrix.shape[0] == 2
    assert len(index_map) == 2
    assert index_map["1"] == 0

def test_recommendation_logic():
    movies = [
        {"id": "m1", "title": "Space War", "genres": ["Sci-Fi"], "description": "Space battles"},
        {"id": "m2", "title": "Star Battle", "genres": ["Sci-Fi"], "description": "War in stars"},
        {"id": "m3", "title": "Love Story", "genres": ["Romance"], "description": "A couple falls in love"},
    ]
    
    # User likes m1 (Space War)
    user_reviews = [
        {"movie_id": "m1", "rating": 5.0}
    ]
    
    # Should recommend m2 (Star Battle) over m3 (Love Story)
    recs = get_recommendations("u1", user_reviews, movies, top_k=2)
    
    # Top rec should be m2 because it's also Sci-Fi/Space
    assert len(recs) > 0
    assert recs[0]['id'] == "m2"
    assert '_sim_score' in recs[0]

def test_get_related_movies():
    movies = [
        {"id": "1", "title": "Action 1", "genres": ["Action"], "language": "Hindi", "year": 2020},
        {"id": "2", "title": "Action 2", "genres": ["Action"], "language": "Hindi", "year": 2021},
        {"id": "3", "title": "Action 3", "genres": ["Action"], "language": "English", "year": 2022},
        {"id": "4", "title": "Drama 1", "genres": ["Drama"], "language": "Hindi", "year": 2023},
    ]
    
    # Related to movie "1" (Action, Hindi, 2020)
    # Matching genres: 2, 3
    # Same language: 2
    # Latest year: 3 (2022) vs 2 (2021)
    # Order should be: 2 (same language), 3 (latest year)
    
    related = get_related_movies("1", movies)
    
    assert len(related) == 2
    assert related[0]['id'] == "2" # Same language first
    assert related[1]['id'] == "3" # Different language but same genre
