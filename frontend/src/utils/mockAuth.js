/**
 * Mock Auth Service
 * Simulates a backend database using localStorage for the 'users' collection.
 */

const USERS_KEY = 'mock_users';
const CURRENT_USER_KEY = 'user';
const TOKEN_KEY = 'token';

// Helper to get all users
const getUsers = () => {
    const users = localStorage.getItem(USERS_KEY);
    return users ? JSON.parse(users) : [];
};

// Helper to save users
const saveUsers = (users) => {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const mockLogin = async (email, password) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const users = getUsers();
            const user = users.find(u => u.email === email && u.password === password);

            if (user) {
                const token = 'mock-jwt-token-' + Date.now();
                const safeUser = { id: user.id, name: user.name, email: user.email };
                resolve({
                    data: {
                        user: safeUser,
                        token: token
                    }
                });
            } else {
                reject({
                    response: {
                        data: {
                            error: 'Invalid email or password'
                        }
                    }
                });
            }
        }, 800); // Simulate network delay
    });
};

export const mockRegister = async (name, email, password) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const users = getUsers();

            if (users.find(u => u.email === email)) {
                reject({
                    response: {
                        data: {
                            error: 'User already exists'
                        }
                    }
                });
                return;
            }

            const newUser = {
                id: Date.now(), // Simple ID generation
                name,
                email,
                password // In a real app, never store passwords plain text!
            };

            users.push(newUser);
            saveUsers(users);

            const token = 'mock-jwt-token-' + Date.now();
            const safeUser = { id: newUser.id, name: newUser.name, email: newUser.email };

            resolve({
                data: {
                    user: safeUser,
                    token: token
                }
            });
        }, 800);
    });
};

// ============================================================
// CLIENT-SIDE ABSA ENGINE (mirrors backend/sentiment.py logic)
// ============================================================

const ASPECTS = {
    acting: ['acting', 'actor', 'actress', 'performance', 'cast', 'casting', 'character', 'role', 'dialogue', 'emotions', 'expression'],
    story: ['story', 'plot', 'script', 'storyline', 'narrative', 'writing', 'twist', 'ending', 'climax', 'beginning'],
    music: ['music', 'songs', 'song', 'soundtrack', 'bgm', 'score', 'background score', 'singer', 'melody', 'audio', 'sound'],
    direction: ['direction', 'director', 'directing', 'filmmaking', 'editing', 'pacing', 'pace', 'narration', 'cinematography'],
    visuals: ['visuals', 'vfx', 'effects', 'cgi', 'camera', 'photography', 'sets', 'costumes', 'production design'],
};

const POSITIVE_WORDS = new Set([
    'good', 'great', 'excellent', 'amazing', 'awesome', 'brilliant', 'fantastic', 'wonderful',
    'outstanding', 'superb', 'best', 'beautiful', 'perfect', 'loved', 'love', 'enjoyed',
    'incredible', 'stunning', 'impressive', 'terrific', 'phenomenal', 'exceptional', 'masterpiece',
    'flawless', 'gripping', 'thrilling', 'entertaining', 'captivating', 'breathtaking',
    'inspiring', 'heartwarming', 'touching', 'engaging', 'riveting', 'powerful', 'epic',
    'recommended', 'liked', 'like', 'appreciate', 'fascinating', 'refreshing', 'enjoyable',
    'super', 'nice', 'fine', 'decent', 'cool', 'bravo',
]);

const NEGATIVE_WORDS = new Set([
    'bad', 'worst', 'terrible', 'horrible', 'boring', 'poor', 'awful', 'disappointing',
    'disappointed', 'waste', 'slow', 'dull', 'weak', 'pathetic', 'forgettable', 'mediocre',
    'average', 'lacking', 'nonsense', 'useless', 'stupid', 'ridiculous', 'absurd',
    'predictable', 'cliche', 'overrated', 'failed', 'failure', 'ruined', 'rubbish',
    'trash', 'hated', 'hate', 'dislike', 'dragged', 'dragging', 'confusing',
]);

const NEGATION_WORDS = new Set(["not", "no", "never", "nothing", "barely", "hardly", "didn't", "doesn't", "isn't", "wasn't"]);

const HINGLISH_MAP = {
    'bahut acha': 'very good', 'bahut badhiya': 'very good', 'mast': 'great',
    'zabardast': 'excellent', 'shandar': 'brilliant', 'kamaal': 'amazing',
    'behtareen': 'best', 'bahut bura': 'very bad', 'bekaar': 'terrible',
    'faltu': 'useless', 'bakwas': 'nonsense', 'kharab': 'bad',
    'chala bagundi': 'very good', 'bagundi': 'good', 'adirindi': 'amazing',
    'chala worst': 'very bad', 'baagaledu': 'not good',
    'acha': 'good', 'achcha': 'good', 'ekdum': 'very',
};

