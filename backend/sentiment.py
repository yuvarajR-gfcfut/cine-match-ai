"""
Aspect-Based Sentiment Analysis (ABSA) Engine — v3
====================================================
Abstract-aligned implementation for the OTT Review Intelligence System.

Implements (per academic abstract):
  1.  Multilingual preprocessing — Hinglish/Tenglish normalization, emoji/slang handling
  2.  Aspect-level sentiment (story, acting, pacing, music, direction, visuals)
  3.  Per-aspect sentiment scoring with negation handling
  4.  Transformer-based sentiment via XLM-R / mBERT (optional; lexicon fallback)
  5.  Abstractive-style review summarization
  6.  Sarcasm detection (irony phrases, contrast pairs, punctuation, caps)
  7.  Named Entity Recognition  — actors, show titles, episode references
  8.  SHAP-style keyword influence highlighting (explainability)
  9.  Platform-level sentiment trend aggregation (dashboard analytics)

Dependencies: pure Python + re  (transformers/torch optional for XLM-R layer)
"""

import re
import random
import os
import json
from groq import Groq

# Initialize Groq client
client = None
if os.getenv("GROQ_API_KEY"):
    client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# ---------------------------------------------------------------------------
# 1. Multilingual normalization: Hindi / Telugu sentiment words → English
# ---------------------------------------------------------------------------
HINGLISH_MAP = {
    # Hindi & Common Slang
    'bahut acha': 'very good', 'bahut accha': 'very good', 'bahut badhiya': 'very good',
    'mast': 'great', 'zabardast': 'excellent', 'shandar': 'brilliant',
    'kamaal': 'amazing', 'behtareen': 'best', 'superb hai': 'superb',
    'ekdum': 'totally', 'bindaas': 'great', 'jhakaas': 'awesome',
    'bahut bura': 'very bad', 'bekaar': 'terrible', 'faltu': 'useless',
    'bakwas': 'nonsense', 'kharab': 'bad', 'worst hai': 'worst',
    'bekar': 'worthless', 'ganda': 'awful', 'boring tha': 'was boring',
    'kadak': 'excellent', 'paisa vasool': 'worth it', 'ghatiya': 'pathetic',
    # Telugu
    'chala bagundi': 'very good', 'bagundi': 'good', 'super ga': 'super',
    'meeru': 'excellent', 'adirindi': 'amazing', 'bhale': 'nice',
    'konchem': 'somewhat', 'chala': 'very', 'chala worst': 'very bad',
    'worst ga': 'very bad', 'baagaledu': 'not good', 'ledu': 'not there',
    'waste ga': 'very wasteful', 'arachakam': 'mind-blowing',
    # Tamil
    'nalla': 'good', 'romba nalla': 'very good', 'arumai': 'excellent',
    'super-ah': 'super', 'mosam': 'bad', 'mokka': 'boring', 'semma': 'awesome',
    # Kannada
    'chennagide': 'good', 'tumba chennagide': 'very good', 'sakkat': 'amazing',
    'olle': 'good', 'waste idhu': 'this is waste',
    # Malayalam
    'adipoli': 'awesome', 'polichu': 'brilliant', 'nallathaanu': 'it is good',
    'bore': 'boring',
    # Marathi
    'lai bhari': 'excellent', 'ek nambar': 'top notch',
}

# Common SMS/slang normalization
SLANG_MAP = {
    'omg': 'oh my god', 'lol': 'laughing', 'tbh': 'to be honest',
    'ngl': 'not gonna lie', 'imo': 'in my opinion', 'imho': 'in my humble opinion',
    'tho': 'though', 'kinda': 'kind of', 'gonna': 'going to', 'wanna': 'want to',
    'cuz': 'because', 'bcuz': 'because', 'luv': 'love', 'gr8': 'great',
    'b4': 'before', '2': 'to', 'u': 'you', 'ur': 'your', 'r': 'are',
    'didnt': "didn't", 'wasnt': "wasn't", 'isnt': "isn't",
}

