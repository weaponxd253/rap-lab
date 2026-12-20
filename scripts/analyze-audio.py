"""Estimate a BPM grid from local audio. Human downbeat/loop review is still required.
Requires the user's existing scipy/numpy/soundfile installation; not a game dependency.
"""
import json
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
manifest = ROOT / 'assets/audio/metadata/instrumentals.json'
rows = json.loads(manifest.read_text(encoding='utf-8'))
for row in rows:
    path = ROOT / 'assets' / row['file']
    row['durationSeconds'] = round(sf.info(path).duration, 3)
    samples, sr = sf.read(path, frames=sf.info(path).samplerate*90, dtype='float32', always_2d=True)
    samples = signal.resample_poly(samples.mean(axis=1), 1, 4)
    sr = sr/4
    hop = 128
    _, times, spectrum = signal.stft(samples, fs=sr, nperseg=512, noverlap=512-hop)
    magnitude = np.abs(spectrum)
    # Positive spectral flux emphasizes attacks, with compression to avoid one loud hit dominating.
    flux = np.maximum(0, np.diff(np.sqrt(magnitude), axis=1)).mean(axis=0)
    envelope = np.minimum(flux/(np.percentile(flux, 90)+1e-9), 3)
    times = times[1:]
    if len(times) < 100:
        print(f"Insufficient pulses: {row['title']}", flush=True)
        continue
    centered = envelope-envelope.mean()
    correlation = signal.correlate(centered, centered, method='fft')[len(centered)-1:]
    lags = np.arange(len(correlation))
    minimum, maximum = 65, 180
    valid = (lags >= sr/hop*60/maximum) & (lags <= sr/hop*60/minimum)
    peaks, _ = signal.find_peaks(np.where(valid, correlation, 0))
    peaks = sorted((p for p in peaks if valid[p]), key=lambda p:correlation[p], reverse=True)[:8]
    if not peaks:
        print(f"No periodic pulse found: {row['title']}", flush=True)
        continue
    best = None
    for peak in peaks:
        candidate = 60*sr/hop/peak
        for bpm in np.arange(candidate*.982, candidate*1.018, .1):
            period = 60/bpm
            phases = np.arange(0, period, hop/sr)
            grid = phases[:, None]+np.arange(int(times[-1]/period))[None, :]*period
            scores = np.interp(grid, times, envelope).mean(axis=1)
            phase_index = int(scores.argmax())
            # Use the initial editorial BPM only to resolve octave ambiguity, not as a measurement.
            score = scores[phase_index]*(1-.08*abs(np.log2(bpm/row['bpm'])))
            if best is None or score > best[0]:
                best = (score, bpm, phases[phase_index])
    _, bpm, phase = best
    period = 60/bpm
    grid = phase+np.arange(int(times[-1]/period))*period
    strengths = np.interp(grid, times, envelope)
    hits = grid[strengths >= np.percentile(envelope, 65)]
    offset = float(hits[0]) if len(hits) else float(phase)
    row['bpm'] = round(float(bpm), 1)
    row['beatOffsetSeconds'] = round(offset, 3)
    row['timingAnalysis'] = dict(method='spectral-flux-pulse-grid', analyzedSeconds=round(len(samples)/sr, 2),
        detectedPulses=len(hits), gridStrength=round(float(best[0]), 3))
    # A detected pulse is not proof of the first musical downbeat or an authored loop seam.
    row['timingStatus'] = 'estimated-needs-review'
    manifest.write_text(json.dumps(rows, indent=2)+'\n', encoding='utf-8')
    print(f"{row['title']}: {row['bpm']} BPM, pulse offset {row['beatOffsetSeconds']}s", flush=True)
