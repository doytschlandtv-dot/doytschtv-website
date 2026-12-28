"""Rendert reel-ruestung.html. Bilder: render_ruestung.py ruestung bilder <ordner> t1,t2,..  Cover: ... cover <datei.jpg>  Film ohne Ton: ... film <aus.mp4> <dauer>"""
import sys, pathlib, subprocess, tempfile
from concurrent.futures import ProcessPoolExecutor
from playwright.sync_api import sync_playwright
# Fassung 3: Name "ruestung3" nimmt reel-ruestung-3.html
H = pathlib.Path(__file__).with_name("reel-ruestung-3.html" if len(sys.argv) > 1 and sys.argv[1] == "ruestung3" else "reel-ruestung.html").resolve().as_uri()
def shots(mode, times, names, extra=""):
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--allow-file-access-from-files"]); pg = b.new_page(viewport={"width": 1080, "height": 1920})
        pg.on("pageerror", lambda e: print("FEHLER", e))
        pg.goto(H + "?m=" + mode + extra); pg.wait_for_load_state("networkidle"); pg.evaluate("document.fonts.ready.then(()=>render(0))")
        for t, n in zip(times, names):
            pg.evaluate(f"render({t})"); pg.screenshot(path=str(n), type="jpeg", quality=93)
        b.close()
if __name__ == "__main__":
    m, art, out = sys.argv[1:4]; out = pathlib.Path(out)
    if art == "cover": shots(m, [0], [out], "&cover=1")
    elif art == "bilder":
        out.mkdir(parents=True, exist_ok=True); ts = [float(x) for x in sys.argv[4].split(",")]; shots(m, ts, [out / f"{m}-{t:05.1f}.jpg" for t in ts])
    else:
        d = float(sys.argv[4]); n = round(d * 30); tmp = pathlib.Path(tempfile.mkdtemp())
        with ProcessPoolExecutor(2) as ex:
            fs = [ex.submit(shots, m, [i / 30 for i in range(k, n, 2)], [tmp / f"f{i:04d}.jpg" for i in range(k, n, 2)]) for k in (0, 1)]
            [f.result() for f in fs]
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", str(tmp / "f%04d.jpg"), "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", str(out)], check=True)
        print("ok", out)
