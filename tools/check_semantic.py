"""Check M28 against the cached verse vectors created by semantic.py, offline."""
import hashlib
import json
import os
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / 'output/research-packages'))
os.environ['OPENBLAS_NUM_THREADS'] = '2'
import numpy as np

scores = json.loads((root / 'data/semantic.json').read_bytes())
works = {}
for key, digest in scores['sha'].items():
    raw = (root / 'data' / (key + '.json')).read_bytes()
    assert hashlib.sha256(raw).hexdigest() == digest, key
    works[key] = json.loads(raw)

pool = list(dict.fromkeys(t for work in works.values() for t in work.values()))
name = hashlib.sha256(json.dumps(pool).encode()).hexdigest()[:20] + '.npy'
cache = root / 'output/minilm' / name
if not cache.exists():
    raise SystemExit('The local verse vectors are missing. Run tools/semantic.py to generate them.')
vectors = np.load(cache)
assert len(vectors) == len(pool)
assert np.allclose(np.linalg.norm(vectors, axis=1), 1, atol=.00001)
lookup = dict(zip(pool, vectors))
turns = mirrors = 0
# Scores are in thousandths. Allow half a unit for rounding plus floating point noise.
for key, book in works.items():
    chapter = [ref.split(':')[0] for ref in book]
    x = np.stack([lookup[t] for t in book.values()]).astype(float)
    for i, row in enumerate(scores[key]):
        if i and chapter[i] == chapter[i-1]:
            # Unit vectors let us use squared distance in place of cosine distance.
            assert abs(row[0] - 500 * np.sum((x[i] - x[i-1])**2)) < .501, (key, i)
            turns += 1
        else:
            assert row[0] is None
        for radius in (2, 3, 4):
            fits = i >= radius and i+radius < len(x) and chapter[i-radius] == chapter[i+radius]
            v = row[radius-1]
            if not fits:
                assert v is None
                continue
            left, right = x[i-radius:i], x[i+1:i+radius+1]
            # The dot product of the two means equals the mean over every pairing.
            expected = (left.mean(axis=0) @ right.mean(axis=0)) * 1000
            paired = np.sum(left * right[::-1]) * 1000 / radius
            assert max(abs(v[0] - paired), abs(v[1] - expected)) < .501, (key, i, radius)
            mirrors += 1
print(turns, 'transitions and', mirrors, 'mirrors verified within stored precision.')
