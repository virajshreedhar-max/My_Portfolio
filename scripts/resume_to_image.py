#!/usr/bin/env python3
"""Render page 1 of public/resume.pdf to public/images/resume-page.png (and v2 cache-busted copies) at 200 DPI."""
import shutil
from pathlib import Path
import pymupdf

ROOT = Path(__file__).resolve().parent.parent
PDF_PATH = ROOT / "public" / "resume.pdf"
PDF_V2_PATH = ROOT / "public" / "resume-v2.pdf"
OUT_PATH = ROOT / "public" / "images" / "resume-page.png"
OUT_V2_PATH = ROOT / "public" / "images" / "resume-page-v2.png"


def main() -> None:
    if not PDF_PATH.exists():
        raise FileNotFoundError(f"Missing {PDF_PATH}")
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(PDF_PATH, PDF_V2_PATH)
    doc = pymupdf.open(str(PDF_PATH))
    page = doc[0]
    pix = page.get_pixmap(dpi=200, alpha=False)
    pix.save(str(OUT_PATH))
    shutil.copy(OUT_PATH, OUT_V2_PATH)
    print(f"Rendered {OUT_PATH} & {OUT_V2_PATH} ({pix.width}x{pix.height})")


if __name__ == "__main__":
    main()
