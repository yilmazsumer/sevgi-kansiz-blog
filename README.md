# Dr. Öğr. Üyesi Sevgi KANSIZ — Akademik Portfolyo & Profesyonel Bilim Blogu

Bu proje, **İleri CSS** dersi kapsamında Samsun Üniversitesi Ballıca Kampüsü öğretim üyelerinden **Dr. Öğr. Üyesi Sevgi KANSIZ** (Mühendislik ve Doğa Bilimleri Fakültesi, Temel Bilimler Bölümü) için sıfırdan tasarlanmış kapsamlı bir kişisel akademik web ve profesyonel blog uygulamasıdır.

## Proje Yapısı

```text
sevgi-kansiz-blog/
├── index.html             # Semantik HTML5 sayfa yapısı ve okuyucu modalı
├── README.md              # Proje dokümantasyonu ve İleri CSS teknik özeti
├── css/
│   ├── variables.css      # @layer tokens, 3'lü tema tokenları, clamp() fluid tipografi
│   ├── base.css           # @layer reset, base, okuma ilerleme çubuğu, scrollbar
│   ├── layout.css         # @layer layout, Bento Grid, Subgrid, Sticky Split, @container
│   ├── components.css     # @layer components, 3D CSS Kristal, :has() filtreler, modal
│   └── animations.css     # @layer animations, 3D keyframes, @media print CV çıktısı
└── js/
    ├── data.js            # Gerçek akademik veriler, makaleler, tezler ve 6 köşe yazısı
    └── app.js             # Tema yönetimi, blog okuyucu modalı, arama, APA/BibTeX kopyalama
```

## Uygulanan İleri CSS Teknikleri

1. **CSS Cascade Layers (`@layer`)**: `reset, tokens, base, layout, components, utilities, animations, print` katmanları ile tüm stil özgüllüğü deterministik olarak yönetilir.
2. **Üçlü Dinamik Tema Sistemi (`[data-theme]`)**: CSS Custom Properties (`variables.css`) üzerinden **Açık Akademik**, **Karanlık Laboratuvar** ve uzun okumalar için **Sepya** temaları arasında anlık geçiş yapılır.
3. **Saf CSS 3D Kristalografi Birim Hücresi (`preserve-3d`)**: `index.html` hero bölümünde 6 yüzeyli birim hücre küpü, kafes atomları ve iki yörüngeli elektron halkası tamamen CSS 3D transform ve `@keyframes` ile oluşturulmuştur.
4. **Modern İlişkisel Seçici (`:has()`)**:
   - `.filter-toolbar:has(input:focus)` ile arama kutusuna odaklanıldığında tüm araç çubuğu vurgulanır.
   - `.blog-grid:has(.blog-card:hover)` ile bir blog kartının üzerine gelindiğinde komşu kartlar yumuşak biçimde geri plana çekilir.
5. **Container Queries (`@container`) & CSS `subgrid`**: Kartlar ekran boyutuna değil kendi kapsayıcı genişliğine göre düzen değiştirir; blog kartlarının iç satırları `grid-template-rows: subgrid` ile hizalanır.
6. **Akışkan Tipografi & Boşluklar (`clamp()`)**: Tüm başlıklar, metinler ve boşluklar mobil ve geniş ekranlarda kesintisiz ölçeklenir.
7. **Akademik Özgeçmiş Baskı Katmanı (`@media print`)**: "Özgeçmişi Yazdır (PDF)" düğmesiyle sayfa temiz bir A4 akademik CV formatına dönüştürülür.

## Kullanılan Gerçek Akademik Veriler

- **Kurum:** Samsun Üniversitesi, Mühendislik ve Doğa Bilimleri Fakültesi, Temel Bilimler Bölümü (Ballıca Kampüsü)
- **Eğitim:** Ondokuz Mayıs Üniversitesi — Lisans (2004–2008), Yüksek Lisans (2009–2012), Doktora (2012–2019)
- **İdari Görev:** Temel Bilimler Bölüm Başkan Yardımcısı (2023–2025)
- **Önemli Başarı:** Stanford Üniversitesi & Elsevier "Dünyanın En Etkili Bilim İnsanları" listesi (Yıllık Etki kategorisi)
- **Resmi Profiller:** AVESİS (`avesis.samsun.edu.tr/sevgi.kansiz`), ORCID (`0000-0002-8433-7975`), ResearchGate & Google Scholar
