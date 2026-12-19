"""
Güvenilir spor kaynaklarının RSS beslemelerini asenkron olarak toplayan modül.
"""

import asyncio
import hashlib
import logging
from datetime import datetime, timezone
from typing import Any, Dict, List

import feedparser
from bs4 import BeautifulSoup
from dateutil import parser as date_parser

from app.core.config import RSS_SOURCES
from app.core.http_client import http_client

logger = logging.getLogger(__name__)


def _clean_html(raw: str) -> str:
    if not raw:
        return ""
    text = BeautifulSoup(raw, "html.parser").get_text(" ", strip=True)
    return " ".join(text.split())[:320]


def _normalize_date(entry: Any) -> str:
    raw_date = entry.get("published") or entry.get("updated") or ""
    if raw_date:
        try:
            dt = date_parser.parse(raw_date)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt.astimezone(timezone.utc).isoformat()
        except Exception:
            pass
    return datetime.now(timezone.utc).isoformat()


class RssAggregator:
    async def _fetch_single(self, source: Dict[str, str]) -> List[Dict[str, Any]]:
        try:
            xml_text = await http_client.get_text(source["url"], retries=1)
            parsed = feedparser.parse(xml_text)
            items: List[Dict[str, Any]] = []

            for entry in parsed.entries[:20]:
                title = (entry.get("title") or "").strip()
                link = (entry.get("link") or "").strip()
                if not title or not link:
                    continue

                raw_guid = entry.get("id") or link
                guid = hashlib.sha1(raw_guid.encode("utf-8")).hexdigest()[:20]
                summary = _clean_html(entry.get("summary") or entry.get("description") or "")

                items.append(
                    {
                        "guid": guid,
                        "title": title,
                        "summary": summary,
                        "source_name": source["name"],
                        "lang": source["lang"],
                        "url": link,
                        "published_at": _normalize_date(entry),
                    }
                )
            return items
        except Exception as exc:
            logger.warning("RSS kaynağı atlandı (%s): %s", source["name"], exc)
            return []

    async def fetch_all_feeds(self) -> List[Dict[str, Any]]:
        batches = await asyncio.gather(*[self._fetch_single(src) for src in RSS_SOURCES])
        seen_guids = set()
        merged: List[Dict[str, Any]] = []

        for batch in batches:
            for item in batch:
                if item["guid"] not in seen_guids:
                    seen_guids.add(item["guid"])
                    merged.append(item)

        if not merged:
            raise RuntimeError("Hiçbir RSS kaynağından haber alınamadı.")

        merged.sort(key=lambda x: x["published_at"], reverse=True)
        return merged[:80]


rss_aggregator = RssAggregator()
