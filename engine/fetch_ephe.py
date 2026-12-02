#!/usr/bin/env python3
"""Download the one Swiss Ephemeris data file the engine needs (seas_18.se1, for Chiron).

The file is third-party data (Astrodienst AG, Swiss Ephemeris licence), so it is not
committed here. It is fetched from the official Swiss Ephemeris repository, pinned to
the exact commit the shipped tables were generated from, and checked by SHA-1 so a
changed upstream file can never silently change the output.

  python engine/fetch_ephe.py      # idempotent; does nothing if the file is already right
"""
import hashlib
import os
import sys
import urllib.request

COMMIT = "cae9ecd4b201544d85e411aced17660932514d43"  # aloistr/swisseph, 2026-05-29
NAME = "seas_18.se1"
SHA1 = "9cc8a996f8bfe94d6e741908d7ad2c1fc54851d5"
URL = f"https://raw.githubusercontent.com/aloistr/swisseph/{COMMIT}/ephe/{NAME}"
DEST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ephe", NAME)


def sha1(data):
    return hashlib.sha1(data).hexdigest()


def main():
    if os.path.exists(DEST):
        with open(DEST, "rb") as f:
            if sha1(f.read()) == SHA1:
                print(f"{NAME}: present and verified")
                return 0
    os.makedirs(os.path.dirname(DEST), exist_ok=True)
    print(f"fetching {NAME} from {URL}")
    with urllib.request.urlopen(URL, timeout=60) as r:
        data = r.read()
    got = sha1(data)
    if got != SHA1:
        print(f"FAILED: {NAME} checksum {got} != expected {SHA1}", file=sys.stderr)
        return 1
    with open(DEST, "wb") as f:
        f.write(data)
    print(f"{NAME}: downloaded and verified ({len(data)} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
