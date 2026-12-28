"""Calibration, clipping, object selection and native dashboard image."""
from io import BytesIO
from pathlib import Path
import sys
import unittest

sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))
from floor import draw_plan, project, transform


class FloorTest(unittest.TestCase):
    def setUp(self):
        self.room = dict(name="Küche", width=4, depth=3, points=[[.25,.25],[.75,.25],[1,1],[0,1]],
                         classes=[0,56], zones=[dict(name="Tisch", x=2, y=2, radius=.4)])

    def test_perspective_and_location(self):
        items = project(self.room, [(0, .88, .5, .625), (56, .71, .25, .25), (16,.8,.5,.5)])
        self.assertEqual(len(items), 2)
        self.assertEqual((items[0]["x"], items[0]["y"]), (2, 2))
        self.assertEqual(items[0]["zones"], ["Tisch"])
        self.assertEqual(items[1]["type"], "Stuhl")
        self.assertEqual(items[1]["zones"], [])
        self.assertEqual(items[1]["x"], 0)

    def test_dashboard_positions_preserve_every_hit_and_class(self):
        from floor import locations
        from recognition import object_positions, summarize

        hits = [(0, .9, .5, .625), (0, .8, .10, .2), (4, .75, .5, .625)]
        points = list(locations(self.room, hits))
        positions = object_positions(hits, points)
        self.assertEqual(len(project(self.room, hits, points=points)), 1)
        self.assertEqual(len(positions), 3)
        self.assertEqual([o["type"] for o in positions], ["person", "person", "airplane"])
        self.assertEqual(positions[0]["floor"], {"x": 2, "y": 2, "zones": ["Tisch"]})
        self.assertIsNone(positions[1]["floor"])
        self.assertEqual(positions[1]["image_x_pct"], 10)
        self.assertEqual(positions[2]["floor"], positions[0]["floor"])
        self.assertEqual(len(positions), sum(summarize(hits).values()))

    def test_positions_without_room_and_relative_coordinates(self):
        from floor import locations
        from recognition import object_positions

        self.assertEqual(object_positions([]), [])
        hits = [(kind, .824, .5, .625) for kind in range(80)]
        positions = object_positions(hits)
        self.assertEqual(len(positions), 80)
        self.assertTrue(all(o["floor"] is None for o in positions))
        self.assertEqual(positions[0]["image_y_pct"], 62.5)
        config = dict(self.room, width=100, depth=100, relative=True, zones=[])
        point = object_positions(hits, locations(config, hits))[0]["floor"]
        self.assertEqual(point, {"x": 50, "y": 66.67, "zones": []})

    def test_outside_floor(self):
        self.assertEqual(project(self.room, [(0, .87, .1, .2), (0,.8,.97,.4)]), [])

    def test_reject_crossings_and_collinear_points(self):
        for points in ([[0,0],[1,1],[1,0],[0,1]], [[0,0],[.5,0],[1,0],[0,1]]):
            with self.assertRaises(ValueError):
                transform(points, 4, 3)

    def test_shared_image_language(self):
        english = draw_plan(self.room, [], "en")
        for language in (None, "", "fr", "da", "default"):
            self.assertEqual(draw_plan(self.room, [], language), english)
        self.assertEqual(draw_plan(self.room, []), english)
        self.assertNotEqual(draw_plan(self.room, [], "de-AT"), english)

    def test_floor_labels_have_distinct_glyphs_and_fit(self):
        from floor import _fit, _font, setup_hint

        face = _font(23)
        glyphs = [bytes(face.getmask(char)) for char in "äöüÄÖÜß×\ufffd"]
        self.assertEqual(len(set(glyphs)), len(glyphs))
        self.assertEqual(_fit("Ku\u0308che", face, 300), "Küche")
        title = _fit("Küche und Essbereich " * 5, face, 280)
        self.assertLessEqual(face.getlength(title), 280)
        self.assertTrue(title.endswith("…"))
        self.assertTrue(setup_hint("de"))

    def test_dashboard_image(self):
        from PIL import Image
        images = [draw_plan(self.room, result) for result in (None, [], project(self.room, [(0,.9,.5,.625)]))]
        self.assertEqual(len(set(images)), 3)
        for data in images:
            with Image.open(BytesIO(data)) as im:
                self.assertEqual(im.size, (960,680))
                im.verify()
