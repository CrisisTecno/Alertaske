"""Catalog direct PNGs and produce conservative, reproducible QA reports."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
from collections import Counter
from pathlib import Path

from PIL import Image, UnidentifiedImageError


VISUAL_CHECKS = ("style", "color", "material_light", "secondary_depth", "palette_discipline", "artifacts", "centering", "small_size", "category_fit")
TECHNICAL_CHECKS = ("valid_png", "square_canvas", "alpha_channel", "nonempty_artwork", "transparent_corners")


def direct_pngs(directory: Path) -> list[Path]:
    """Never recurse into historical v1/v2 directories."""
    return sorted(path for path in directory.glob("*.png") if path.is_file())


def inspect_png(path: Path) -> dict:
    with Image.open(path) as image:
        image.load()
        if image.format != "PNG":
            raise ValueError("The file is not encoded as PNG")
        rgba = image.convert("RGBA")
        width, height = rgba.size
        alpha = rgba.getchannel("A")
        bounds = alpha.getbbox()
        pixels = list(rgba.resize((128, 128)).get_flattened_data())
        visible = [(r // 16 * 16, g // 16 * 16, b // 16 * 16) for r, g, b, a in pixels if a >= 128]
        opaque = [(r, g, b) for r, g, b, a in pixels if a >= 128]
        warm = sum(r >= 150 and g >= 80 and b < min(r, g) * 0.7 for r, g, b in opaque)
        colors = Counter(visible)
        corners = [alpha.getpixel(pos) for pos in ((0, 0), (width - 1, 0), (0, height - 1), (width - 1, height - 1))]
        return {
            "width": width,
            "height": height,
            "mode": image.mode,
            "has_alpha": "A" in image.getbands() or "transparency" in image.info,
            "alpha_bounds": list(bounds) if bounds else None,
            "normalized_bounds": [round(bounds[0] / width, 4), round(bounds[1] / height, 4), round(bounds[2] / width, 4), round(bounds[3] / height, 4)] if bounds else None,
            "corner_alpha_max": max(corners),
            "visible_sample_fraction": round(len(visible) / len(pixels), 4),
            "warm_accent_sample_count": warm,
            "warm_accent_sample_fraction": round(warm / max(1, len(opaque)), 6),
            "dominant_quantized_rgb": [
                {"rgb_bin": "#%02X%02X%02X" % rgb, "sample_fraction": round(count / max(1, len(visible)), 4)}
                for rgb, count in colors.most_common(6)
            ],
        }


def catalog(icons: Path, logos: Path, out: Path) -> None:
    entries = []
    for category, directory in (("icon", icons), ("logo", logos)):
        for path in direct_pngs(directory):
            try:
                details = inspect_png(path)
                details["error"] = None
            except (UnidentifiedImageError, OSError, ValueError) as exc:
                details = {"error": str(exc)}
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            bundled = out.parent.parent / "assets" / "references" / path.name
            entries.append({"category": category, "source": f"assets/references/{path.name}", "sha256": digest,
                            "bundled_reference": f"assets/references/{path.name}" if bundled.is_file() and hashlib.sha256(bundled.read_bytes()).hexdigest() == digest else None,
                            **details})
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"schema_version": 1, "selection": "direct PNG children only; v1/v2 excluded", "assets": entries}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def validate(path: Path, category: str, profile_path: Path) -> dict:
    profile = json.loads(profile_path.read_text(encoding="utf-8"))["categories"][category]
    reasons: list[str] = []
    checks: dict[str, bool] = {}
    if profile["reference_count"] == 0:
        return {"status": "RECHAZADO", "category": category, "file": str(path), "checks": {"authorized_references": False}, "reasons": ["No authorized PNG references for this category"]}
    try:
        data = inspect_png(path)
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        return {"status": "RECHAZADO", "category": category, "file": str(path), "checks": {"valid_png": False}, "reasons": [f"PNG integrity failed: {exc}"]}
    checks["valid_png"] = True
    checks["square_canvas"] = data["width"] == data["height"]
    checks["alpha_channel"] = data["has_alpha"]
    checks["nonempty_artwork"] = data["alpha_bounds"] is not None
    checks["transparent_corners"] = data["corner_alpha_max"] <= profile["outer_corners_alpha_max"]
    envelope = profile["bounds_envelope"]
    bounds = data["normalized_bounds"]
    observed_geometry = bool(bounds and all(
        envelope[f"{label}_min"] - 0.001 <= value <= envelope[f"{label}_max"] + 0.001
        for label, value in zip(("left", "top", "right", "bottom"), bounds)
    ))
    for name, passed in checks.items():
        if not passed:
            reasons.append(f"{name} failed")
    warnings = [] if observed_geometry else ["Alpha bounds are outside the observed reference envelope; visual centering and clipping review required"]
    return {"status": "REQUIERE_CORRECCIÓN", "category": category, "file": str(path), "checks": checks, "advisories": {"observed_geometry": observed_geometry}, "warnings": warnings, "reasons": reasons or ["Mandatory visual review pending"], "measurements": data}


def finalize(technical: dict, visual: dict) -> dict:
    category = technical.get("category")
    reasons = list(technical.get("reasons", []))
    required = visual.get("checks", {})
    evidence = visual.get("evidence", {})
    if visual.get("category") != category:
        reasons.append("Visual review category differs from technical report")
    if not visual.get("reviewer"):
        reasons.append("Visual reviewer not identified")
    for check in VISUAL_CHECKS:
        if required.get(check) is not True:
            reasons.append(f"Visual check {check} failed or missing")
        if not isinstance(evidence.get(check), str) or not evidence[check].strip():
            reasons.append(f"Visual evidence for {check} missing")
    reasons.extend(visual.get("reasons", []))
    for check in TECHNICAL_CHECKS:
        if technical.get("checks", {}).get(check) is not True:
            reasons.append(f"Technical check {check} failed or missing")
    technical_pass = technical.get("status") == "REQUIERE_CORRECCIÓN" and all(technical.get("checks", {}).get(key) is True for key in TECHNICAL_CHECKS)
    visual_pass = visual.get("category") == category and bool(visual.get("reviewer")) and not visual.get("reasons") and all(required.get(key) is True and isinstance(evidence.get(key), str) and evidence[key].strip() for key in VISUAL_CHECKS)
    if technical_pass and visual_pass:
        status, reasons = "APROBADO", []
    elif technical.get("status") == "RECHAZADO":
        status = "RECHAZADO"
    else:
        status = "REQUIERE_CORRECCIÓN"
    return {"status": status, "category": category, "file": technical.get("file"), "technical_checks": technical.get("checks"), "advisories": technical.get("advisories", {}), "warnings": technical.get("warnings", []), "visual_checks": required, "visual_evidence": evidence, "reviewer": visual.get("reviewer"), "reasons": reasons}


def _same_artifact(technical_file: str | None, visual_file: str | None) -> bool:
    if not technical_file or not visual_file:
        return False
    return os.path.normcase(os.path.abspath(technical_file)) == os.path.normcase(os.path.abspath(visual_file))


def finalize_reviews(technical: dict, visual_reviews: list[dict]) -> dict:
    """Require two independently named reviewers to approve the same artifact."""
    reviewers = [review.get("reviewer") for review in visual_reviews]
    reasons = []
    if len(visual_reviews) != 2:
        reasons.append("Exactly two independent visual reviews are required")
    if any(not isinstance(name, str) or not name.strip() for name in reviewers):
        reasons.append("Every visual review must identify its reviewer")
    if len({name.strip().casefold() for name in reviewers if isinstance(name, str)}) != len(reviewers):
        reasons.append("Visual reviewers must be distinct")
    reports = [finalize(technical, review) for review in visual_reviews]
    for visual_review, report in zip(visual_reviews, reports):
        if not _same_artifact(technical.get("file"), visual_review.get("file")):
            reasons.append(f"{report['reviewer'] or 'Unidentified reviewer'}: review does not identify the same candidate file")
        if report["status"] != "APROBADO":
            reasons.extend(f"{report['reviewer'] or 'Unidentified reviewer'}: {reason}" for reason in report["reasons"])
    if technical.get("status") == "RECHAZADO":
        status = "RECHAZADO"
    elif len(visual_reviews) == 2 and len({name.strip().casefold() for name in reviewers if isinstance(name, str)}) == 2 and all(_same_artifact(technical.get("file"), review.get("file")) for review in visual_reviews) and all(report["status"] == "APROBADO" for report in reports):
        status, reasons = "APROBADO", []
    else:
        status = "REQUIERE_CORRECCIÓN"
    return {
        "status": status,
        "category": technical.get("category"),
        "file": technical.get("file"),
        "technical_checks": technical.get("checks"),
        "warnings": technical.get("warnings", []),
        "visual_reviews": reports,
        "reviewed_files": [review.get("file") for review in visual_reviews],
        "reviewers": reviewers,
        "reasons": reasons,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    p_catalog = sub.add_parser("catalog")
    p_catalog.add_argument("--icons", type=Path, required=True)
    p_catalog.add_argument("--logos", type=Path, required=True)
    p_catalog.add_argument("--out", type=Path, required=True)
    p_validate = sub.add_parser("validate")
    p_validate.add_argument("file", type=Path)
    p_validate.add_argument("--category", choices=("icon", "logo"), required=True)
    p_validate.add_argument("--profile", type=Path, required=True)
    p_validate.add_argument("--report", type=Path, required=True)
    p_final = sub.add_parser("finalize")
    p_final.add_argument("technical", type=Path)
    p_final.add_argument("visual", type=Path, nargs="+")
    p_final.add_argument("--report", type=Path, required=True)
    args = parser.parse_args()
    if args.command == "catalog":
        catalog(args.icons, args.logos, args.out)
        print(args.out)
        return
    if args.command == "validate":
        result = validate(args.file, args.category, args.profile)
    else:
        technical = json.loads(args.technical.read_text(encoding="utf-8"))
        visual_reviews = [json.loads(path.read_text(encoding="utf-8")) for path in args.visual]
        result = finalize_reviews(technical, visual_reviews)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(result["status"], args.report)


if __name__ == "__main__":
    main()
