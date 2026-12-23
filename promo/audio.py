"""
Soundtrack for the MangalaMate promo: voice-over, original music and sound effects, mixed.

    python promo/audio.py      -> promo/out/timing.json   (scene timing stretched to fit the voice)
                                  promo/out/audio/mix.wav (final mix, before loudness)
Then: node promo/render.mjs (reads timing.json, adds mix.wav).

Voice: Kokoro-82M (open source, Apache-2.0), run on this PC: nothing is sent anywhere.
Set "engine": "edge" in voiceover.json to use Microsoft neural voices via edge-tts instead. Music and effects are
synthesised here from scratch (no samples), so the whole track is original and free to post.
"""
import asyncio, json, pathlib, subprocess
import numpy as np
import imageio_ffmpeg

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "out"
AUD = OUT / "audio"
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 44100
rng = np.random.default_rng(7)

# Scenes in the original 42 s timeline (promo.html), one voice line each.
SCENES = [(0.0, 3.3), (3.3, 9.3), (9.3, 13.0), (13.0, 17.2), (17.2, 21.0), (21.0, 25.4), (25.4, 29.0), (29.0, 32.4), (32.4, 36.2), (36.2, 42.0)]
LEAD = [0.35, 0.3, 0.35, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.6]  # voice starts this long after a scene begins
TAIL = 0.55  # breathing room after a line before the next scene


# ---------------------------------------------------------------- voice
def decode(path):
    raw = subprocess.run([FF, "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def synth_kokoro(cfg, lines, prefix="vo"):
    """One WAV per line. Voices: af_heart, af_bella, bf_emma, am_michael, bm_george... ('a' = US, 'b' = UK)."""
    from kokoro import KPipeline
    import soundfile as sf
    voice = cfg["voice"]
    pipe = KPipeline(lang_code=voice[0], repo_id="hexgrad/Kokoro-82M")
    paths = []
    for i, text in enumerate(lines):
        # [word](/phonemes/) tells Kokoro how to say a word; "MangalaMate" → MUNG-guh-luh Mate.
        text = text.replace("MangalaMate", "[MangalaMate](/mˈʌŋɡələ mˈAt/)")
        parts = [a for _, _, a in pipe(text, voice=voice, speed=cfg.get("speed", 1.0), split_pattern=None)]
        audio = np.concatenate([np.asarray(a, dtype=np.float32) for a in parts])
        path = AUD / f"{prefix}-{i:02d}.wav"
        sf.write(str(path), audio, 24000)
        paths.append(path)
    return paths


async def synth_edge(cfg, lines):
    import edge_tts
    paths = []
    for i, text in enumerate(lines):
        p = AUD / f"vo-{i:02d}.mp3"
        await edge_tts.Communicate(text.replace("MangalaMate", "Mangala Mate"), cfg["voice"], rate=cfg.get("rate", "+0%")).save(str(p))
        paths.append(p)
    return paths


def make_voice(cfg):
    if cfg.get("engine", "kokoro") == "edge":
        paths = asyncio.run(synth_edge(cfg, cfg["lines"]))
    else:
        paths = synth_kokoro(cfg, cfg["lines"])
    clips = []
    for p in paths:
        x = decode(p)
        idx = np.nonzero(np.abs(x) > 0.015)[0]
        x = x[max(0, idx[0] - int(0.03 * SR)): idx[-1] + int(0.12 * SR)]  # trim padding
        x *= 0.7 / (np.max(np.abs(x)) + 1e-9)
        clips.append(x)
    return clips


# ---------------------------------------------------------------- timing
def plan_timing(clips):
    segs, t = [], 0.0
    for k, ((a, b), clip) in enumerate(zip(SCENES, clips)):
        need = LEAD[k] + len(clip) / SR + TAIL
        if k == len(SCENES) - 1:
            need = max(need + 2.2, b - a)  # end card holds after the last line
        length = max(b - a, need)
        segs.append({"from": a, "to": b, "start": round(t, 4), "end": round(t + length, 4)})
        t += length
    return segs


def remap(orig, segs):
    """Original video time -> new (stretched) time."""
    for s in segs:
        if orig <= s["to"]:
            k = (orig - s["from"]) / (s["to"] - s["from"])
            return s["start"] + k * (s["end"] - s["start"])
    return segs[-1]["end"]


# ---------------------------------------------------------------- synthesis helpers
def note_hz(n):  # MIDI note -> Hz
    return 440.0 * 2 ** ((n - 69) / 12)


def env(n, a=0.005, d=0.3, s=0.0, r=0.05, sus_len=0.0):
    a_n, d_n, h_n, r_n = int(a * SR), int(d * SR), int(sus_len * SR), int(r * SR)
    e = np.concatenate([np.linspace(0, 1, max(a_n, 1)), np.linspace(1, s, max(d_n, 1)), np.full(h_n, s), np.linspace(s, 0, max(r_n, 1))])
    return np.pad(e, (0, max(0, n - len(e))))[:n]


def add(buf, start, sig, gain=1.0, pan=0.0):
    i = int(start * SR)
    if i >= buf.shape[1] or i + len(sig) <= 0:
        return
    j = min(buf.shape[1], i + len(sig))
    seg = sig[: j - i] * gain
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[0, i:j] += seg * l * 1.414
    buf[1, i:j] += seg * r * 1.414


def pluck(hz, dur=1.4, bright=1.0):
    """Veena-ish pluck: harmonics that fade faster the higher they are, a touch of shimmer."""
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for h in range(1, 9):
        amp = (1 / h ** 1.1) * (bright if h > 2 else 1)
        out += amp * np.sin(2 * np.pi * hz * h * (1 + 0.0007 * h) * t) * np.exp(-t * (2.2 + 1.6 * h))
    out *= env(len(t), a=0.003, d=dur, s=0.0, r=0.01)
    return out * 0.5


def pad(hzs, dur, attack=0.8, release=1.2):
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for hz in hzs:
        for det in (-0.12, 0.0, 0.12):
            f = hz * 2 ** (det / 12)
            for h, amp in ((1, 1.0), (2, 0.35), (3, 0.15), (4, 0.06)):
                out += amp * np.sin(2 * np.pi * f * h * t + rng.uniform(0, 6.28))
    out *= 0.5 + 0.5 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.23 * t))  # slow swell
    e = np.minimum(1, t / attack) * np.minimum(1, (dur - t) / release).clip(0)
    return out * e / (len(hzs) * 3 * 1.6)


