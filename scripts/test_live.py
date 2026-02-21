import requests
import sys
import time

BASE_URL = "http://127.0.0.1:5000"

def test_live():
    print("Testing live server at", BASE_URL)
    
    # Wait for server to be up
    for i in range(5):
        try:
            requests.get(f"{BASE_URL}/api/movies")
            break
        except requests.exceptions.ConnectionError:
            print("Waiting for server...")
            time.sleep(1)
    else:
        print("Server not reachable.")
        sys.exit(1)

    print("Server is up!")

    # 1. Register
    email = f"test_live_{int(time.time())}@example.com"
    reg_payload = {
        "name": "Live Tester",
        "email": email,
        "password": "password123"
    }
    print(f"Registering {email}...")
    resp = requests.post(f"{BASE_URL}/api/auth/register", json=reg_payload)
    if resp.status_code != 201:
        print("Registration failed:", resp.text)
        sys.exit(1)
    
    data = resp.json()
    token = data['token']
    user_id = data['user']['id']
    print("Registration successful. Token received.")

    # 2. Login
    print("Logging in...")
    resp = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": email,
        "password": "password123"
    })
    if resp.status_code != 200:
        print("Login failed:", resp.text)
        sys.exit(1)
    print("Login successful.")

    # 3. List Movies
    print("Listing movies...")
    resp = requests.get(f"{BASE_URL}/api/movies")
    if resp.status_code != 200:
        print("List movies failed:", resp.text)
        sys.exit(1)
    movies = resp.json()
    print(f"Found {len(movies)} movies.")
    if not movies:
        print("No movies found! Seed data might be missing.")
        sys.exit(1)
    
    movie_id = movies[0]['id']

    # 4. Post Review
    print(f"Posting review for movie {movie_id}...")
    review_payload = {
        "movie_id": movie_id,
        "rating": 5.0,
        "text": "Great movie!"
    }
    resp = requests.post(f"{BASE_URL}/api/reviews", json=review_payload, headers={
        "Authorization": f"Bearer {token}"
    })
    if resp.status_code != 201:
        print("Post review failed:", resp.text)
        sys.exit(1)
    print("Review posted.")

    # 5. Get Recommendations
    print(f"Getting recommendations for user {user_id}...")
    resp = requests.get(f"{BASE_URL}/api/recommendations/{user_id}")
    if resp.status_code != 200:
        print("Get recommendations failed:", resp.text)
        sys.exit(1)
    recs = resp.json()
    print(f"Received {len(recs)} recommendations.")
    
    print("\nALL TESTS PASSED!")

if __name__ == "__main__":
    test_live()