# Emoji → sentiment text
EMOJI_MAP = {
    '❤️': ' love ', '😍': ' amazing ', '😊': ' good ', '👍': ' good ',
    '🔥': ' excellent ', '⭐': ' star ', '💯': ' perfect ', '😢': ' sad ',
    '😭': ' very sad ', '👎': ' bad ', '😡': ' angry ', '🤮': ' terrible ',
    '💔': ' disappointing ', '😴': ' boring ', '🥱': ' boring ', '🎉': ' great ',
    '✨': ' brilliant ', '😱': ' shocking ', '😮': ' surprising ', '🙄': ' unimpressed ',
}

# ---------------------------------------------------------------------------
# 2. Aspect keyword groups  — abstract specifies: story, acting, pacing, music
#    (direction and visuals retained as supplementary aspects)
# ---------------------------------------------------------------------------
ASPECTS = {
    'acting': [
        'acting', 'actor', 'actress', 'performance', 'cast', 'casting',
        'lead', 'protagonist', 'character', 'role', 'dialogue',
        'emotions', 'expression', 'delivery',
    ],
    'story': [
        'story', 'plot', 'script', 'storyline', 'narrative', 'writing',
        'twist', 'ending', 'beginning', 'climax', 'screenplay', 'episode',
        'subplot', 'arc', 'conflict', 'premise',
    ],
    'pacing': [                                  # ← standalone (abstract requirement)
        'pacing', 'pace', 'rhythm', 'flow', 'rushed', 'dragged',
        'dragging', 'slow', 'fast', 'abrupt', 'sluggish', 'brisk',
        'tempo', 'runtime', 'too long', 'too short',
    ],
    'music': [
        'music', 'songs', 'song', 'soundtrack', 'background score', 'bgm',
        'score', 'singer', 'melody', 'album', 'audio', 'sound', 'beats',
    ],
    'direction': [
        'direction', 'director', 'directing', 'vision', 'filmmaking',
        'cinematography', 'editing', 'narration', 'craft',
    ],
    'visuals': [
        'visuals', 'vfx', 'effects', 'cgi', 'cinematography', 'camera',
        'photography', 'sets', 'costumes', 'production design', 'beautiful',
    ],
}

# ---------------------------------------------------------------------------
# 3. Sentiment lexicons
# ---------------------------------------------------------------------------
POSITIVE_WORDS = {
    'good', 'great', 'excellent', 'amazing', 'awesome', 'brilliant',
    'fantastic', 'wonderful', 'outstanding', 'superb', 'best', 'beautiful',
    'perfect', 'loved', 'love', 'enjoyed', 'enjoy', 'incredible', 'stunning',
    'impressive', 'terrific', 'marvelous', 'phenomenal', 'exceptional',
    'masterpiece', 'flawless', 'gripping', 'thrilling', 'entertaining',
    'captivating', 'breathtaking', 'inspiring', 'heartwarming', 'touching',
    'engaging', 'riveting', 'powerful', 'epic', 'top', 'worth', 'recommended',
    'liked', 'like', 'appreciate', 'fascinating', 'refreshing', 'enjoyable',
    'brisk', 'fast', 'crisp', 'tight', 'solid', 'sharp',
    'super', 'nice', 'fine', 'decent', 'cool', 'exciting', 'winner', 'hit',
    'classic', 'must-watch', 'magical', 'lovely', 'pleased', 'bravo',
}

NEGATIVE_WORDS = {
    'bad', 'worst', 'terrible', 'horrible', 'boring', 'poor', 'awful',
    'disappointing', 'disappointed', 'waste', 'slow', 'dull', 'weak',
    'pathetic', 'forgettable', 'mediocre', 'average', 'below', 'lacking',
    'nonsense', 'useless', 'stupid', 'ridiculous', 'absurd',
    'predictable', 'cliche', 'overrated', 'failed', 'failure', 'ruined',
    'rubbish', 'trash', 'sucks', 'hated', 'hate', 'dislike',
    'dragged', 'dragging', 'confusing', 'confused', 'rushed', 'sluggish',
    'abrupt', 'long', 'repetitive', 'draggy',
}