def bell(hz, dur=2.5):
    t = np.arange(int(dur * SR)) / SR
    out = sum(a * np.sin(2 * np.pi * hz * m * t) * np.exp(-t * d) for m, a, d in ((1, 1, 1.6), (2.76, 0.45, 3.2), (5.4, 0.25, 5.5), (8.93, 0.12, 8)))
    return out * env(len(t), a=0.002, d=dur, s=0, r=0.01) * 0.45


def dhum(dur=0.6, f0=150, f1=52):
    t = np.arange(int(dur * SR)) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 18)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 6.5) * 0.9


def tak(dur=0.18):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = np.diff(rng.standard_normal(n + 1))
    tone = np.sin(2 * np.pi * 420 * t) * 0.5
    return (noise * 0.25 + tone) * np.exp(-t * 32) * 0.55


def shaker(dur=0.08):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.diff(np.diff(rng.standard_normal(n + 2)))
    return s * env(n, a=0.008, d=dur, s=0) * 0.06


def whoosh(dur=0.7, up=True):
    n = int(dur * SR)
    t = np.arange(n) / SR
    w = rng.standard_normal(n)
    hi = np.diff(w, prepend=0)
    k = t / dur if up else 1 - t / dur
    sig = (w * (1 - k) * 0.35 + hi * k * 0.5)
    e = np.sin(np.pi * t / dur) ** 2
    return sig * e * 0.18


def riser(dur=1.4):
    t = np.arange(int(dur * SR)) / SR
    f = 200 * 2 ** (t / dur * 3)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15
    noise = np.diff(rng.standard_normal(len(t) + 1)) * 0.12
    return (tone + noise) * (t / dur) ** 2 * 0.6


def click(hz=1900, dur=0.05, g=0.4):
    t = np.arange(int(dur * SR)) / SR
    return (np.sin(2 * np.pi * hz * t) + 0.3 * rng.standard_normal(len(t))) * np.exp(-t * 90) * g


def pop(dur=0.12):
    t = np.arange(int(dur * SR)) / SR
    f = 380 + 700 * (t / dur)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * 0.35


def thud():
    t = np.arange(int(0.5 * SR)) / SR
    return dhum(0.5, 120, 45) * 0.9 + np.diff(rng.standard_normal(len(t) + 1)) * np.exp(-t * 40) * 0.2


def shutter():
    a = click(2600, 0.03, 0.5)
    b = np.zeros(int(0.06 * SR))
    return np.concatenate([a, b, click(1800, 0.05, 0.45)])


