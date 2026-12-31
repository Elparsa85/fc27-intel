
import json
import re
import time
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

SOURCES = [
    "https://www.ea.com/games/ea-sports-fc/fc-27/news",
    "https://www.ea.com/games/ea-sports-fc/news",
]

OUTPUT = Path("data/official.json")
MAX_ARTICLES = 30

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 Chrome/131.0 Safari/537.36"
    )
}

DATE_PATTERN = re.compile(
    r"(January|February|March|April|May|June|July|August|"
    r"September|October|November|December)\s+\d{1,2},?\s+\d{4}",
    re.IGNORECASE,
)

def clean_text(text):
    return re.sub(r"\s+", " ", text or "").strip()

def is_ea_article(url):
    parsed = urlparse(url)

    return (
        parsed.netloc.endswith("ea.com")
        and "/news/" in parsed.path
        and not parsed.path.rstrip("/").endswith("/news")
    )

def is_fc27_article(title, url, card_text):
    text = f"{title} {url} {card_text}".lower()

    keywords = [
        "fc 27",
        "fc™ 27",
        "fc27",
        "fut 27",
        "football ultimate team 27",
        "ea sports fc",
        "ultimate team",
        "title update",
        "pitch notes",
        "developer notes",
        "team of the year",
        "winter wildcards",
        "season",
    ]

    return any(keyword in text for keyword in keywords)

def find_card(anchor):
    current = anchor

    for _ in range(5):
        if current.parent is None:
            break

        current = current.parent
        text = clean_text(current.get_text(" ", strip=True))

        if (
            len(text) > len(clean_text(anchor.get_text()))
            and len(text) < 1200
            and DATE_PATTERN.search(text)
        ):
            return current

    return anchor.parent

def extract_article(anchor, page_url):
    title = clean_text(anchor.get_text(" ", strip=True))

    if not title or len(title) < 8:
        return None

    url = urljoin(page_url, anchor.get("href", ""))

    if not is_ea_article(url):
        return None

    card = find_card(anchor)
    card_text = clean_text(card.get_text(" ", strip=True))

    if not is_fc27_article(title, url, card_text):
        return None

    date_match = DATE_PATTERN.search(card_text)
    article_date = date_match.group(0) if date_match else ""

    description = card_text

    if article_date:
        description = description.replace(article_date, "", 1)

    description = description.replace(title, "", 1)
    description = clean_text(description)

    if len(description) > 280:
        description = description[:277].rsplit(" ", 1)[0] + "..."

    return {
        "title": title,
        "description": description or "Official EA SPORTS FC news.",
        "date": article_date,
        "url": url,
        "source": "EA SPORTS FC",
        "official": True,
    }

def main():
    articles = {}
    session = requests.Session()
    session.headers.update(HEADERS)

    for source_url in SOURCES:
        try:
            response = session.get(source_url, timeout=30)
            response.raise_for_status()

            soup = BeautifulSoup(response.text, "html.parser")

            for anchor in soup.find_all("a", href=True):
                article = extract_article(anchor, source_url)

                if article:
                    articles[article["url"]] = article

            time.sleep(1)

        except Exception as error:
            print(f"Could not fetch {source_url}: {error}")

    sorted_articles = sorted(
        articles.values(),
        key=lambda item: item["date"],
        reverse=True,
    )

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    OUTPUT.write_text(
        json.dumps(
            sorted_articles[:MAX_ARTICLES],
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print(f"Saved {min(len(sorted_articles), MAX_ARTICLES)} articles.")

if __name__ == "__main__":
    main()
