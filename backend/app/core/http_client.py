"""
Paylaşılan asenkron httpx istemcisi.
Timeout, retry, User-Agent rotasyonu ve hata yönetimi sağlar.
"""

import asyncio
import logging
import random
from typing import Any, Dict, Optional

import httpx

from app.core.config import HTTP_TIMEOUT_SECONDS

logger = logging.getLogger(__name__)

USER_AGENTS = [
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
]


class ResilientHttpClient:
    """Tüm dış kaynak isteklerini yöneten ortak async HTTP istemcisi."""

    def __init__(self) -> None:
        self._client: Optional[httpx.AsyncClient] = None

    def _get_client(self) -> httpx.AsyncClient:
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
                timeout=httpx.Timeout(HTTP_TIMEOUT_SECONDS, connect=6.0),
                follow_redirects=True,
                limits=httpx.Limits(max_connections=20, max_keepalive_connections=10),
            )
        return self._client

    async def close(self) -> None:
        if self._client and not self._client.is_closed:
            await self._client.aclose()

    def build_headers(self, extra: Optional[Dict[str, str]] = None) -> Dict[str, str]:
        headers = {
            "User-Agent": random.choice(USER_AGENTS),
            "Accept-Language": "en-US,en;q=0.9,tr;q=0.8",
            "Accept": "application/json,text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        }
        if extra:
            headers.update(extra)
        return headers

    async def get_json(
        self,
        url: str,
        params: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None,
        retries: int = 2,
    ) -> Any:
        client = self._get_client()
        last_exc: Optional[Exception] = None

        for attempt in range(retries + 1):
            try:
                resp = await client.get(url, params=params, headers=self.build_headers(headers))
                if resp.status_code == 429:
                    wait = (attempt + 1) * 1.5
                    logger.warning("Rate limit (429) alındı: %s - %.1fs bekleniyor", url, wait)
                    await asyncio.sleep(wait)
                    continue
                resp.raise_for_status()
                return resp.json()
            except (httpx.HTTPError, ValueError) as exc:
                last_exc = exc
                if attempt < retries:
                    await asyncio.sleep(0.6 * (attempt + 1))
                else:
                    logger.warning("JSON isteği başarısız (%s): %s", url, exc)

        raise RuntimeError(f"HTTP JSON hatası ({url}): {last_exc}")

    async def get_text(
        self,
        url: str,
        params: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None,
        retries: int = 1,
        polite_delay: float = 0.0,
    ) -> str:
        client = self._get_client()
        last_exc: Optional[Exception] = None

        if polite_delay > 0:
            await asyncio.sleep(polite_delay + random.uniform(0.15, 0.5))

        for attempt in range(retries + 1):
            try:
                resp = await client.get(url, params=params, headers=self.build_headers(headers))
                if resp.status_code in (403, 429):
                    raise httpx.HTTPStatusError(
                        f"Erişim engeli / Rate-limit ({resp.status_code})",
                        request=resp.request,
                        response=resp,
                    )
                resp.raise_for_status()
                return resp.text
            except httpx.HTTPError as exc:
                last_exc = exc
                if attempt < retries:
                    await asyncio.sleep(1.0 * (attempt + 1))
                else:
                    logger.warning("Metin isteği başarısız (%s): %s", url, exc)

        raise RuntimeError(f"HTTP metin hatası ({url}): {last_exc}")


http_client = ResilientHttpClient()