def room(buf, mix=0.22):
    """Tiny reverb: a few decaying, slightly spread echoes."""
    out = buf.copy()
    for d, g in ((0.043, 0.5), (0.071, 0.42), (0.113, 0.33), (0.167, 0.25), (0.229, 0.18), (0.311, 0.12)):
        n = int(d * SR)
        out[0, n:] += buf[1, :-n] * g * mix
        out[1, n:] += buf[0, :-n] * g * mix
    return out


# ---------------------------------------------------------------- score
def compose(total, segs, T):
    music = np.zeros((2, int(total * SR) + SR))
    fx = np.zeros_like(music)
    meet = segs[2]["start"]           # "Meet MangalaMate": the reveal
    groove_end = segs[9]["start"]     # end card
    bpm = 92
    beat = 60 / bpm
    bar = 4 * beat

    # 1) Hook + problem: a soft, slightly uneasy Bm pad and a ticking clock that gets busier.
    add(music, 0.0, pad([note_hz(n) for n in (47, 54, 59, 62)], meet + 0.6, attack=1.2, release=0.8), 0.55)
    k, tick = 0, meet - beat / 2
    while tick > 0.4:
        busy = tick > segs[1]["start"]
        if busy or k % 2 == 0:
            n = 83 if k % 2 else 78
            add(music, tick, pluck(note_hz(n), 0.4, 0.6), 0.16 + (0.1 if busy else 0), pan=0.35 if k % 2 else -0.35)
        tick -= beat / 2
        k += 1
    add(fx, meet - 1.4, riser(1.4), 0.9)

    # 2) Reveal: bells + bright D major, then the groove.
    for i, n in enumerate((74, 78, 81, 86)):
        add(fx, meet + i * 0.09, bell(note_hz(n), 3.0), 0.5, pan=-0.3 + i * 0.2)
    add(fx, meet, dhum(0.9, 160, 45), 0.9)
    prog = [(50, (62, 66, 69)), (45, (61, 64, 69)), (47, (62, 66, 71)), (43, (62, 67, 71))]  # D A Bm G
    arp = [0, 1, 2, 1, 0, 2, 1, 2]
    t, b = meet, 0
    while t < groove_end:
        root, chord = prog[b % 4]
        drums = t >= segs[3]["start"] - 0.01
        add(music, t, pad([note_hz(n) for n in chord], bar + 0.8, attack=0.25, release=0.9), 0.42)
        for i in range(8):  # 8th-note pluck arpeggio
            tt = t + i * beat / 2
            if tt >= groove_end:
                break
            n = chord[arp[i]] + (12 if i in (2, 5) else 0)
            add(music, tt, pluck(note_hz(n), 1.0), 0.22 if drums else 0.15, pan=-0.4 + 0.8 * (i % 2))
        for i, (off, n) in enumerate(((0, root), (2 * beat, root), (3.5 * beat, root + 7))):
            if t + off < groove_end:
                add(music, t + off, pluck(note_hz(n - 12), 0.9, 0.3) * 1.6, 0.5)
        if drums:
            for off in (0, 1.5 * beat, 2 * beat + 0.75 * beat):
                if t + off < groove_end:
                    add(music, t + off, dhum(), 0.55)
            for off in (beat, 3 * beat):
                if t + off < groove_end:
                    add(music, t + off, tak(), 0.5, pan=0.15)
            for i in range(16):
                if t + i * beat / 4 < groove_end:
                    add(music, t + i * beat / 4, shaker(), 1.0 if i % 2 else 0.55, pan=0.45)
        t += bar
        b += 1

    # 3) End card: drums out, warm D major, sparkle, final hit on the button.
    end = segs[9]
    add(music, end["start"] - 0.2, pad([note_hz(n) for n in (50, 62, 66, 69, 74)], end["end"] - end["start"] + 0.2, attack=0.6, release=2.2), 0.6)
    cta = T(37.9)
    for i, n in enumerate((74, 78, 81, 86, 90)):
        add(fx, cta + i * 0.07, bell(note_hz(n), 3.5), 0.42, pan=-0.4 + i * 0.2)
    add(fx, cta, dhum(1.0, 150, 42), 0.8)
    for i in range(10):
        add(fx, cta + 0.8 + i * 0.32, bell(note_hz(86 + (2, 4, 7, 9, 11)[i % 5]), 1.6), 0.12, pan=rng.uniform(-0.7, 0.7))
    add(music, end["end"] - 2.2, bell(note_hz(62), 2.4), 0.35)

    # 4) Sound effects on the action (original times, mapped).
    for s in segs[1:]:
        add(fx, s["start"] - 0.25, whoosh(0.55), 0.9, pan=rng.uniform(-0.3, 0.3))
    for i in range(8):
        add(fx, T(3.9 + i * 0.16), pop(), 0.45, pan=-0.6 + 0.17 * i)
    add(fx, T(6.9), thud(), 0.9)
    add(fx, T(8.2), whoosh(0.6, up=False), 1.0)
    for i in range(5):
        add(fx, T(8.5 + 5.3 + i * 0.26), click(2300 + 150 * i, 0.04, 0.35), 0.7, pan=0.1)
    add(fx, T(10.35 + 5.3), click(1500), 0.8)
    add(fx, T(11.0 + 5.3), click(1300), 0.8)
    for i, n in enumerate((81, 86, 90)):
        add(fx, T(11.2 + 5.3) + i * 0.08, bell(note_hz(n), 1.4), 0.3)
    add(fx, T(12.4 + 5.3), whoosh(1.2), 0.6)
    for i in range(3):
        add(fx, T(13.1 + 5.3 + i * 0.22), pop(), 0.3)
    add(fx, T(16.1 + 5.3), bell(note_hz(88), 1.6), 0.45)
    add(fx, T(16.1 + 5.3) + 0.16, bell(note_hz(93), 1.8), 0.45)
    add(fx, T(17.0 + 5.3), pop(), 0.4)
    add(fx, T(18.25 + 5.3), click(1400), 0.8)
    for i, n in enumerate((74, 78, 81, 86)):
        add(fx, T(18.55 + 5.3) + i * 0.07, bell(note_hz(n), 1.8), 0.32)
    add(fx, T(20.4 + 5.3), whoosh(0.8), 0.6)
    add(fx, T(21.25 + 5.3), shutter(), 0.9)
    add(fx, T(22.2 + 5.3), pop(), 0.4)
    for i in range(3):
        add(fx, T(25.1 + 5.3 + i * 0.2), pop(), 0.4, pan=-0.5 + i * 0.5)
    for i in range(6):
        add(fx, T(32.9 + i * 0.15), pop(), 0.28, pan=-0.4 + 0.16 * i)

    return room(music, 0.3), room(fx, 0.18)


