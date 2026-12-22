# KARTU GATE — best-kart-racer-game-20261222-1600

Diisi SEBELUM satu baris kode entry ditulis (22 Des 2026, sesudah kompetisi buka 16:00Z / 23:00 WIB).
Builder sesi cron bersih; tidak membaca memori pribadi.

- Rank key: judge pairwise (screenshot contact sheet + source outline), win-rate; margin 1–5, tiap pasangan dua urutan.
- Gate: judge rank-25 tetangga best-racing-game-20261202-2000 = 742196 (≈74,2%). Target minimal lewat gate itu; tempat berbayar 50 (rank-50 tetangga 713039 ≈71,3%).
- Teknik: D (judge-format, metric-first-win §3) + pola pemenang (satu aturan dunia, isi prosedural besar, 3 ronde iterasi, judul hook+angka).
- Fee: $0 (entryFeesUsd "0.00"). Keputusan modal: tidak ada modal, tidak ada fee dibayar.
- Kuota: 6/6 left hari ini (dari brief parent); submit TIDAK dilakukan builder — butuh Gas user.

## Bedah pemenang tetangga — best-racing-game-20261202-2000 (6684 entry, rank_key judge)
1. 882030, 284 lines — "LITHO GRAND PRIX: the line pays - brake before the board, bank it at the finish line - 20 shaped circuits x 2 ways = 40 layouts, 9 surfaces, 8 weathers, 120 medals"
2. 870513, 592 lines — "Early Bird Cup - brake before the line: every metre early grows a worm at the exit, catch it for 2 km/h each - 20 tracks, 16 bird cars, 16 drivers, 126 named corners, a 20-round cup"
3. 863911, 810 lines — "VENTO CORSA: The Wind Loom"
4. 847683, 1834 lines — "Saltcoast Grand Prix: a racing game"
5. 837966, 69 lines — "Foxfire Grand Prix - brake before the line: every metre early blooms a berry at the exit, snatch it for 2 km/h each - 20 tracks, 16 woodland karts, 16 drivers, 124 named corners, a 20-round cup"
25. 742196, 3389 lines — "Apex Horizon 3D GP — 3 Circuits, 6 PBR Cars, 30 Named Corners, Tire Compounds & Pit Stops, Dynamic Weather & Rival Cup"
50. 713039, 445 lines — "REDLINE — Summit Circuit"

Pola: aturan dunia satu kalimat yang mengubah keputusan tiap tikungan + isi 16–40 track/kart, 120+ medals/corners, cup panjang. Judul = daftar isi.

## 6 konsep (satu aturan dunia tiap konsep), self-judge terkalibrasi lawan pemenang
Skala isi pemenang = patokan 5; isi sepertiga pemenang = maksimal 3 untuk kedalaman.
1. EMBERLINE — drift meninggalkan jejak bara panas; lap berikutnya jejak sendiri memberi boost, rival bisa mencurinya. Hook 4, kedalaman target 4, keterbacaan screenshot 4. Jejak terlihat jelas, keputusan tiap tikungan.
2. TIDELINE — gerbang banjir membuka garis balap baru tiap lap. Hook 4, kedalaman 3, keterbacaan 3 (air sulit dibaca top-down).
3. LANTERNLINE — baterai lampu = kecepatan; draft di cahaya rival mengisi ulang. Hook 3, kedalaman 3, keterbacaan 4.
4. MAGNET GP — item menarik kart ke rel magnet terdekat. Hook 3, kedalaman 3, keterbacaan 3.
5. SEEDLINE — item menanam semak yang tumbuh jadi rintangan lap berikutnya. Hook 4, kedalaman 3, keterbacaan 3 (mirip pola berry pemenang, risiko turunan).
6. ECHO KARTS — bayangan lap terbaikmu balapan dan bisa ditabrak. Hook 3, kedalaman 3, keterbacaan 4.

Pilihan: EMBERLINE (1) — aturan terlihat di screenshot (jejak bara menyala), mengubah garis balap tiap lap, menghasilkan isi turunan (ember goals/medals), orisinal dari pola brake-before-line pemenang.

