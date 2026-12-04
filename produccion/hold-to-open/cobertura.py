"""Camera, subjects and required geometry for the twin-elevator story."""
PAIR=((0.,-3.72,1.68),(0.,.78,1.43),21,(.031,.22,-.030),("lift_a","lift_b","headers"))
COVERAGE = {
    "hook": PAIR,
    "rule": ((-.06,-.83,1.80),(0,.44,1.81),39,(.093,.16,-.020),("rule","call_panel")),
    "lobby": ((-.72,-3.30,1.68),(-1.92,.52,1.68),25,(.03,.44,.03),("clock","map","lobby")),
    "press": ((-.20,-.61,1.49),(0,.46,1.21),42,(.070,.16,-.049),("call_panel","operator")),
    "first_test": PAIR,
    "threshold": ((1.24,-.43,.71),(.87,.69,.19),31,(-.14,.19,-.032),("mat","threshold","lift_b")),
    "release": ((.23,-.53,1.56),(0,.47,1.24),43,(-.093,.13,-.065),("operator","call_panel")),
    "second_test": PAIR,
    "dial": ((1.05,-.56,2.13),(1.30,.51,2.431),34,(-.12,.18,.035),("dial","lift_b")),
    "handrail": ((1.09,-.42,1.65),(.88,2.46,1.11),33,(-.13,.37,-.043),("mirror","handrail","lift_b")),
    "press_again": ((-.19,-.62,1.39),(0,.46,1.22),43,(.085,.15,-.034),("call_panel","operator")),
    "third_test": PAIR,
    "no_contact": ((.03,-.74,1.54),(.09,.47,1.23),32,(-.09,.16,-.038),("operator","call_panel")),
    "both_open": PAIR,
    "inside_button": ((.77,.91,1.67),(1.28,1.98,1.46),33,(.11,.16,-.045),("inside_panel","visitor")),
    "outside_button": ((.14,-.50,1.35),(0,.45,1.22),45,(-.04,.12,.02),("call_panel","indicator")),
    "stairs": ((.23,-1.34,1.67),(1.22,-4.13,1.72),21,(.27,-.32,-.022),("stairs","exit","lobby")),
    "grip": ((.81,-.24,1.51),(1.04,.78,1.36),27,(-.15,-.21,.06),("visitor","threshold","lift_b")),
    "choice": PAIR[:4]+(("choice_overlay",),),
}
