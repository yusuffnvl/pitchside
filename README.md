# Pitchside — Kurulum Rehberi

Bu doküman **Pitchside** projesini bilgisayarında (Windows, macOS, Linux veya Docker ile) sıfırdan kurup çalıştırmak için gereken adımları içerir.

## Gereksinimler

* **Python 3.11+** (Backend / FastAPI için)
* **Node.js 18+ ve npm** (Frontend / Next.js için)
* **Git** (Repoyu klonlamak için)
* *(Opsiyonel)* **Docker Desktop** (Konteyner ile çalıştırmak için)

---

## 1. Repoyu İndir

```bash
git clone https://github.com/KULLANICI_ADIN/pitchside.git
cd pitchside
```

---

## 2. Hızlı Kurulum (Tek Betik)

### Windows (PowerShell)

PowerShell'de execution policy engeli varsa `Bypass` ile çalıştır:

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

> Not: `npm` komutu güvenlik politikası yüzünden engellenirse `npm.cmd` kullanabilir veya bir kez şu komutu çalıştırabilirsin:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```

### macOS / Linux

```bash
chmod +x start.sh
./start.sh
```

---

## 3. Manuel Kurulum (Adım Adım)

### Adım 3.1 — Backend (FastAPI)

**Windows (PowerShell):**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Backend kontrolü:
* Sağlık kontrolü: `http://127.0.0.1:8000/health`
* Swagger API dokümantasyonu: `http://127.0.0.1:8000/docs`

### Adım 3.2 — Frontend (Next.js)

Yeni bir terminal penceresi aç:

```bash
cd frontend
npm install
npm run dev
```

*(Windows'ta `npm` engellenirse `npm.cmd install` ve `npm.cmd run dev` kullan.)*

Uygulama adresi:
* **Arayüz:** `http://localhost:3000`

---

## 4. Docker ile Kurulum

```bash
docker compose up --build
```

Kapatmak için:
```bash
docker compose down
```

---

## 5. Ortam Değişkenleri (Opsiyonel)

Frontend varsayılan olarak `http://localhost:8000` adresine istek atar. Farklı bir backend portu/adresi kullanacaksan `frontend/.env.local` dosyası oluştur:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

---

## 6. Sık Karşılaşılan Sorunlar

* **`npm` script engeli (Windows):** `npm` yerine `npm.cmd` çalıştır.
* **Port çakışması (`8000` veya `3000` dolu):** İlgili işlemi kapat veya `--port` parametresini değiştir.
* **Veritabanı / önbellek sıfırlama:** Backend kapalıyken `backend/pitchside.db*` dosyalarını silip yeniden başlat (tablolar otomatik oluşur).