import json
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from png_quality import catalog, direct_pngs, finalize, inspect_png, validate  # noqa: E402


class PngQualityTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.icons = self.root / "iconos"
        self.logos = self.root / "logos"
        self.icons.mkdir()
        self.logos.mkdir()
        (self.icons / "v1").mkdir()
        (self.icons / "v2").mkdir()
        self.profile = self.root / "profile.json"
        self.profile.write_text(json.dumps({"categories": {
            "icon": {"reference_count": 1, "outer_corners_alpha_max": 1, "warm_accent_max_fraction": 0.0, "bounds_envelope": {"left_min": 0, "left_max": .25, "top_min": 0, "top_max": .25, "right_min": .75, "right_max": 1, "bottom_min": .75, "bottom_max": 1}},
            "logo": {"reference_count": 0}
        }}), encoding="utf-8")

    def image(self, path, mode="RGBA"):
        image = Image.new(mode, (64, 64), (0, 0, 0, 0) if mode == "RGBA" else "white")
        if mode == "RGBA":
            for x in range(10, 54):
                for y in range(10, 54):
                    image.putpixel((x, y), (1, 9, 36, 255))
        image.save(path)

    def test_direct_only_and_catalog(self):
        self.image(self.icons / "direct.png")
        self.image(self.icons / "v1" / "old.png")
        self.image(self.icons / "v2" / "old.png")
        self.assertEqual([p.name for p in direct_pngs(self.icons)], ["direct.png"])
        output = self.root / "catalog.json"
        catalog(self.icons, self.logos, output)
        data = json.loads(output.read_text(encoding="utf-8"))
        self.assertEqual(len(data["assets"]), 1)
        self.assertEqual(data["assets"][0]["category"], "icon")

    def test_alpha_and_corruption(self):
        good = self.root / "good.png"
        self.image(good)
        result = inspect_png(good)
        self.assertTrue(result["has_alpha"])
        self.assertEqual(result["alpha_bounds"], [10, 10, 54, 54])
        self.assertEqual(result["corner_alpha_max"], 0)
        bad = self.root / "bad.png"
        bad.write_bytes(b"not png")
        self.assertEqual(validate(bad, "icon", self.profile)["status"], "RECHAZADO")

    def test_category_and_reports(self):
        path = self.root / "sample.png"
        self.image(path)
        technical = validate(path, "icon", self.profile)
        self.assertEqual(technical["status"], "REQUIERE_CORRECCIÓN")
        self.assertTrue(all(technical["checks"].values()))
        self.assertEqual(validate(path, "logo", self.profile)["status"], "RECHAZADO")
        keys = ("style", "color", "material_light", "secondary_depth", "palette_discipline", "artifacts", "centering", "small_size", "category_fit")
        visual = {"category": "icon", "reviewer": "human QA", "checks": {key: True for key in keys}, "evidence": {key: "Checked against references" for key in keys}, "reasons": []}
        self.assertEqual(finalize(technical, visual)["status"], "APROBADO")
        self.assertEqual(finalize({"status": "REQUIERE_CORRECCIÓN", "category": "icon", "checks": {}}, visual)["status"], "REQUIERE_CORRECCIÓN")
        visual["evidence"].pop("secondary_depth")
        self.assertEqual(finalize(technical, visual)["status"], "REQUIERE_CORRECCIÓN")
        visual["evidence"]["secondary_depth"] = "All marks have depth"
        visual["checks"]["secondary_depth"] = False
        self.assertEqual(finalize(technical, visual)["status"], "REQUIERE_CORRECCIÓN")
        visual["checks"]["secondary_depth"] = True
        visual["checks"]["artifacts"] = False
        self.assertEqual(finalize(technical, visual)["status"], "REQUIERE_CORRECCIÓN")

    def test_secondary_hazard_colors_are_allowed(self):
        path = self.root / "hazard.png"
        self.image(path)
        image = Image.open(path)
        for x in range(20, 30):
            for y in range(20, 30):
                image.putpixel((x, y), (255, 190, 0, 255))
        image.save(path)
        result = validate(path, "icon", self.profile)
        self.assertEqual(result["status"], "REQUIERE_CORRECCIÓN")
        self.assertTrue(all(result["checks"].values()))

    def test_technical_validation_never_claims_visual_approval(self):
        path = self.root / "candidate.png"
        self.image(path)
        technical = validate(path, "icon", Path(__file__).resolve().parents[1] / "references" / "style-profile.json")
        self.assertEqual(technical["status"], "REQUIERE_CORRECCIÓN")


if __name__ == "__main__":
    unittest.main()
