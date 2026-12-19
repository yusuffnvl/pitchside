"""
Transfermarkt veri çekici modülü (rate-limit dostu, BeautifulSoup4 tabanlı).
"""

import asyncio
import hashlib
import logging
import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from bs4 import BeautifulSoup

from app.core.config import TRANSFERMARKT_CONCURRENCY
from app.core.http_client import http_client

logger = logging.getLogger(__name__)

TM_BASE = "https://www.transfermarkt.com"
TM_RUMORS_URLS = [
    f"{TM_BASE}/geruechte/aktuellegeruechte/statistik",
    f"{TM_BASE}/transfers/geruechte/statistik",
]

CLUB_LEAGUE_HINTS: Dict[str, str] = {
    "galatasaray": "tur.1",
    "fenerbahce": "tur.1",
    "fenerbahçe": "tur.1",
    "besiktas": "tur.1",
    "beşiktaş": "tur.1",
    "trabzonspor": "tur.1",
    "basaksehir": "tur.1",
    "arsenal": "eng.1",
    "liverpool": "eng.1",
    "manchester city": "eng.1",
    "manchester united": "eng.1",
    "chelsea": "eng.1",
    "tottenham": "eng.1",
    "newcastle": "eng.1",
    "aston villa": "eng.1",
    "real madrid": "esp.1",
    "barcelona": "esp.1",
    "atletico madrid": "esp.1",
    "atlético": "esp.1",
    "inter": "ita.1",
    "milan": "ita.1",
    "juventus": "ita.1",
    "napoli": "ita.1",
    "roma": "ita.1",
    "atalanta": "ita.1",
    "bayern": "ger.1",
    "dortmund": "ger.1",
    "leverkusen": "ger.1",
    "leipzig": "ger.1",
    "paris saint-germain": "fra.1",
    "psg": "fra.1",
    "marseille": "fra.1",
    "monaco": "fra.1",
    "lyon": "fra.1",
}


def parse_euro_value(text: str) -> int:
    if not text:
        return 0
    cleaned = text.lower().replace("€", "").replace(",", ".").strip()
    match = re.search(r"(\d+(?:\.\d+)?)\s*(m|k|bn)?", cleaned)
    if not match:
        return 0
    value = float(match.group(1))
    unit = match.group(2)
    if unit == "bn":
        return int(value * 1_000_000_000)
    if unit == "m":
        return int(value * 1_000_000)
    if unit == "k":
        return int(value * 1_000)
    return int(value)


def infer_league_code(club_a: str, club_b: str) -> str:
    combined = f"{club_a} {club_b}".lower()
    for keyword, league in CLUB_LEAGUE_HINTS.items():
        if keyword in combined:
            return league
    return "other"


def _normalize_name(name: str) -> str:
    tr_map = str.maketrans("çğıöşüÇĞİÖŞÜ", "cgiosuCGIOSU")
    return re.sub(r"[^a-z0-9]", "", name.translate(tr_map).lower())