NEGATION_WORDS = {
    'not', 'no', 'never', 'nothing', 'without', "didn't", "doesn't",
    "isn't", "wasn't", "couldn't", "wouldn't", "shouldn't", "barely",
    "hardly", "neither", "nor", "didnt", "wasnt", "isnt",
}


# ---------------------------------------------------------------------------
# 4. Text Cleaning  — handles emojis, slang, Hinglish, code-mixed text
# ---------------------------------------------------------------------------
def clean_text(text: str) -> str:
    """
    Multi-layer text normalization:
    1. Emoji substitution (before lowercasing to preserve emoji bytes)
    2. Lowercase
    3. Hinglish/Tenglish phrase normalization
    4. Slang/abbreviation normalization
    5. Special character removal (preserve apostrophes)
    6. Whitespace collapse
    """
    # Step 1: Replace emojis
    for emoji, replacement in EMOJI_MAP.items():
        text = text.replace(emoji, replacement)
    # Step 2: Lowercase
    text = text.lower()
    # Step 3: Hinglish normalization (phrases first, longest first)
    for phrase in sorted(HINGLISH_MAP, key=len, reverse=True):
        text = text.replace(phrase, HINGLISH_MAP[phrase])
    # Step 4: Slang normalization (word boundary)
    for slang, expansion in SLANG_MAP.items():
        text = re.sub(r'\b' + re.escape(slang) + r'\b', expansion, text)
    # Step 5: Drop non-ASCII (residual emojis / diacritics)
    text = text.encode('ascii', 'ignore').decode('ascii')
    # Step 6: Keep letters, digits, spaces, apostrophes, hyphens
    text = re.sub(r"[^a-z0-9\s''-]", ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text


# ---------------------------------------------------------------------------
# 5. Transformer-based sentiment layer (XLM-R / mBERT)
#    Optional — gracefully falls back to lexicon if not installed.
# ---------------------------------------------------------------------------
_TRANSFORMER_PIPELINE = None
_TRANSFORMER_AVAILABLE = False

def _load_transformer():
    """
    Lazily loads the multilingual XLM-RoBERTa sentiment pipeline.
    Model: cardiffnlp/twitter-xlm-roberta-base-sentiment  (multilingual, compact)
    Falls back silently if `transformers` / `torch` are absent.
    """
    global _TRANSFORMER_PIPELINE, _TRANSFORMER_AVAILABLE
    if _TRANSFORMER_PIPELINE is not None:
        return
    try:
        from transformers import pipeline  # type: ignore
        _TRANSFORMER_PIPELINE = pipeline(
            task='text-classification',
            model='cardiffnlp/twitter-xlm-roberta-base-sentiment',
            truncation=True,
            max_length=512,
        )
        _TRANSFORMER_AVAILABLE = True
    except Exception:
        _TRANSFORMER_AVAILABLE = False


def transformer_sentiment(text: str) -> str:
    """
    Run XLM-R / mBERT sentiment classification on raw text.
    Returns: 'positive' | 'negative' | 'neutral'
    Falls back to lexicon-based detection if transformers unavailable.
    """
    _load_transformer()
    if not _TRANSFORMER_AVAILABLE or not _TRANSFORMER_PIPELINE:
        return _overall_sentiment(clean_text(text))
    try:
        result = _TRANSFORMER_PIPELINE(text[:512])[0]
        label  = result['label'].lower()
        # Map model-specific labels → canonical
        if 'positive' in label or label == 'pos':
            return 'positive'
        if 'negative' in label or label == 'neg':
            return 'negative'
        return 'neutral'
    except Exception:
        return _overall_sentiment(clean_text(text))


# ---------------------------------------------------------------------------
# 6. Per-aspect sentiment extraction
# ---------------------------------------------------------------------------
def _get_sentiment_in_window(tokens: list, aspect_idx: int, window: int = 6) -> str:
    start = max(0, aspect_idx - window)
    end   = min(len(tokens), aspect_idx + window + 1)
    window_tokens = tokens[start:end]
    negated   = any(t in NEGATION_WORDS for t in window_tokens)
    pos_count = sum(1 for t in window_tokens if t in POSITIVE_WORDS)
    neg_count = sum(1 for t in window_tokens if t in NEGATIVE_WORDS)
    if pos_count == 0 and neg_count == 0:
        return 'neutral'
    raw = 'positive' if pos_count >= neg_count else 'negative'
    if negated:
        return 'negative' if raw == 'positive' else 'positive'
    return raw


def extract_aspects(text: str) -> dict:
    """Returns {aspect: sentiment} for each mentioned aspect in the cleaned text."""
    tokens  = text.split()
    results = {}
    for aspect, keywords in ASPECTS.items():
        for i, token in enumerate(tokens):
            if token in keywords:
                sentiment = _get_sentiment_in_window(tokens, i)
                if aspect not in results:
                    results[aspect] = sentiment
                elif results[aspect] == 'neutral':
                    results[aspect] = sentiment
                elif sentiment == 'positive' and results[aspect] == 'negative':
                    results[aspect] = 'mixed'
                elif sentiment == 'negative' and results[aspect] == 'positive':
                    results[aspect] = 'mixed'
    return results


# ---------------------------------------------------------------------------
# 7. Lexicon-based overall sentiment (used as fallback)
# ---------------------------------------------------------------------------
def _overall_sentiment(text: str) -> str:
    tokens  = text.split()
    negated = False
    pos_count = neg_count = 0
    for token in tokens:
        if token in NEGATION_WORDS:
            negated = True
            continue
        if token in POSITIVE_WORDS:
            neg_count += 1 if negated else 0
            pos_count += 0 if negated else 1
            negated = False
        elif token in NEGATIVE_WORDS:
            pos_count += 1 if negated else 0
            neg_count += 0 if negated else 1
            negated = False
        else:
            negated = False
    if pos_count > neg_count:
        return 'positive'
    elif neg_count > pos_count:
        return 'negative'
    return 'neutral'


# ---------------------------------------------------------------------------
# 8. Abstractive-style Summary Generation
#    Richer sentence templates that vary in phrasing to feel more natural.
# ---------------------------------------------------------------------------

_POS_OPENERS = [
    "Viewers praised the {aspects}.",
    "The {aspects} received strong appreciation.",
    "Standout elements include the {aspects}.",
    "Audience response was highly positive for the {aspects}.",
]

_NEG_OPENERS = [
    "However, the {aspects} left much to be desired.",
    "Criticism was directed at the {aspects}.",
    "The {aspects} were seen as weak links.",
    "Viewers were disappointed by the {aspects}.",
]

_MIXED_PHRASES = [
    "Opinions were divided on the {aspects}.",
    "The {aspects} drew a mixed response.",
    "There were conflicting views on the {aspects}.",
]

_OVERALL_DEFAULTS = {
    'positive': [
        "Overall, the content delivered an engaging and satisfying experience.",
        "Viewers largely left with a positive impression.",
        "A well-rounded watch that resonated with its audience.",
    ],
    'negative': [
        "Overall, the content failed to meet audience expectations.",
        "Viewers found the experience largely disappointing.",
        "A largely underwhelming offering that missed the mark.",
    ],
    'neutral': [
        "The content elicited a mixed response from the audience.",
        "A middle-of-the-road experience — neither outstanding nor terrible.",
        "Viewers had varied opinions, suggesting an inconsistent execution.",
    ],
}


def generate_summary(aspects: dict, overall: str) -> str:
    """
    Generates a natural, varied abstractive-style summary sentence.
    Selects different templates on each call for diversity.
    """
    pos_aspects   = [a for a, s in aspects.items() if s == 'positive']
    neg_aspects   = [a for a, s in aspects.items() if s == 'negative']
    mixed_aspects = [a for a, s in aspects.items() if s == 'mixed']

    if not pos_aspects and not neg_aspects and not mixed_aspects:
        return random.choice(_OVERALL_DEFAULTS.get(overall, _OVERALL_DEFAULTS['neutral']))

    sentences = []

    if pos_aspects:
        aspect_str = ' and '.join(pos_aspects) if len(pos_aspects) <= 2 else \
                     ', '.join(pos_aspects[:-1]) + ', and ' + pos_aspects[-1]
        sentences.append(random.choice(_POS_OPENERS).format(aspects=aspect_str))

    if neg_aspects:
        aspect_str = ' and '.join(neg_aspects) if len(neg_aspects) <= 2 else \
                     ', '.join(neg_aspects[:-1]) + ', and ' + neg_aspects[-1]
        sentences.append(random.choice(_NEG_OPENERS).format(aspects=aspect_str))

    if mixed_aspects:
        aspect_str = ' and '.join(mixed_aspects)
        sentences.append(random.choice(_MIXED_PHRASES).format(aspects=aspect_str))

    return ' '.join(sentences)


# ---------------------------------------------------------------------------
# 9. Aggregate aspects for a movie (from multiple reviews)
# ---------------------------------------------------------------------------
def aggregate_aspect_scores(reviews: list) -> dict:
    """
    Aggregates aspect sentiment counts across multiple reviews.
    Returns: {aspect: {positive, negative, neutral, mixed, score}}
    """
    aggregated: dict = {}
    for review in reviews:
        # Track overall sentiment as a special category
        overall = review.get('overall_sentiment', 'neutral')
        if 'overall' not in aggregated:
            aggregated['overall'] = {'positive': 0, 'negative': 0, 'neutral': 0, 'mixed': 0}
        if overall in aggregated['overall']:
            aggregated['overall'][overall] += 1

        for aspect, sentiment in review.get('aspects', {}).items():
            if aspect not in aggregated:
                aggregated[aspect] = {'positive': 0, 'negative': 0, 'neutral': 0, 'mixed': 0}
            if sentiment in aggregated[aspect]:
                aggregated[aspect][sentiment] += 1

    for aspect, counts in aggregated.items():
        total = counts['positive'] + counts['negative']
        aggregated[aspect]['score'] = round(counts['positive'] / total, 2) if total > 0 else 0.5
    return aggregated


# ---------------------------------------------------------------------------
# 10. Sarcasm Detection
# ---------------------------------------------------------------------------
SARCASM_IRONY_PHRASES = [
    'yeah right', 'oh sure', 'totally amazing', 'what a great',
    'absolutely brilliant', 'oh wow', 'best movie ever not', 'very original',
    'so deep', 'mind blowing for sure', 'must watch not',
]

SARCASM_CONTRAST_PAIRS = [
    ('brilliant', 'waste'), ('amazing', 'boring'), ('great', 'terrible'),
    ('love', 'never again'), ('masterpiece', 'awful'), ('excellent', 'rubbish'),
    ('fantastic', 'disaster'), ('wonderful', 'pathetic'),
    ('outstanding', 'forgettable'), ('perfect', 'waste'),
]


def detect_sarcasm(text: str) -> dict:
    """
    Rule-based sarcasm detection.
    Signals: irony phrases, sentiment contrast pairs within 8-token window,
             excessive punctuation with mixed sentiment, emphatic ALL-CAPS words.
    Returns: {is_sarcastic, confidence, signals}
    """
    lowered = text.lower()
    tokens  = lowered.split()
    signals = []
    score   = 0.0

    # Signal 1: Irony / sarcasm marker phrases
    for phrase in SARCASM_IRONY_PHRASES:
        if phrase in lowered:
            signals.append(f'Irony phrase detected: "{phrase}"')
            score += 0.4
            break

    # Signal 2: Sentiment contrast within 8-token window
    for pos_word, neg_word in SARCASM_CONTRAST_PAIRS:
        if pos_word not in tokens:
            continue
        pos_idx = tokens.index(pos_word)
        window  = tokens[max(0, pos_idx - 8): pos_idx + 9]
        if any(neg_word.split()[0] in w for w in window):
            signals.append(f'Sentiment contrast: "{pos_word}" near "{neg_word}"')
            score += 0.35
            break

    # Signal 3: Excessive exclamation with mixed sentiment
    excl = text.count('!')
    if excl >= 3:
        has_pos = any(w in lowered for w in POSITIVE_WORDS)
        has_neg = any(w in lowered for w in NEGATIVE_WORDS)
        if has_pos and has_neg:
            signals.append(f'Excessive punctuation ({excl}!) with mixed sentiment')
            score += 0.25

    # Signal 4: All-caps emphatic words (ironic stress)
    caps = re.findall(r'\b[A-Z]{3,}\b', text)
    if len(caps) >= 2:
        signals.append(f'Emphatic capitalization: {", ".join(caps[:3])}')
        score += 0.2

    confidence = min(round(score, 2), 1.0)
    return {
        'is_sarcastic': confidence >= 0.35,
        'confidence':   confidence,
        'signals':      signals,
    }


# ---------------------------------------------------------------------------
# 11. Named Entity Recognition (NER) for OTT context
# ---------------------------------------------------------------------------
KNOWN_ACTORS = [
    'shah rukh', 'salman khan', 'aamir khan', 'deepika', 'priyanka', 'ranveer',
    'prabhas', 'allu arjun', 'mahesh babu', 'vijay', 'ajith', 'suriya',
    'tamannaah', 'samantha', 'rashmika', 'ranbir', 'alia', 'hrithik',
    'amitabh', 'akshay', 'rajkumar', 'tom hanks', 'leonardo', 'brad pitt',
    'nolan', 'spielberg', 'tarantino', 'rajamouli', 'mani ratnam',
    'fahadh faasil', 'vijay sethupathi', 'tovino', 'dulquer',
]

KNOWN_SHOWS = [
    'rrr', 'baahubali', 'kgf', 'pushpa', 'pathaan', 'jawan', 'article 370',
    'scam 1992', 'mirzapur', 'sacred games', 'panchayat', 'family man',
    'the crown', 'stranger things', 'breaking bad', 'game of thrones',
    'money heist', 'squid game', 'dark', 'ozark', 'oppenheimer',
    'avatar', 'inception', 'interstellar', 'barbie', 'kantara',
    'vikram', 'leo', 'jailer', 'animal', 'jawan',
]

EPISODE_PATTERNS = [
    r'\bep(?:isode)?\s*\d+\b',
    r'\bseason\s*\d+\b',
    r'\bs\d{1,2}e\d{1,2}\b',
    r'\bpart\s*[1-9]\b',
    r'\bchapter\s*\d+\b',
    r'\bfinale\b',
    r'\bmid[- ]?season\b',
]


def extract_entities(text: str) -> dict:
    """
    Lightweight NER for OTT reviews.
    Extracts: actors/directors, show/movie titles, episode/season references.
    Returns: {actors, shows, episodes}
    """
    lowered = text.lower()
    actors_found   = [a.title() for a in KNOWN_ACTORS if a in lowered]
    shows_found    = [s.upper() if len(s) <= 4 else s.title() for s in KNOWN_SHOWS if s in lowered]
    episodes_found = []
    for pattern in EPISODE_PATTERNS:
        episodes_found.extend(m.strip().title() for m in re.findall(pattern, lowered))
    return {
        'actors':   list(dict.fromkeys(actors_found)),
        'shows':    list(dict.fromkeys(shows_found)),
        'episodes': list(dict.fromkeys(episodes_found)),
    }


# ---------------------------------------------------------------------------
# 12. SHAP-Style Keyword Influence Highlighting (Explainability)
# ---------------------------------------------------------------------------
def highlight_keywords(text: str) -> list:
    """
    Returns each token annotated with a sentiment influence score.
    Mimics SHAP token-level output:
      +1.0  → positive sentiment word
      -1.0  → negative sentiment word
      -0.5  → negation modifier
       0.0  → aspect keyword or neutral token
    """
    cleaned = clean_text(text)
    result  = []
    for token in cleaned.split():
        is_aspect = any(token in kws for kws in ASPECTS.values())
        if token in POSITIVE_WORDS:
            result.append({'token': token, 'influence': +1.0,  'type': 'positive'})
        elif token in NEGATIVE_WORDS:
            result.append({'token': token, 'influence': -1.0,  'type': 'negative'})
        elif token in NEGATION_WORDS:
            result.append({'token': token, 'influence': -0.5,  'type': 'negation'})
        elif is_aspect:
            result.append({'token': token, 'influence':  0.0,  'type': 'aspect'})
        else:
            result.append({'token': token, 'influence':  0.0,  'type': 'neutral'})
    return result


# ---------------------------------------------------------------------------
# 13. Platform-Level Trend Aggregation (Insights Dashboard)
# ---------------------------------------------------------------------------
def compute_platform_trends(all_reviews: list) -> dict:
    """
    Aggregates sentiment, sarcasm, NER, and aspect data across all platform reviews.
    Powers the Sentiment Intelligence Dashboard.
    """
    sentiment_counts: dict = {'positive': 0, 'negative': 0, 'neutral': 0}
    sarcasm_count = 0
    aspect_totals: dict = {}
    ner_actors: dict = {}
    ner_shows:  dict = {}
    day_data:   dict = {}

    for review in all_reviews:
        overall = review.get('overall_sentiment', 'neutral')
        if overall in sentiment_counts:
            sentiment_counts[overall] += 1

        if review.get('is_sarcastic'):
            sarcasm_count += 1

        for aspect, sentiment in review.get('aspects', {}).items():
            if aspect not in aspect_totals:
                aspect_totals[aspect] = {'positive': 0, 'negative': 0}
            if sentiment == 'positive':
                aspect_totals[aspect]['positive'] += 1
            elif sentiment == 'negative':
                aspect_totals[aspect]['negative'] += 1

        entities = review.get('entities', {})
        for actor in entities.get('actors', []):
            ner_actors[actor] = ner_actors.get(actor, 0) + 1
        for show in entities.get('shows', []):
            ner_shows[show] = ner_shows.get(show, 0) + 1

        ts = review.get('created_at') or review.get('timestamp', '')
        if ts:
            day = ts[:10]
            if day not in day_data:
                day_data[day] = {'positive': 0, 'negative': 0, 'neutral': 0}
            if overall in day_data[day]:
                day_data[day][overall] += 1

    top_aspects = []
    for aspect, counts in aspect_totals.items():
        total = counts['positive'] + counts['negative']
        if total > 0:
            top_aspects.append({
                'aspect':       aspect,
                'positive_pct': round(counts['positive'] / total * 100, 1),
                'total':        total,
            })
    top_aspects.sort(key=lambda x: x['total'], reverse=True)

    return {
        'total_reviews':    len(all_reviews),
        'sentiment_counts': sentiment_counts,
        'sarcasm_count':    sarcasm_count,
        'top_aspects':      top_aspects,
        'ner_mentions': {
            'actors': dict(sorted(ner_actors.items(), key=lambda x: x[1], reverse=True)[:10]),
            'shows':  dict(sorted(ner_shows.items(),  key=lambda x: x[1], reverse=True)[:10]),
        },
        'sentiment_by_day': [{'date': d, **v} for d, v in sorted(day_data.items())],
        'transformer_available': _TRANSFORMER_AVAILABLE,
    }


# ---------------------------------------------------------------------------
# 14. Groq-Powered Advanced NLP Pipeline
# ---------------------------------------------------------------------------
def _analyze_with_groq(text: str) -> dict:
    """
    Leverages Groq's Llama-3.3 for high-accuracy ABSA, Sarcasm, and NER.
    Returns a structured dictionary matching the system's NLP schema.
    """
    if not client:
        return None

    prompt = f"""
    Analyze the following OTT review for aspect-based sentiment, sarcasm, and named entities.
    Return ONLY a raw JSON object with this exact structure:
    {{
      "aspects": {{ "acting": "positive|negative|neutral|mixed", "story": "...", "pacing": "...", "music": "...", "direction": "...", "visuals": "..." }},
      "overall_sentiment": "positive|negative|neutral",
      "summary": "A natural, one-sentence summary of the review.",
      "is_sarcastic": true|false,
      "sarcasm_confidence": 0.0-1.0,
      "sarcasm_signals": ["signal1", "signal2"],
      "entities": {{ "actors": [], "shows": [], "episodes": [] }}
    }}

    Rules:
    - Aspects: Only include aspects actually mentioned in the text.
    - Sarcasm: Be sensitive to irony, contrast, and emphatic language.
    - Entities: Extract specific names of actors, titles, or episode refs.
    - Summary: Must be concise and cinematic.

    Review Text: "{text}"
    """

    try:
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            response_format={ "type": "json_object" },
            max_tokens=800,
        )
        data = json.loads(completion.choices[0].message.content)
        return data
    except Exception as e:
        print(f"Groq Sentiment Error: {e}")
        return None


