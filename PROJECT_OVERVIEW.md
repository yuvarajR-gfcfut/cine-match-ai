# OTT Review Intelligence - Project Documentation

## 1. Project Overview
The **OTT Review Intelligence** application is a personalized movie recommendation system designed to consolidate reviews from multiple platforms and provide tailored suggestions to users. The platform features a premium, Netflix-inspired user interface with a robust backend recommendation engine.

---

## 2. Technology Stack

### Frontend (User Interface)
- **Framework**: React.js (v19) with Vite (v7) for blazing-fast performance.
- **Styling**: Tailwind CSS (v3) for responsive, utility-first design.
- **Animations**: Framer Motion for smooth transitions and hover effects.
- **Components**: Lucide React for modern, scalable icons.
- **State Management**: React Context API for global authentication state.
- **Routing**: React Router DOM (v7) for seamless client-side navigation.

### Backend (API & Logic)
- **Framework**: Flask (Python) for lightweight and flexible API endpoints.
- **Authentication**: JWT (JSON Web Tokens) for secure, stateless user sessions.
- **Security**: Bcrypt for password hashing and salt management.
- **Data Processing**: Pandas for efficient data manipulation.
- **Machine Learning**: Scikit-learn (TF-IDF Vectorizer & Cosine Similarity) for content-based recommendations.

### Data Storage
- **Format**: JSON-based file storage (Thread-safe implementation).
    - `movies.json`: Metadata for 200+ movies (Title, Description, Genres).
    - `users.json`: User credentials and profiles.
    - `reviews.json`: User-submitted ratings and text reviews.

---

## 3. Key Features

### 🎥 Content Discovery
- **Premium UI**: Dark-themed, glassmorphic interface inspired by Netflix/Hotstar.
- **Hero Section**: Immersive, full-screen featured movie banner on the homepage.
- **Horizontal Scrolling**: Movies organized by genre (Action, Sci-Fi, Comedy) in smooth-scrolling rows.
- **Dynamic Imagery**: Automatic fetching of high-quality movie posters and backdrops.

### 🤖 Intelligent Recommendations
- **"For You" Page**: A dedicated section displaying movies tailored to the user's taste.
- **Content-Based Filtering**: The AI analyzes the user's past reviews and recommends movies with similar themes, genres, and descriptions.
- **Real-Time Updates**: Recommendations refresh instantly as the user interacts with more content.

### 🔒 User Management
- **Secure Authentication**: Registration and Login flows with error handling.
- **Profile Management**: Personalized greeting and logout functionality.

### ⭐ Review System
- **Interactive Ratings**: Users can rate movies (1-5 stars) and write detailed reviews.
- **Community Feedback**: View reviews submitted by other users for any movie.

---

## 4. User Flow

1.  **Registration/Login**:
    - User lands on the Login page.
    - New users sign up with Name, Email, and Password.
    - Upon success, the user is authenticated and redirected to the Home page.

2.  **Home Page (Browse)**:
    - User sees a featured movie in the Hero section.
    - User browses movies by category (Trending, Action, Drama, etc.).
    - User hovers over a movie card to see quick details (Match %, Quality, Genres).

3.  **Movie Details**:
    - User clicks a movie card to view full details.
    - The page displays a large backdrop, synopsis, and metadata.
    - User can read existing reviews or submit their own rating and review.

4.  **Recommendations ("For You")**:
    - User navigates to the "For You" page via the Navbar.
    - The system displays a grid of movies with a "Match %" score, sorted by relevance to the user's preferences.

5.  **Logout**:
    - User clicks their profile icon in the Navbar and selects "Logout" to end the session.
