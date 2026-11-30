"""Rebuild the displayed envelope from the tracked Charlie Huang recording."""
from array import array
from hashlib import sha256
from pathlib import Path
from statistics import fmean
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
FILE = 'assets/audio/liu_shui.mp3'
RATE = 16000
SECONDS = 32
BIN = 1600

raw = subprocess.check_output([
    'ffmpeg', '-v', 'error', '-i', str(ROOT / FILE), '-t', str(SECONDS),
    '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-',
])
pcm = array('h', raw)
if sys.byteorder != 'little':
    pcm.byteswap()
assert len(pcm) == RATE * SECONDS
# One offset for the entire excerpt preserves the relative amplitude of every bin.
offset = fmean(pcm)
envelope = []
for start in range(0, len(pcm), BIN):
    window = pcm[start:start + BIN]
    envelope.append([round((v - offset) / 32768, 4) for v in (min(window), max(window))])
output = dict(recordId='guqin', versionId='huang-performance', file=FILE,
              sha256=sha256((ROOT / FILE).read_bytes()).hexdigest(),
              rangeSeconds=[0, SECONDS], sampleRate=RATE, binSamples=BIN,
              dcOffset=round(offset / 32768, 6), units='FS', minMax=envelope)
(ROOT / 'data/music/analysis/flowing-water.json').write_text(
    json.dumps(output, separators=(',', ':')) + '\n')
