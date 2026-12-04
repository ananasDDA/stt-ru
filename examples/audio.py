"""Любой аудиофайл в моно PCM через ffmpeg."""
import subprocess

import numpy as np


def load_pcm16(path: str, rate: int = 16000) -> np.ndarray:
    cmd = ["ffmpeg", "-nostdin", "-i", path, "-f", "s16le", "-ac", "1", "-ar", str(rate), "-"]
    proc = subprocess.run(cmd, capture_output=True)
    if proc.returncode != 0:
        raise RuntimeError(
            f"ffmpeg exited with code {proc.returncode} for {path!r}\n"
            f"command: {' '.join(cmd)}\n"
            f"stderr:\n{proc.stderr.decode(errors='replace')}"
        )
    return np.frombuffer(proc.stdout, dtype=np.int16)
