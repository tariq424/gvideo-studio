"""A Windows jobs path stays absolute and is never joined onto the app folder."""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "app"))
from studio import config  # noqa: E402


def test_windows_jobs_dir_is_not_prefixed_with_the_cwd():
    raw = r"F:\videos\video_studio\jobs"
    got = config.disk_path(raw)
    assert got.is_absolute()
    assert "gvideo-studio" not in str(got)
    if os.name == "nt":
        assert got == Path(raw)
    else:
        assert got == Path("/F/videos/video_studio/jobs")
