"""Independent geometry and lens selection regression tests."""
import math
from pathlib import Path
import sys
import types
import unittest

root = Path(__file__).resolve().parents[1] / "custom_components/reolink_direct"
pkg=types.ModuleType("test_cameras")
pkg.__path__=[str(root)]
sys.modules["test_cameras"]=pkg
from test_cameras.optics import profile, profiles, floor_point, fit_rectangle, camera_info, correct
from test_cameras.floor import project


class LensTest(unittest.TestCase):
    def setUp(self):
        self.opts = dict(profile="manual",height=2,tilt=45,roll=0,hfov=90,vfov=90,aspect=1,radial=0)
        self.points=[[.35,.3],[.65,.3],[.75,.5],[.25,.5]]

    def test_variants(self):
        self.assertEqual(profile("Reolink Argus 3 Pro",2560,1440),"argus4")
        self.assertEqual(profile("Argus 3 Pro",2880,1620),"argus5")
        self.assertEqual(profile("Argus 3 Pro"),"manual")
        self.assertEqual(profile("Duo 3 PoE"),"manual")
        self.assertEqual(profile("E1 Zoom",3840,2160),"manual")
        self.assertEqual(profile("E1 Zoom",2560,1920),"e1w")
        self.assertEqual(profile("CX410W"),"cxw")
        self.assertEqual(profile("RLC-811A"),"811w")
        self.assertEqual(profile("RLC-830A"),"830")

    def test_device_variant_precedes_scaled_frame(self):
        for size in [(896,512),(2880,1620),(0,0)]:
            self.assertEqual(profile("Reolink Argus 3 Pro",*size,hardware="IPC_EXAMPLE4MP"),"argus4")
        self.assertEqual(profile("Argus 3 Pro",896,512,hardware="IPC_EXAMPLE5MP"),"argus5")
        self.assertEqual(profile("E1 Zoom",2560,1920,hardware="IPC_EXAMPLE8MP"),"manual")

    def test_diagonal_fov(self):
        for ratio in [16/9,4/3]:
            p=profiles(ratio)["argus4"]
            a,b=[math.tan(math.radians(p[k]/2)) for k in ("hfov","vfov")]
            self.assertAlmostEqual(math.degrees(2*math.atan(math.hypot(a,b))),122,places=3)
            self.assertAlmostEqual(a/b,ratio,places=4)

    def test_known_camera(self):
        self.assertAlmostEqual(floor_point((.5,.5),self.opts)[1],2)
        self.assertAlmostEqual(floor_point((.5,.75),self.opts)[1],2/3)
        self.assertAlmostEqual(floor_point((.5,.5),dict(self.opts,tilt=90))[1],0)
        self.assertAlmostEqual(floor_point((.5,.5),dict(self.opts,height=3))[1],3)
        self.assertGreater(floor_point((.9,.75),self.opts)[0],floor_point((.9,.75),dict(self.opts,hfov=60))[0])

    def test_horizon(self):
        with self.assertRaises(ValueError):
            fit_rectangle(self.points,dict(self.opts,tilt=10))

    def test_physical_rectangle(self):
        # y=.3: down component .6 / sqrt(2), y=.5: 1 / sqrt(2).
        result=fit_rectangle(self.points,self.opts)
        self.assertAlmostEqual(result["width"],2.83,delta=.01)
        self.assertAlmostEqual(result["depth"],2.67,delta=.01)
        self.assertEqual(result["mismatch"],0)
        self.assertGreater(result["tilt_effect"],0)
        self.assertAlmostEqual(result["points"][0][0],.35,delta=.002)

    def test_ground_roll(self):
        point=(.6,.65)
        rotated=(.5+.1*math.cos(.2)-.15*math.sin(.2),.5+.1*math.sin(.2)+.15*math.cos(.2))
        for a,b in zip(floor_point(point,self.opts),floor_point(rotated,dict(self.opts,roll=math.degrees(.2)))):
            self.assertAlmostEqual(a,b,places=6)

    def test_correct_detections_on_floor(self):
        o=dict(self.opts,radial=.05)
        result=fit_rectangle(self.points,o)
        room=dict(width=result["width"],depth=result["depth"],points=result["points"],optics=o,classes=[0],zones=[])
        hits=project(room,[(0,.8,.5,.45)])
        self.assertEqual(len(hits),1)
        self.assertAlmostEqual(hits[0]['x'],result['width']/2,delta=.02)

    def test_old_room_still_works(self):
        room=dict(width=4,depth=2,points=self.points,classes=[0],zones=[])
        self.assertEqual(project(room,[(0,.8,.5,.5)])[0]["x"],2)