function _cleanText(text) {
    let t = text.toLowerCase();
    Object.entries(HINGLISH_MAP).forEach(([k, v]) => { t = t.replace(new RegExp(k, 'g'), v); });
    // Remove non-ASCII (emojis etc.)
    t = t.replace(/[^\x00-\x7F]/g, ' ');
    // Remove special chars
    t = t.replace(/[^a-z0-9\s''-]/g, ' ');
    return t.replace(/\s+/g, ' ').trim();
}

function _sentimentInWindow(tokens, idx, windowSize = 6) {
    const start = Math.max(0, idx - windowSize);
    const end = Math.min(tokens.length, idx + windowSize + 1);
    const window = tokens.slice(start, end);
    const negated = window.some(t => NEGATION_WORDS.has(t));
    const pos = window.filter(t => POSITIVE_WORDS.has(t)).length;
    const neg = window.filter(t => NEGATIVE_WORDS.has(t)).length;
    if (pos === 0 && neg === 0) return 'neutral';
    const raw = pos >= neg ? 'positive' : 'negative';
    if (negated) return raw === 'positive' ? 'negative' : 'positive';
    return raw;
}

function _extractAspects(cleanedText) {
    const tokens = cleanedText.split(' ');
    const results = {};
    Object.entries(ASPECTS).forEach(([aspect, keywords]) => {
        tokens.forEach((token, i) => {
            if (keywords.includes(token)) {
                const sentiment = _sentimentInWindow(tokens, i);
                if (!(aspect in results)) results[aspect] = sentiment;
                else if (results[aspect] === 'neutral') results[aspect] = sentiment;
            }
        });
    });
    return results;
}

function _overallSentiment(cleanedText) {
    const tokens = cleanedText.split(' ');
    let pos = 0, neg = 0, negated = false;
    tokens.forEach(t => {
        if (NEGATION_WORDS.has(t)) { negated = true; return; }
        if (POSITIVE_WORDS.has(t)) { negated ? neg++ : pos++; negated = false; }
        else if (NEGATIVE_WORDS.has(t)) { negated ? pos++ : neg++; negated = false; }
        else negated = false;
    });
    if (pos > neg) return 'positive';
    if (neg > pos) return 'negative';
    return 'neutral';
}

function _generateSummary(aspects, overall) {
    const pos = Object.entries(aspects).filter(([, s]) => s === 'positive').map(([a]) => a);
    const neg = Object.entries(aspects).filter(([, s]) => s === 'negative').map(([a]) => a);
    if (pos.length === 0 && neg.length === 0) {
        return overall === 'positive' ? 'Overall a positive experience.' :
            overall === 'negative' ? 'Overall a disappointing watch.' : 'A mixed bag overall.';
    }
    const parts = [];
    if (pos.length > 0) parts.push(`Good ${pos.join(', ')}`);
    if (neg.length > 0) parts.push(`${parts.length > 0 ? 'but poor' : 'Poor'} ${neg.join(', ')}`);
    return parts.join(' ') + '.';
}

export function analyzeReview(text) {
    const cleaned = _cleanText(text);
    const aspects = _extractAspects(cleaned);
    const overall = _overallSentiment(cleaned);
    const summary = _generateSummary(aspects, overall);
    return { aspects, overall_sentiment: overall, summary };
}

// ============================================================
// MOCK MOVIES — used as fallback when backend is unavailable
// ============================================================

