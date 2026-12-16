# howsday.app

Statik site, bağımlılık yok. Yayınlanacak klasör: `public/`.

- `build.py`: bütün metinler (EN/TR) ve yasal sayfalar. Değiştirince `python3 build.py` çalıştır.
- `src/`: sayfa şablonları. `public/style.css`, `public/site.js`: görünüm ve gökyüzü (elle düzenlenir).
- `public/**/index.html` dosyaları üretilir, elle düzenleme.

Bakmak için: `python3 -m http.server 4173 --directory public` → http://localhost:4173

## Yayın
`main`'e gönderilen her değişiklikte GitHub Actions `public/` klasörünü https://howsday.app adresine yayınlar.

- Yasal metinleri uygulamanın son hâliyle karşılaştır; metin değişirse tarihi güncelle.
- App Store rozeti: Apple'ın resmî dosyası (`appstore-en/tr.svg`), değiştirme. Ön sipariş açılınca Pre-order rozeti, yayında Download rozeti + mağaza bağlantısı (`src/index.html`).
- Telefon videoları simülatörden: spike'ta `-showcase`, `-showcase-bare` (yazısız ana ekran), `-showcase-en` (İngilizce Kasım örneği).
