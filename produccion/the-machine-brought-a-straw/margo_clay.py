"""Perfil de arcilla mate para la ruta de Margo en Blender."""

SETTINGS = {
    "render": {"engine": "BLENDER_WORKBENCH"},
    "display": {"render_aa": "FXAA", "shadow_shift": .18},
    "view_settings": {"view_transform": "Standard", "exposure": .35, "gamma": 1.0},
    "display.shading": {
        "light": "STUDIO", "studio_light": "paint.sl", "studiolight_rotate_z": .10,
        "color_type": "MATERIAL", "show_shadows": True, "show_cavity": True,
        "cavity_type": "BOTH", "cavity_ridge_factor": 1.0, "cavity_valley_factor": .85,
        "curvature_ridge_factor": .80, "curvature_valley_factor": .90,
        "show_object_outline": True, "object_outline_color": (.05, .05, .06),
    },
}


def blocks(scene):
    return {"render": scene.render, "display": scene.display,
            "view_settings": scene.view_settings, "display.shading": scene.display.shading}


def apply(scene):
    for path, target in blocks(scene).items():
        for key, value in SETTINGS[path].items():
            setattr(target, key, value)


def mismatch(scene):
    errors = []
    for path, target in blocks(scene).items():
        for key, expected in SETTINGS[path].items():
            actual = getattr(target, key)
            if isinstance(expected, tuple):
                same = len(actual) == len(expected) and all(abs(a - b) < 1e-4 for a, b in zip(actual, expected))
            elif isinstance(expected, float):
                same = abs(actual - expected) < 1e-4
            else:
                same = actual == expected
            if not same:
                errors.append(f"{path}.{key}")
    return errors
