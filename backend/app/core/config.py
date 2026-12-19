"""
Pitchside backend çekirdek yapılandırması.
Desteklenen ligler, TTL önbellek süreleri, RSS kaynakları ve sıralama hattı kuralları.
"""

from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Tuple

BASE_DIR = Path(__file__).resolve().parents[2]
DATABASE_URL = f"sqlite:///{BASE_DIR / 'pitchside.db'}"

CORS_ORIGINS: List[str] = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

CACHE_TTL = {
    "standings": 30 * 60,        # 30 dakika
    "scoreboard": 15 * 60,       # 15 dakika
    "team_detail": 60 * 60,      # 60 dakika
    "team_analytics": 60 * 60,   # 60 dakika
    "match_h2h": 60 * 60,        # 60 dakika
    "transfers": 120 * 60,       # 2 saat
    "valuations": 360 * 60,      # 6 saat
    "news": 15 * 60,             # 15 dakika
}

HTTP_TIMEOUT_SECONDS = 12.0
TRANSFERMARKT_CONCURRENCY = 2
ESPN_CONCURRENCY = 5


@dataclass(frozen=True)
class LeagueConfig:
    code: str
    espn_slug: str
    name: str
    country: str
    short_code: str
    zones: Tuple[Tuple[int, int, str, str], ...]


LEAGUES: Dict[str, LeagueConfig] = {
    "tur.1": LeagueConfig(
        code="tur.1",
        espn_slug="tur.1",
        name="Süper Lig",
        country="Türkiye",
        short_code="TSL",
        zones=(
            (1, 2, "ucl", "UEFA Şampiyonlar Ligi"),
            (3, 4, "uel", "UEFA Avrupa / Konferans Ligi"),
            (16, 20, "relegation", "Küme Düşme Hattı"),
        ),
    ),
    "eng.1": LeagueConfig(
        code="eng.1",
        espn_slug="eng.1",
        name="Premier League",
        country="İngiltere",
        short_code="EPL",
        zones=(
            (1, 4, "ucl", "UEFA Şampiyonlar Ligi"),
            (5, 6, "uel", "UEFA Avrupa Ligi"),
            (18, 20, "relegation", "Küme Düşme Hattı"),
        ),
    ),
    "esp.1": LeagueConfig(
        code="esp.1",
        espn_slug="esp.1",
        name="La Liga",
        country="İspanya",
        short_code="LAL",
        zones=(
            (1, 4, "ucl", "UEFA Şampiyonlar Ligi"),
            (5, 6, "uel", "UEFA Avrupa / Konferans Ligi"),
            (18, 20, "relegation", "Küme Düşme Hattı"),
        ),
    ),
    "ita.1": LeagueConfig(
        code="ita.1",
        espn_slug="ita.1",
        name="Serie A",
        country="İtalya",
        short_code="SA",
        zones=(
            (1, 4, "ucl", "UEFA Şampiyonlar Ligi"),
            (5, 6, "uel", "UEFA Avrupa / Konferans Ligi"),
            (18, 20, "relegation", "Küme Düşme Hattı"),
        ),
    ),
    "ger.1": LeagueConfig(
        code="ger.1",
        espn_slug="ger.1",
        name="Bundesliga",
        country="Almanya",
        short_code="BUN",
        zones=(
            (1, 4, "ucl", "UEFA Şampiyonlar Ligi"),
            (5, 6, "uel", "UEFA Avrupa / Konferans Ligi"),
            (16, 18, "relegation", "Play-out / Küme Düşme"),
        ),
    ),
    "fra.1": LeagueConfig(
        code="fra.1",
        espn_slug="fra.1",
        name="Ligue 1",
        country="Fransa",
        short_code="L1",
        zones=(
            (1, 3, "ucl", "UEFA Şampiyonlar Ligi"),
            (4, 6, "uel", "UEFA Avrupa / Konferans Ligi"),
            (16, 18, "relegation", "Play-out / Küme Düşme"),
        ),
    ),
    "uefa.champions": LeagueConfig(
        code="uefa.champions",
        espn_slug="uefa.champions",
        name="UEFA Şampiyonlar Ligi",
        country="Avrupa",
        short_code="UCL",
        zones=(
            (1, 8, "ucl", "Son 16 Turu (Doğrudan)"),
            (9, 24, "uel", "Eleme Turu Play-off"),
            (25, 36, "relegation", "Elendi"),
        ),
    ),
}

RSS_SOURCES: List[Dict[str, str]] = [
    {"name": "BBC Sport", "url": "https://feeds.bbci.co.uk/sport/football/rss.xml", "lang": "en"},
    {"name": "The Guardian", "url": "https://www.theguardian.com/football/rss", "lang": "en"},
    {"name": "ESPN FC", "url": "https://www.espn.com/espn/rss/soccer/news", "lang": "en"},
    {"name": "TRT Spor", "url": "https://www.trtspor.com.tr/sondakika.rss", "lang": "tr"},
    {"name": "NTV Spor", "url": "https://www.ntvspor.net/rss/kategori/futbol", "lang": "tr"},
]
