"""Pure RGB cut QA; synthesizes arrays in RAM, no MP4 render."""
import numpy as np
from video_engine.cut_continuity import analyze_frames


def story(linked=True, light_change=False):
    return {"scenes":[
        {"scene_id":"a","staging":{"continuity_id":"cabin" if linked else "outside"}},
        {"scene_id":"b","staging":{"continuity_id":"cabin"}}],
        "narration":{"segments":[{"scene_id":"b","text":
            "At dawn, the lamp came on." if light_change else
            "Investigators searched the same room."}]}}


def images(l=100,r=101,left_tint=None,right_tint=None):
    a=np.full((40,8,8,3),l,dtype=np.uint8)
    b=np.full((40,8,8,3),r,dtype=np.uint8)
    if left_tint is not None: a[:]=left_tint
    if right_tint is not None: b[:]=right_tint
    return np.concatenate((a,b))


def check(img,sb=None):
    return analyze_frames(img,[("a",0,5),("b",5,5)],sb or story())


def codes(r):
    return {x["code"] for x in r["blocking"]+r["review"]}


def test_same_room_same_exposure_passes():
    result=check(images())
    assert result["passed"] and result["blocking"]==[]
    assert result["cuts"][0]["luma_jump"]<5


def test_same_confirmed_room_exposure_jump_blocks():
    r=check(images(220,25))
    assert not r["passed"] and "CUT_EXPOSURE_JUMP" in codes(r)


def test_different_locations_can_change_exposure_deliberately():
    r=check(images(220,25),story(linked=False))
    assert r["passed"] and "CUT_EXPOSURE_JUMP" in codes(r)


def test_narrated_light_switch_allows_exposure_jump():
    r=check(images(220,25),story(light_change=True))
    assert r["passed"] and "CUT_EXPOSURE_JUMP" in codes(r)


def test_single_noisy_frame_is_not_mistaken_for_exposure_jump():
    a=images()
    a[39,:,:]=0
    assert check(a)["passed"]


def test_temporary_black_flash_is_detected():
    a=images(110,120)
    a[40:42,:,:]=0
    r=check(a)
    assert not r["passed"] and "CUT_BLACK_FLASH" in codes(r)


def test_color_tint_change_is_review_not_automatic_rejection():
    r=check(images(left_tint=[160,90,90],right_tint=[90,130,120]))
    assert r["passed"] and "CUT_COLOR_JUMP" in codes(r)


def test_missing_location_id_never_claims_same_set():
    a=story()
    a["scenes"][0]["staging"]={}
    r=check(images(210,20),a)
    assert r["passed"] and "CUT_EXPOSURE_JUMP" in codes(r)


def test_not_enough_frames_requires_manual_attention():
    r=check(np.zeros((30,8,8,3),dtype=np.uint8))
    assert r["passed"] and "CUT_NO_SAMPLES" in codes(r)


def test_bad_shape_rejected_instead_of_fabricating_numbers():
    try:
        check(np.zeros((80,8,8),dtype=np.uint8))
        assert False
    except ValueError:
        pass


def test_fractional_cut_samples_after_true_cut_not_previous_frame():
    # 5.06 seconds means 5.125 is the first 8-fps sample after the cut.
    # With round() index=40, a pre-cut frame might be labelled 'after'.
    img=np.full((84,8,8,3),100,dtype=np.uint8)
    img[41:,:,:]=205
    r=analyze_frames(img,[("a",0,5.06),("b",5.06,5)],story())
    assert not r["passed"],r
    assert "CUT_EXPOSURE_JUMP" in codes(r)
