"""Repair ownership of the dedicated local-data volume before the app starts."""

from __future__ import annotations

import os
import pwd
from pathlib import Path


DATA_DIR = Path(os.environ.get("NORDBREW_DATA_DIR", "/app/data"))


def main() -> None:
    account = pwd.getpwnam("app")
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    for root, directories, files in os.walk(DATA_DIR, followlinks=False):
        for name in directories + files:
            os.chown(os.path.join(root, name), account.pw_uid, account.pw_gid, follow_symlinks=False)
        os.chown(root, account.pw_uid, account.pw_gid, follow_symlinks=False)


if __name__ == "__main__":
    main()
