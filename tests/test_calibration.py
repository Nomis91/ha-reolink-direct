"""Regression cases for automatic local room calibration."""
from io import BytesIO
from pathlib import Path
import sys
import unittest

from PIL import Image, ImageDraw

sys.path.append(str(Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"))
from calibration import suggest
from floor import draw_plan, project, transform


def frame(points=None, size=(720, 480)):
    image = Image.new("RGB", size, "#304154")
    if points:
        ImageDraw.Draw(image).polygon(points, fill="#d2b185")
    data = BytesIO()
    image.save(data, format="JPEG", quality=88)
    return data.getvalue()


class AutoRoomTest(unittest.TestCase):
    def test_floor_in_perspective(self):
        points = suggest(frame([(215,185),(500,185),(650,450),(65,450)]))
        self.assertEqual(len(points), 4)
        transform(points, 100, 100)
        self.assertGreater(points[0][0], points[3][0])
        self.assertGreater(points[2][0], points[1][0])
        self.assertGreater(points[2][1]-points[0][1], .35)
        self.assertGreater(points[0][1], .35)

    def test_lower_surface_instead_of_wall(self):
        corners = suggest(frame([(60,300),(655,300),(655,479),(60,479)]))
        self.assertEqual(len(corners), 4)
        self.assertGreaterEqual(corners[0][1], .6)

    def test_empty_and_tiny_frames(self):
        self.assertEqual(suggest(frame()), [])
        self.assertEqual(suggest(frame(size=(64,32))), [])
        self.assertEqual(suggest(frame([(242,194),(260,194),(260,231),(242,231)])), [])

    def test_percentage_projection(self):
        room = dict(name="Test",width=100,depth=100,relative=True,points=[[0,0],[1,0],[1,1],[0,1]],
                    zones=[dict(name="Sofa", x=75,y=20,radius=5)],classes=[0])
        results = project(room, [(0,.75,.75,.2)])
        self.assertEqual((results[0]["x"],results[0]["y"]), (75,20))
        self.assertEqual(results[0]["zones"], ["Sofa"])
        self.assertEqual(draw_plan(room,results)[:4], b"\x89PNG")

    def test_smooth_foreground_border(self):
        image = Image.new("RGB", (720,480), "#233045")
        pen = ImageDraw.Draw(image)
        pen.polygon([(177,213),(520,213),(608,450),(90,450)], fill="#b9ac92")
        pen.polygon([(0,202),(348,480),(0,480)], fill="#707c6a")
        data = BytesIO()
        image.save(data, format="JPEG")
        result = suggest(data.getvalue())
        self.assertEqual(len(result),4)
        self.assertLess(result[0][0],.5)
        self.assertGreater(result[1][0],.5)
        self.assertGreater(result[3][0],.16)