class TransfermarktScraper:
    def __init__(self) -> None:
        self._sem = asyncio.Semaphore(TRANSFERMARKT_CONCURRENCY)

    async def _fetch_html(self, url: str, params: Optional[Dict[str, Any]] = None) -> str:
        async with self._sem:
            return await http_client.get_text(
                url,
                params=params,
                headers={
                    "Referer": f"{TM_BASE}/",
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                },
                retries=1,
                polite_delay=0.75,
            )

    async def fetch_rumors(self) -> List[Dict[str, Any]]:
        html = ""
        last_error: Optional[Exception] = None

        for url in TM_RUMORS_URLS:
            try:
                html = await self._fetch_html(url)
                if "items" in html:
                    break
            except Exception as exc:
                last_error = exc
                logger.warning("Transfermarkt URL başarısız (%s): %s", url, exc)

        if not html:
            raise RuntimeError(f"Transfermarkt erişilemedi: {last_error}")

        rumors = self._parse_rumors_html(html)
        if not rumors:
            raise RuntimeError("Transfermarkt HTML yapısından söylenti ayrıştırılamadı.")
        return rumors

    def _parse_rumors_html(self, html: str) -> List[Dict[str, Any]]:
        soup = BeautifulSoup(html, "html.parser")
        table = soup.select_one("table.items")
        if not table:
            return []

        now_iso = datetime.now(timezone.utc).isoformat()
        results: List[Dict[str, Any]] = []

        for row in table.select("tbody > tr"):
            cols = row.find_all("td", recursive=False)
            if len(cols) < 6:
                continue

            player_link = row.select_one("td.hauptlink a, table.inline-table a[title]")
            player_name = player_link.get_text(strip=True) if player_link else ""
            if not player_name:
                continue

            inline_rows = row.select("table.inline-table tr")
            position = inline_rows[1].get_text(strip=True) if len(inline_rows) > 1 else "N/A"

            age = 0
            for td in cols:
                txt = td.get_text(strip=True)
                if txt.isdigit() and 15 <= int(txt) <= 45:
                    age = int(txt)
                    break

            club_titles: List[str] = []
            for img in row.select("img[title], img[alt]"):
                title = (img.get("title") or img.get("alt") or "").strip()
                if title and title != player_name and len(title) > 2:
                    if title not in club_titles and img.get("class") != ["flaggenrahmen"]:
                        club_titles.append(title)

            current_club = club_titles[0] if len(club_titles) >= 1 else "Bilinmiyor"
            target_club = club_titles[1] if len(club_titles) >= 2 else "Belirsiz"

            row_text = row.get_text(" ", strip=True)
            mv_match = re.search(r"€\s*\d+(?:[.,]\d+)?\s*[mk]?", row_text, re.IGNORECASE)
            market_value_eur = parse_euro_value(mv_match.group(0)) if mv_match else 0

            prob_match = re.search(r"(\d{1,3})\s*%", row_text)
            probability_pct = min(100, int(prob_match.group(1))) if prob_match else 25

            contract_match = re.search(r"(?:Jun|Dec|May)\s+\d{1,2},\s*(202\d|203\d)", row_text)
            contract_until = contract_match.group(0) if contract_match else "2027"

            rumor_href = ""
            for a in row.select("a[href]"):
                href = a.get("href", "")
                if "thread" in href or "geruecht" in href or "profil/spieler" in href:
                    rumor_href = f"{TM_BASE}{href}" if href.startswith("/") else href
                    break

            rid = hashlib.md5(f"{player_name}:{current_club}:{target_club}".encode()).hexdigest()[:12]
            results.append(
                {
                    "id": rid,
                    "player_name": player_name,
                    "position": position[:40],
                    "age": age,
                    "market_value_eur": market_value_eur,
                    "contract_until": contract_until,
                    "current_club": current_club,
                    "target_club": target_club,
                    "league_code": infer_league_code(current_club, target_club),
                    "probability_pct": probability_pct,
                    "direction": "neutral",
                    "rumor_url": rumor_href,
                    "updated_at": now_iso,
                }
            )

        return results[:40]

    async def fetch_club_valuations(self, team_name: str) -> Dict[str, Dict[str, Any]]:
        try:
            search_html = await self._fetch_html(
                f"{TM_BASE}/schnellsuche/ergebnis/schnellsuche",
                params={"query": team_name},
            )
            soup = BeautifulSoup(search_html, "html.parser")
            club_link = soup.select_one("a[href*='/startseite/verein/']")
            if not club_link:
                return {}

            href = club_link.get("href", "")
            squad_href = href.replace("/startseite/verein/", "/kader/verein/")
            squad_url = f"{TM_BASE}{squad_href}/plus/1"
            squad_html = await self._fetch_html(squad_url)
            return self._parse_squad_valuations(squad_html)
        except Exception as exc:
            logger.info("Transfermarkt kadro değerlemesi atlandı (%s): %s", team_name, exc)
            return {}

    def _parse_squad_valuations(self, html: str) -> Dict[str, Dict[str, Any]]:
        soup = BeautifulSoup(html, "html.parser")
        table = soup.select_one("table.items")
        if not table:
            return {}

        valuations: Dict[str, Dict[str, Any]] = {}
        for row in table.select("tbody > tr"):
            name_el = row.select_one("td.hauptlink a")
            if not name_el:
                continue
            name = name_el.get_text(strip=True)
            row_text = row.get_text(" ", strip=True)

            mv_el = row.select_one("td.rechts.hauptlink")
            mv_eur = parse_euro_value(mv_el.get_text(strip=True)) if mv_el else 0

            contract_match = re.search(
                r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},\s*(202\d|203\d)",
                row_text,
            )
            contract_until = contract_match.group(0) if contract_match else "Bilinmiyor"

            valuations[_normalize_name(name)] = {
                "market_value_eur": mv_eur,
                "contract_until": contract_until,
            }
        return valuations

    def get_fallback_rumors(self) -> List[Dict[str, Any]]:
        now_iso = datetime.now(timezone.utc).isoformat()
        seed = [
            ("Victor Osimhen", "Santrfor", 27, 75_000_000, "Jun 30, 2027", "Galatasaray", "Chelsea", "tur.1", 62),
            ("Barış Alper Yılmaz", "Sağ Kanat", 26, 24_000_000, "Jun 30, 2028", "Galatasaray", "Newcastle United", "tur.1", 54),
            ("Sebastian Szymański", "On Numara", 27, 19_000_000, "Jun 30, 2027", "Fenerbahçe", "Napoli", "tur.1", 48),
            ("Semih Kılıçsoy", "Santrfor", 21, 16_000_000, "Jun 30, 2028", "Beşiktaş", "Aston Villa", "tur.1", 58),
            ("Florian Wirtz", "On Numara", 23, 130_000_000, "Jun 30, 2027", "Bayer Leverkusen", "Bayern München", "ger.1", 67),
            ("Viktor Gyökeres", "Santrfor", 28, 70_000_000, "Jun 30, 2028", "Sporting CP", "Arsenal", "eng.1", 71),
            ("Martín Zubimendi", "Ön Libero", 27, 60_000_000, "Jun 30, 2027", "Real Sociedad", "Liverpool", "eng.1", 64),
            ("Nico Williams", "Sol Kanat", 24, 70_000_000, "Jun 30, 2027", "Athletic Bilbao", "Barcelona", "esp.1", 59),
            ("Jonathan David", "Santrfor", 26, 45_000_000, "Jun 30, 2027", "LOSC Lille", "Inter", "ita.1", 74),
            ("Marc Guéhi", "Stoper", 26, 45_000_000, "Jun 30, 2027", "Crystal Palace", "Liverpool", "eng.1", 52),
            ("Rayan Cherki", "On Numara", 23, 35_000_000, "Jun 30, 2027", "Olympique Lyon", "Borussia Dortmund", "fra.1", 61),
            ("Kenan Yıldız", "Sol Kanat", 21, 50_000_000, "Jun 30, 2029", "Juventus", "Arsenal", "ita.1", 34),
        ]
        items: List[Dict[str, Any]] = []
        for idx, row in enumerate(seed, start=1):
            items.append(
                {
                    "id": f"fb-{idx}",
                    "player_name": row[0],
                    "position": row[1],
                    "age": row[2],
                    "market_value_eur": row[3],
                    "contract_until": row[4],
                    "current_club": row[5],
                    "target_club": row[6],
                    "league_code": row[7],
                    "probability_pct": row[8],
                    "direction": "neutral",
                    "rumor_url": f"{TM_BASE}/geruechte/aktuellegeruechte/statistik",
                    "updated_at": now_iso,
                }
            )
        return items


transfermarkt_scraper = TransfermarktScraper()