def duck(voice_mono, n):
    """Music gain: full when nobody speaks, about -12 dB under the voice, with smooth attack/release."""
    lvl = np.zeros(n)
    m = min(n, len(voice_mono))
    lvl[:m] = np.abs(voice_mono[:m]) > 0.02
    win = int(0.25 * SR)
    hold = np.convolve(lvl, np.ones(win), "same") > 0
    g = np.where(hold, 0.24, 1.0)
    k = int(0.12 * SR)
    return np.convolve(np.pad(g, (k, k), mode="edge"), np.ones(k) / k, "same")[k:-k][:n]


def main():
    AUD.mkdir(parents=True, exist_ok=True)
    cfg = json.loads((ROOT / "voiceover.json").read_text(encoding="utf-8"))
    clips = make_voice(cfg)
    segs = plan_timing(clips)
    total = segs[-1]["end"]
    (OUT / "timing.json").write_text(json.dumps({"duration": total, "segments": segs}, indent=2))
    T = lambda orig: remap(orig, segs)

    music, fx = compose(total, segs, T)
    n = music.shape[1]
    voice = np.zeros(n)
    for k, clip in enumerate(clips):
        i = int((segs[k]["start"] + LEAD[k]) * SR)
        voice[i: i + len(clip)] += clip[: n - i]

    d = duck(voice, n)
    mix = music * 0.55 * d + fx * 0.75 * (0.55 + 0.45 * d)  # effects dip a little under the voice too
    mix[0] += voice * 1.0
    mix[1] += voice * 1.0
    # Fade the very end, trim to length, soft-limit.
    L = int(total * SR)
    mix = mix[:, :L]
    mix[:, -int(1.5 * SR):] *= np.linspace(1, 0, int(1.5 * SR)) ** 1.5
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    mix *= 0.89 / np.max(np.abs(mix))

    pcm = (mix.T * 32767).astype("<i2").tobytes()
    import wave
    with wave.open(str(AUD / "mix.wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm)
    for k, s in enumerate(segs):
        print(f"scene {k}: {s['from']:5.1f}-{s['to']:5.1f}  ->  {s['start']:6.2f}-{s['end']:6.2f}  (x{(s['end']-s['start'])/(s['to']-s['from']):.2f})  voice {len(clips[k])/SR:.2f}s")
    print(f"total {total:.2f}s -> {AUD / 'mix.wav'}")


if __name__ == "__main__":
    main()