# ---------------------------------------------------------------------------
# 15. Master Entry Point — Full NLP Pipeline
# ---------------------------------------------------------------------------
def analyze_review(text: str, use_transformer: bool = False) -> dict:
    """
    Full enriched NLP pipeline per the academic abstract.
    Priority: Groq LLM -> XLM-R Transformer -> Lexicon Fallback
    """
    # 1. Try Groq first for maximum accuracy
    if client:
        groq_result = _analyze_with_groq(text)
        if groq_result:
            # Add explainability highlights (lexicon-based)
            groq_result['cleaned_text'] = clean_text(text)
            groq_result['keyword_highlights'] = highlight_keywords(text)
            groq_result['transformer_used'] = False
            groq_result['engine'] = 'groq-llama-3.1-instant'
            return groq_result

    # 2. Hybrid Lexicon Pipeline (Fallback)
    cleaned    = clean_text(text)
    aspects    = extract_aspects(cleaned)
    
    # Overall sentiment: transformer preferred, lexicon fallback
    if use_transformer:
        overall = transformer_sentiment(text)
    else:
        overall = _overall_sentiment(cleaned)
        
    summary    = generate_summary(aspects, overall)
    sarcasm    = detect_sarcasm(text)
    entities   = extract_entities(text)
    highlights = highlight_keywords(text)

    return {
        'cleaned_text':           cleaned,
        'aspects':                aspects,
        'overall_sentiment':      overall,
        'summary':                summary,
        'is_sarcastic':           sarcasm['is_sarcastic'],
        'sarcasm_confidence':     sarcasm['confidence'],
        'sarcasm_signals':        sarcasm['signals'],
        'entities':               entities,
        'keyword_highlights':     highlights,
        'transformer_used':       use_transformer and _TRANSFORMER_AVAILABLE,
        'engine':                 'lexicon-transformer-hybrid'
    }
