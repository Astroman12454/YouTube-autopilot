"""Pick a new source-backed crime case without getting stuck on a failed lead."""
import datetime

def pending_cases(registry, existing_filenames):
    return [case for case in registry
            if case["case_id"] not in existing_filenames]

def choose_case(registry, existing_filenames, day=None):
    cases=pending_cases(registry,existing_filenames)
    if not cases:return None
    # Move to a different unproduced case each day rather than retry the
    # first failing story indefinitely. Do not discard failed cases.
    day=day or datetime.date.today()
    return cases[day.toordinal()%len(cases)]