const MOCK_MOVIES = [
    { id: 'm1', title: 'RRR', description: 'An epic action drama about two legendary Indian freedom fighters and their fictional friendship.', genres: ['Action', 'Drama', 'Adventure'], rating: 4.8, year: 2022, language: 'Telugu' },
    { id: 'm2', title: 'KGF Chapter 2', description: 'Rocky takes control of the Kolar Gold Fields and must face new threats from all sides.', genres: ['Action', 'Drama', 'CRIME'], rating: 4.6, year: 2022, language: 'Kannada' },
    { id: 'm3', title: 'Baahubali: The Beginning', description: 'In ancient India, an adventurous and fearless man becomes involved in a decades-old feud.', genres: ['Action', 'Drama', 'Adventure'], rating: 4.7, year: 2015, language: 'Telugu' },
    { id: 'm4', title: 'Pushpa: The Rise', description: 'A laborer rises through the ranks of a red sandalwood smuggling syndicate in the hills of Seshachalam.', genres: ['Action', 'Drama', 'CRIME'], rating: 4.4, year: 2021, language: 'Telugu' },
    { id: 'm5', title: 'Mirzapur', description: 'A thrilling web series about the power struggle, crime, and corruption in the Purvanchal region of Uttar Pradesh.', genres: ['CRIME', 'Drama', 'Thriller'], rating: 4.7, year: 2018, language: 'Hindi' },
    { id: 'm6', title: 'Sacred Games', description: 'A link in the chain brings together a cynical cop and a crime lord in a story involving the future of Mumbai.', genres: ['CRIME', 'Thriller', 'Drama'], rating: 4.5, year: 2018, language: 'Hindi' },
    { id: 'm7', title: 'Panchayat', description: 'An engineering graduate reluctantly takes a job as secretary of a rural village panchayat, finding a new perspective on life.', genres: ['Comedy', 'Drama'], rating: 4.9, year: 2020, language: 'Hindi' },
    { id: 'm8', title: 'The Family Man', description: 'A middle-class man works as a senior analyst for a special cell of the National Investigation Agency.', genres: ['Action', 'Drama', 'Thriller'], rating: 4.8, year: 2019, language: 'Hindi' },
    { id: 'm9', title: 'Oppenheimer', description: 'The story of J. Robert Oppenheimer\'s role in the development of the atomic bomb during World War II.', genres: ['Drama', 'Sci-Fi', 'History'], rating: 4.8, year: 2023, language: 'English' },
    { id: 'm10', title: 'Interstellar', description: 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity\'s survival.', genres: ['Sci-Fi', 'Drama', 'Adventure'], rating: 4.9, year: 2014, language: 'English' },
    { id: 'm11', title: 'Stranger Things', description: 'A group of kids in a small town uncover supernatural mysteries and secret government exploits.', genres: ['Sci-Fi', 'Drama', 'Horror'], rating: 4.7, year: 2016, language: 'English' },
    { id: 'm12', title: 'Breaking Bad', description: 'A high school chemistry teacher turned methamphetamine producer partners with a former student.', genres: ['CRIME', 'Drama', 'Thriller'], rating: 5.0, year: 2008, language: 'English' },
    { id: 'm13', title: 'Kantara', description: 'A conflict between a forest officer and a local tribal man over the lands granted to the tribals long ago.', genres: ['Action', 'Drama', 'Thriller'], rating: 4.7, year: 2022, language: 'Kannada' },
    { id: 'm14', title: 'Vikram', description: 'A special agent is tasked with tracking down a group of masked vigilantes that are killing off police officers in Chennai.', genres: ['Action', 'CRIME', 'Thriller'], rating: 4.5, year: 2022, language: 'Tamil' },
    { id: 'm15', title: 'Scam 1992', description: 'The story of Harshad Mehta, a stockbroker who took the stock market to dizzying heights and his catastrophic downfall.', genres: ['Drama', 'CRIME', 'History'], rating: 4.9, year: 2020, language: 'Hindi' },
    { id: 'm16', title: 'Avatar', description: 'A paraplegic Marine dispatched to the moon Pandora on a unique mission becomes torn between following his orders and protecting the world he feels is his home.', genres: ['Sci-Fi', 'Action', 'Adventure'], rating: 4.5, year: 2009, language: 'English' },
];

export const mockGetMovies = async () => {
    return new Promise((resolve) => {
        setTimeout(() => resolve({ data: MOCK_MOVIES }), 300);
    });
};

const REVIEWS_KEY = 'mock_reviews';

const getLocalReviews = () => {
    const reviews = localStorage.getItem(REVIEWS_KEY);
    return reviews ? JSON.parse(reviews) : [];
};

const saveLocalReviews = (reviews) => {
    localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
};

export const mockGetReviews = async (movieId) => {
    return new Promise((resolve) => {
        setTimeout(() => {
            const allReviews = getLocalReviews();
            const movieReviews = allReviews.filter(r => r.movie_id === movieId);
            // Sort by newest first
            movieReviews.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            resolve({ data: movieReviews });
        }, 500);
    });
};

export const mockPostReview = async (movieId, rating, text) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const userJson = localStorage.getItem('user');
            if (!userJson) {
                reject({ response: { data: { error: 'User not logged in' } } });
                return;
            }

            const user = JSON.parse(userJson);
            const allReviews = getLocalReviews();

            // Run ABSA on the review text
            const analysis = analyzeReview(text);

            const newReview = {
                id: Date.now(),
                movie_id: movieId,
                user_id: user.id,
                user_name: user.name,
                rating: parseInt(rating),
                text: text,
                created_at: new Date().toISOString(),
                // ABSA Enrichment
                aspects: analysis.aspects,
                overall_sentiment: analysis.overall_sentiment,
                summary: analysis.summary,
            };

            allReviews.push(newReview);
            saveLocalReviews(allReviews);

            resolve({ data: { message: 'Review posted successfully', review: newReview } });
        }, 800);
    });
};
