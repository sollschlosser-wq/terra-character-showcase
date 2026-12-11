"""Render four original ambient score sketches. Requires numpy and ffmpeg."""
from pathlib import Path
import subprocess
import tempfile
import wave
import numpy as np

RATE, SECONDS = 32000, 32
OUT = Path(__file__).resolve().parents[1] / 'assets' / 'scores'
OUT.mkdir(parents=True, exist_ok=True)

SCORES = {
    'lake': ([[50, 57, 60, 64], [46, 53, 57, 62], [48, 55, 58, 62], [45, 52, 57, 60]], [74, 77, 81, 76, 72, 69, 74, 76], .0),
    'altar': ([[38, 50, 57, 63], [38, 48, 55, 62], [41, 50, 57, 64], [38, 45, 52, 58]], [74, 75, 69, 72, 74, 68, 69, 62], .034),
    'temple': ([[48, 55, 62, 67], [46, 53, 60, 65], [50, 57, 64, 69], [48, 55, 62, 65]], [79, 86, 81, 74, 77, 84, 79, 74], .0),
    'wardrobe': ([[53, 60, 64, 69], [50, 57, 60, 65], [46, 53, 57, 62], [48, 55, 60, 64]], [77, 81, 84, 79, 76, 81, 74, 72], .0),
}

def tone(note, seconds, bell=False):
    t = np.arange(int(seconds * RATE)) / RATE
    freq = 440 * 2 ** ((note - 69) / 12)
    if bell:
        return (.7 * np.sin(2*np.pi*freq*t) * np.exp(-t/1.3) + .18*np.sin(2*np.pi*freq*2.003*t)*np.exp(-t/.65)) * np.minimum(t/.015, 1)
    envelope = np.sin(np.pi * np.clip(t/seconds, 0, 1)) ** 1.6
    return (np.sin(2*np.pi*freq*t + .08*np.sin(2*np.pi*.09*t)) + .24*np.sin(2*np.pi*freq*2*t)) * envelope

def add(song, signal, start, level, pan=0):
    indices = (np.arange(len(signal)) + int(start*RATE)) % len(song)
    for channel, gain in enumerate([np.sqrt((1-pan)/2), np.sqrt((1+pan)/2)]):
        np.add.at(song[:, channel], indices, signal*level*gain)

for key, (chords, melody, pulse) in SCORES.items():
    song = np.zeros((RATE*SECONDS, 2), dtype=np.float64)
    for bar, chord in enumerate(chords):
        for voice, note in enumerate(chord):
            add(song, tone(note, 12), bar*8, .038, (voice-1.5)*.32)
    # A repeated three-note call evokes the chain motif without using a recording.
    for i, note in enumerate(melody):
        add(song, tone(note, 4.8, True), i*4+.8, .045, np.sin(i*1.4)*.6)
    for start in [2., 18.]:
        for i, note in enumerate([86, 81, 88]):
            add(song, tone(note, 2.7, True), start+i*.42, .018, (i-1)*.4)
    if pulse:
        for beat in np.arange(0, SECONDS, 1.5):
            t = np.arange(int(RATE*.8))/RATE
            add(song, np.sin(2*np.pi*55*t)*np.exp(-t*6)*np.minimum(t/.02, 1), beat, pulse)
    # Quiet deterministic air; no external recordings or samples.
    rng = np.random.default_rng(840+list(SCORES).index(key))
    for channel in range(2):
        noise = rng.normal(0, 1, len(song))
        air = np.convolve(np.r_[noise[-95:], noise], np.ones(96)/96, mode='valid')
        song[:, channel] += air*.012
    song = np.tanh(song*2.0)*.72
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as temp:
        wav_path = Path(temp.name)
    with wave.open(str(wav_path), 'wb') as wav:
        wav.setnchannels(2); wav.setsampwidth(2); wav.setframerate(RATE)
        wav.writeframes((np.clip(song, -1, 1)*32767).astype('<i2').tobytes())
    target = OUT / f'{key}.mp3'
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(wav_path), '-codec:a', 'libmp3lame', '-b:a', '96k', '-metadata', f'title=Terra {key} - ambient sketch', str(target)], check=True)
    wav_path.unlink()
    print(key, target.stat().st_size, 'peak', round(float(np.abs(song).max()), 4))
