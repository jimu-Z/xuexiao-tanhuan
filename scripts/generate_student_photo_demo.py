"""Generate mock student-photo ZIPs for the 学生照片导入 feature.

Student identities are real rows read from the remote production database
(211.64.39.248:3306/xuexiaotanhua) on 2026-10-28; the portraits themselves are
synthetic placeholders drawn with Pillow, so no real photograph is involved.

File naming follows StudentPhotoArchive: 班级_学号_姓名.jpg
"""

from __future__ import annotations

import io
import json
import os
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "qa-runtime" / "student-photo-demo-20261028"

CLASS_NAME = "23法学1班"
STUDENTS = [
    ("202300301001", "白立彤"),
    ("202300301002", "曹敏慧"),
    ("202300301003", "曹原恺"),
    ("202300301004", "董爱辉"),
    ("202300301005", "董雨情"),
    ("202300301006", "高健曦"),
]
# The remaining identities are used to provoke each validation branch.
NAME_MISMATCH = ("202300301007", "张三")
CLASS_MISMATCH = ("202300301008", "公佳乐")
BAD_NAMING = ("202300301009", "韩双双")
NOT_JPEG = ("202300301010", "胡雪")
OVERSIZED = ("202300301011", "黄安腾")

FONT = "C:/Windows/Fonts/msyh.ttc"
FONT_BOLD = "C:/Windows/Fonts/msyhbd.ttc"
BACKDROPS = [(214, 228, 243), (223, 235, 231), (235, 230, 244), (240, 235, 219), (226, 233, 240), (238, 228, 228)]
SKIN = (238, 205, 179)
HAIR = (58, 48, 46)
SHIRT = [(52, 84, 130), (60, 96, 90), (92, 72, 116), (120, 96, 60), (54, 78, 104), (110, 66, 70)]


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT, size, index=0)


def portrait(index: int, code: str, name: str, label_class: str) -> bytes:
    width, height = 480, 640
    image = Image.new("RGB", (width, height), BACKDROPS[index % len(BACKDROPS)])
    draw = ImageDraw.Draw(image)
    top = BACKDROPS[index % len(BACKDROPS)]
    bottom = tuple(max(0, c - 26) for c in top)
    for y in range(430):
        ratio = y / 430
        draw.line([(0, y), (width, y)], fill=tuple(int(top[i] + (bottom[i] - top[i]) * ratio) for i in range(3)))

    draw.ellipse((150, 372, 330, 470), fill=SKIN)  # neck
    draw.rounded_rectangle((92, 402, 388, 470), radius=26, fill=SHIRT[index % len(SHIRT)])  # shoulders
    draw.ellipse((150, 132, 330, 344), fill=SKIN)  # head
    draw.chord((142, 108, 338, 268), 180, 360, fill=HAIR)  # hair
    draw.ellipse((196, 236, 212, 248), fill=(70, 60, 58))
    draw.ellipse((268, 236, 284, 248), fill=(70, 60, 58))
    draw.arc((216, 272, 264, 300), 20, 160, fill=(150, 108, 92), width=3)
    draw.rectangle((0, 432, width, height), fill=(255, 255, 255))
    draw.line([(0, 432), (width, 432)], fill=(210, 214, 220), width=2)

    draw.text((36, 462), name, font=font(34, True), fill=(32, 38, 46))
    draw.text((36, 516), f"学号 {code}", font=font(21), fill=(84, 92, 102))
    draw.text((36, 552), f"班级 {label_class}", font=font(21), fill=(84, 92, 102))
    draw.text((36, 596), "模拟照片 · DEMO ONLY", font=font(16), fill=(160, 166, 174))

    buffer = io.BytesIO()
    image.save(buffer, "JPEG", quality=88, optimize=True)
    return buffer.getvalue()


def noise_jpeg(min_bytes: int = 3 * 1024 * 1024 + 64 * 1024) -> bytes:
    """Just over the 3MB per-photo limit, without wasting tens of MB in the archive."""
    for side in (1000, 1100, 1200, 1300, 1400, 1500):
        image = Image.frombytes("RGB", (side, side), os.urandom(side * side * 3))
        buffer = io.BytesIO()
        image.save(buffer, "JPEG", quality=100, subsampling=0)
        payload = buffer.getvalue()
        if len(payload) > min_bytes:
            return payload
    raise AssertionError("could not reach the size limit")


def entry(name: str, payload: bytes) -> tuple[str, bytes]:
    return name, payload


def build_ready() -> tuple[list[tuple[str, bytes]], list[dict]]:
    files, manifest = [], []
    for index, (code, name) in enumerate(STUDENTS):
        payload = portrait(index, code, name, CLASS_NAME)
        files.append(entry(f"{CLASS_NAME}_{code}_{name}.jpg", payload))
        manifest.append({"file": f"{CLASS_NAME}_{code}_{name}.jpg", "expectedStatus": "ready", "expectedMessage": ""})
    return files, manifest


def build_errors() -> tuple[list[tuple[str, bytes]], list[dict]]:
    files, manifest = [], []

    def add(file_name: str, payload: bytes, status: str, message: str) -> None:
        files.append(entry(file_name, payload))
        manifest.append({"file": file_name, "expectedStatus": status, "expectedMessage": message})

    code, name = NAME_MISMATCH
    add(f"{CLASS_NAME}_{code}_{name}.jpg", portrait(6, code, name, CLASS_NAME), "error",
        "学生不存在、无权访问或班级姓名不匹配")
    code, name = CLASS_MISMATCH
    add(f"23法学2班_{code}_{name}.jpg", portrait(7, code, name, "23法学2班"), "error",
        "学生不存在、无权访问或班级姓名不匹配")

    code, name = BAD_NAMING
    add(f"{code}_{name}.jpg", portrait(8, code, name, CLASS_NAME), "error", "照片命名应为班级_学号_姓名.jpg")

    code, name = NOT_JPEG
    png = io.BytesIO()
    Image.new("RGB", (240, 320), (200, 210, 220)).save(png, "PNG")
    add(f"{CLASS_NAME}_{code}_{name}.png", png.getvalue(), "error", "仅允许JPEG照片")

    code, name = OVERSIZED
    big = noise_jpeg()
    assert len(big) > 3 * 1024 * 1024, len(big)
    add(f"{CLASS_NAME}_{code}_{name}.jpg", big, "error", "照片超过3MB")

    return files, manifest


def write_zip(path: Path, files: list[tuple[str, bytes]]) -> None:
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as archive:
        for file_name, payload in files:
            archive.writestr(file_name, payload)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    ready_files, ready_manifest = build_ready()
    error_files, error_manifest = build_errors()
    write_zip(OUT / "student-photos-ready.zip", ready_files)
    write_zip(OUT / "student-photos-errors.zip", error_files)
    manifest = {
        "source": "remote MySQL 211.64.39.248:3306/xuexiaotanhua, queried 2026-10-28",
        "className": CLASS_NAME,
        "archives": [
            {"file": "student-photos-ready.zip", "entries": ready_manifest},
            {"file": "student-photos-errors.zip", "entries": error_manifest},
        ],
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    for path in sorted(OUT.glob("*.zip")):
        print(f"{path.name}\t{path.stat().st_size}")


if __name__ == "__main__":
    main()

