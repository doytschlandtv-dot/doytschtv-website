"""Reel Ausweis rendern (30 fps, zwei Prozesse) und mischen. Aufruf: python3 render_ausweis.py <stimme.mp3> <ordner>
Ergebnis: reel-nur-stimme.mp4 und reel.mp4 (Stimme plus Clear Signal, leise, etwa -20 LUFS)."""
import sys, json, pathlib, subprocess, multiprocessing as mp
from playwright.sync_api import sync_playwright
H = pathlib.Path(__file__).resolve().parent
C = json.loads((H / "beispiele/reel-ausweis.json").read_text()); fps, dur = 30, C["dauer"]; N = int(dur * fps)
def teil(a, b, tmp):
    with sync_playwright() as p:
        br = p.chromium.launch(args=["--allow-file-access-from-files"]); pg = br.new_page(viewport={"width": 1080, "height": 1920})
        pg.goto((H / "reel-ausweis.html").as_uri()); pg.wait_for_load_state("networkidle"); pg.evaluate("document.fonts.ready.then(()=>1)")
        for i in range(a, b):
            pg.evaluate(f"render({i / fps})"); pg.screenshot(path=f"{tmp}/f{i:04d}.jpg", type="jpeg", quality=93)
        br.close()
if __name__ == "__main__":
    stimme, o = sys.argv[1], pathlib.Path(sys.argv[2]); tmp = o / "frames"; tmp.mkdir(parents=True, exist_ok=True)
    ps = [mp.Process(target=teil, args=(0, N // 2, tmp)), mp.Process(target=teil, args=(N // 2, N, tmp))]
    [p.start() for p in ps]; [p.join() for p in ps]; assert all(p.exitcode == 0 for p in ps)
    ff = ["ffmpeg", "-y", "-loglevel", "error"]
    subprocess.run(ff + ["-framerate", "30", "-i", f"{tmp}/f%04d.jpg", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", str(o / "stumm.mp4")], check=True)
    ab = int(C["stimme_ab"] * 1000); v = f"[1:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=7.6dB,alimiter=limit=0.8:level=false,adelay={ab}|{ab},apad,atrim=0:{dur}"
    aus = ["-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", str(dur), "-movflags", "+faststart"]
    subprocess.run(ff + ["-i", str(o / "stumm.mp4"), "-i", stimme, "-filter_complex", v + "[a]", "-map", "0:v", "-map", "[a]"] + aus + [str(o / "reel-nur-stimme.mp4")], check=True)
    m = f"{v},asplit[v1][v2];[2:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{dur},volume=0.16,afade=t=in:d=0.4,afade=t=out:st={dur-1.8}:d=1.8[m];[m][v2]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=400[d];[v1][d]amix=inputs=2:duration=first:normalize=0[a]"
    subprocess.run(ff + ["-i", str(o / "stumm.mp4"), "-i", stimme, "-i", str(H / "audio/clear-signal.mp3"), "-filter_complex", m, "-map", "0:v", "-map", "[a]"] + aus + [str(o / "reel.mp4")], check=True)
    print("ok")
