# Reel-Baukasten (DoytschlandTv)
Rendern: `python3 tools/reel2/render.py kx out.mp4 <dauer_s> <abs-pfad-zur-config.json>` (7 bis 10 Min, im Hintergrund). Config-Beispiel: `beispiele/reel-kx.json` (Szenentypen hook, zahl, fakten, einordnung, betrifft, meinung, cta; Bildpfade relativ zu `tools/reel2/`). Handgebaute Reels: Modi e1 bis e4, d1, d2, m1, a1.
Stimme: ElevenLabs "Cengiz Bozkurt_Deutsch", Modell eleven_v4, ein zusammenhängender Take mit "..." als Pausen. Mix: Stimme `adelay=400,volume=1.7`, Musik `audio/clear-signal.mp3` `volume=0.4` plus `sidechaincompress=threshold=0.02:ratio=10:attack=15:release=400`, `amix=inputs=2:duration=first:normalize=0`.
Cover: `python3 tools/reel2/cover.py` (Texte im Skript anpassen), schreibt nach `cover/`.
Briefing: Projekt DoytschlandTv, `redaktion/briefing-youtube-videos-baukasten-2026-10-25.md`.
Reel Rüstungsexporte (28.12.2026): `reel-ruestung.html`, Fotos in `fotos-ruestung/`. Bilder/Cover/Film: `render_ruestung.py ruestung bilder|cover|film ...`, Ton: `vorrat_ton.sh`. Neue Bildmittel: vollflächiges Foto mit Verlauf (`VOLL`), Balkenliste mit Stempel, Verlauf ohne feste Grenze.
Fassung 3 (28.12.2026, roter Faden Kiste und Schranke, nur Inter): `reel-ruestung-3.html`, Aufruf `render_ruestung.py ruestung3 ...`. Zeiten in `Z` sind Wortzeiten aus `stimme-3.mp3`. Ton: `vorrat_ton.sh stimme-3.mp3 52.1 aus.wav 0.6`.
