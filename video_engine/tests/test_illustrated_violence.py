"""2D true-crime illustrations may show mild red marks without graphic gore."""
from copy import deepcopy
from video_engine.validate import validate_true_crime, graphic_visual_requests
from video_engine.production_contract import prepare
from video_engine.tests.test_production_contract import sample


def test_blood_knife_stab_words_are_not_prohibited_on_their_own():
    for text in (
        "A tiny flat red blood stain on a drawn jacket, no injury shown.",
        "A faceless stick figure holds a simplified knife in silhouette.",
        "A stylized 2D crime-scene drawing about a stabbing, no victim depicted.",
        "A small crimson paint-like streak in the illustrated tent fabric.",
        "The police found traces of blood without any visible injury.",
    ):
        assert graphic_visual_requests(text)==[], text


def test_explicit_realistic_gore_remains_blocked():
    for text in ("close up of exposed internal organs",
                 "severed head with realistic shading",
                 "gushing blood in an injury close-up",
                 "photorealistic gore",
                 "exposed entrails from a body"):
        assert graphic_visual_requests(text), text


def test_negated_graphic_words_are_exclusions_not_an_instruction_to_render():
    for text in ("no exposed internal organs", "avoid gushing blood",
                 "without severed limbs", "never show photorealistic gore"):
        assert not graphic_visual_requests(text), text


def test_true_crime_storyboard_accepts_stylized_mild_level_and_red_ink():
    import json
    from pathlib import Path
    story=Path(__file__).resolve().parents[2] / "storyboards/2026-11-23-lake-bodom-1960-01-en.json"
    sb=json.loads(story.read_text(encoding="utf-8"))
    sb["style"]["violence_level"]="stylized_mild"
    sb["scenes"][0]["visual_prompt"]="Small painted red stain on a 2D tent. No injuries or bodies shown."
    errors,_=validate_true_crime(sb)
    assert not errors,errors


def test_stain_is_drawable_but_requires_verified_historical_context():
    sb=sample()
    sc=sb["scenes"][0]
    sc["visual_requirements"]["props"]=["tent","pine","stylized_red_stain"]
    out,report=prepare(sb)
    assert "ASSET_MISSING_MODEL" in {x["code"] for x in report["blocking"]}
    # A model is actually implemented; the current campsite simply lacks
    # this explicitly positioned mark, and unsourced implied blood cannot
    # be silently invented.
    assert "ASSET_STAIN_UNSOURCED" in {x["code"] for x in report["blocking"]}
    sb["claims"][0]["text"]="Investigators documented a blood stain at the camp."
    sb["scenes"][0]["visual_requirements"]["approved_items"]=[]
    sb["scenes"][0]["staging"]["spec"]={
        **deepcopy(out["scenes"][0]["staging"]["spec"]),
        "items":deepcopy(out["scenes"][0]["staging"]["spec"]["items"]) + [
            {"type":"stylized_red_stain","layer":"mid","x":.54,"scale":.5}]
    }
    sb["scenes"][0]["staging"]["setting"]="generated"
    sb["scenes"][0]["staging"]["spec_locked"]=True
    _,report=prepare(sb)
    assert "ASSET_STAIN_UNSOURCED" not in {x["code"] for x in report["blocking"]}
