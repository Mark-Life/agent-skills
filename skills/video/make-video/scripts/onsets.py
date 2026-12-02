# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa", "numpy"]
# ///
"""Sound onset detector. Writes a TSV with one row per onset.

Usage:
  uv run scripts/onsets.py <audio> <out.tsv> [--percentile 60]

--percentile P keeps onsets whose strength is at or above the P-th percentile
(default 60: strong onsets only; 0 keeps everything, used by check.ts).

Columns:
  time_s       onset time in seconds
  strength     onset envelope value
  centroid_hz  spectral centroid; high = click/whoosh/noise, low = thump/boom
  rms_db       level at the onset
  flatness     0 tonal .. 1 noise
  hf_rise_db   9-16 kHz level jump vs the 150 ms before (snap, sizzle; needs a source of 32 kHz or more)
  lf_rise_db   20-150 Hz level jump vs the 150 ms before (thump, boom)
"""
import argparse

import librosa
import numpy as np

SR = 32000
HOP = 320  # 10 ms


def band_db(spec, freqs, lo, hi):
    """Band level in dB, floored at -100 so digital silence does not inflate rises."""
    return np.maximum(20 * np.log10(spec[(freqs >= lo) & (freqs < hi)].mean(0) + 1e-9), -100)


def rise(level, i):
    """Max level in the 60 ms from frame i minus the median of the 150 ms before."""
    before = level[max(0, i - 15) : max(1, i - 2)]
    after = level[i : i + 6]
    return float(after.max() - np.median(before)) if len(after) else 0.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("out")
    ap.add_argument("--percentile", type=float, default=60)
    a = ap.parse_args()

    y, sr = librosa.load(a.audio, sr=SR, mono=True)
    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=HOP)
    frames = librosa.onset.onset_detect(onset_envelope=env, sr=sr, hop_length=HOP, units="frames", backtrack=False)
    times = librosa.frames_to_time(frames, sr=sr, hop_length=HOP)

    spec = np.abs(librosa.stft(y, n_fft=2048, hop_length=HOP))
    freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
    hf = band_db(spec, freqs, 9000, 16000)
    lf = band_db(spec, freqs, 20, 150)
    cent = librosa.feature.spectral_centroid(S=spec, sr=sr)[0]
    rms = librosa.feature.rms(S=spec)[0]
    flat = librosa.feature.spectral_flatness(S=spec)[0]

    thr = np.percentile(env[frames], a.percentile) if len(frames) else 0
    n = len(cent)
    with open(a.out, "w") as f:
        f.write("time_s\tstrength\tcentroid_hz\trms_db\tflatness\thf_rise_db\tlf_rise_db\n")
        for fr, t in zip(frames, times):
            if env[fr] < thr:
                continue
            i = min(int(fr), n - 1)
            f.write(
                f"{t:.3f}\t{env[fr]:.1f}\t{cent[i]:.0f}\t{20 * np.log10(rms[i] + 1e-9):.1f}"
                f"\t{flat[i]:.3f}\t{rise(hf, i):.1f}\t{rise(lf, i):.1f}\n"
            )


if __name__ == "__main__":
    main()