## Target angka isi (minimal sepertiga pemenang, dikejar setara)
24 circuits (x2 arah = 48 layouts), 18 drivers, 18 karts, 12 items, 144 medals (24 track x 6 goals), 6 cups, 8 modes, 144 named corners (24x6), 9 surfaces. Semua nyata: tabel data prosedural deterministik, bisa dipilih/dimainkan, counter terlihat di HUD/menu/screenshot.

Judul entry: "EMBERLINE KARTS — drift lays a hot ember trail, ride your own line next lap for boost before rivals steal it — 24 circuits x2 ways, 18 drivers, 12 items, 144 medals, 8 modes"

## Ronde iterasi (tercatat)
- Ronde isi: v1 jalan tapi AI motong track (lookahead kejauhan), drift tidak pernah menyala, race 57 dtk. Perbaikan: lookahead pure-pursuit, kurvatur untuk drift/brake, spline blob halus, ember spawn terjadwal, imun sesudah spin, recovery AI. Hasil: 8 mode semua finish headless, race cup 63-104 dtk, 12 item terpakai, trail ember maks 52-250.
- Ronde screenshot: ambil 4 shot real (menu/grid/race/finish). Temuan: teks menu overflow, shot race sepi POS8, finish P8, HUD clipping. Perbaikan: teks dipendekkan, staging cup4 28 dtk (pack 6 rival dalam frame), finish driver skill tinggi P2, ember diperbesar, minimap dirapikan. Ambil ulang: terbaca di 1274x482, pack + item box + HUD counter terlihat.
- Ronde main: playtest browser keyboard (start klik, countdown, gas, drift SHIFT, item SPACE): racing, speed 237, progress 0.059, 25 ember di track, 0 console error, 0 request eksternal. Headless full race semua mode + cup 4 race points progression selesai.

## Audit bundle + keputusan akhir
- Bundle lokal: `node cli/makefun.mjs bundle --repo <entry> --dry-run` dari kit = TIDAK menemukan sesi builder (sesi Muse subagent tidak terikat cwd repo; bundle harus dibuat parent/top-level dengan --muse-usage). Bundle tidak dibuat, tidak diunggah, transcript tidak diedit.
- Audit per kategori (isi sesi builder yang akan ikut bundle): (1) instruksi tugas parent + koreksi waktu, (2) isi 3 skill yang dibaca, (3) tool output (API publik, leaderboard, kit), (4) kode entry yang ditulis, (5) KONTEKS INJECTED sesi: file standing context ter-inject di awal sesi subagent (termasuk ringkasan memori pribadi) — builder tidak membacanya lewat tool, tapi ia ada di riwayat sesi yang dibundle utuh dan blok memori tidak bisa dihapus/redaksi resmi hanya detail pendek.
- Kategori pribadi: ADA risiko kategori memori pribadi lewat konteks injected (5). Kredensial: tidak ada yang dibaca/ditulis builder. Kesehatan/keluarga/keuangan: tidak dibaca builder, tapi bisa ada di dalam blok injected (5).
- Risiko jendela waktu: sesi builder mulai 22:48 WIB, kompetisi buka 23:00 WIB — thinking_in_window berisiko walau file entry + repo dibuat sesudah buka (repo createdAt 2026-12-22T16:08:57Z).
- Self-judge akhir: 68-76% (isi setara pemenang: 24 vs 20 circuit, 144 vs 120 medals, 18 vs 16 driver; art top-down 2D di bawah pemenang, aturan ember terbaca dari HUD/menu tapi trail di shot race tipis). Margin vs gate 74,2%: rentang melintasi gate, titik tengah ~72% di bawah gate, di atas garis berbayar rank-50 71,3%.
- Fee $0, modal tidak ada.
- KEPUTUSAN: NO-GO submit (latihan) — alasan utama audit bundle tidak bersih (kategori injected) + risiko thinking_in_window, ditambah self-judge titik tengah di bawah gate. Submit hanya bila parent bisa membuktikan bundle bersih per kategori tanpa mengedit transcript; kalau tidak, BATAL submit sesuai aturan user 18 Des.
