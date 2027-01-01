"""SM-2 Spaced Repetition Algorithm (F-04)."""

from datetime import datetime, timedelta, timezone


def compute_sm2(
    *,
    quality: int,
    repetitions: int,
    interval_days: int,
    ease_factor: float,
) -> tuple[int, int, float, datetime]:
    """Update SM-2 state based on recall quality (0..5).

    Returns (new_repetitions, new_interval_days, new_ease_factor, next_due_at).
    """
    q = max(0, min(5, int(quality)))
    ef = ease_factor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    ef = max(1.3, round(ef, 2))

    if q < 3:
        new_reps = 0
        new_interval = 1
    else:
        if repetitions == 0:
            new_interval = 1
        elif repetitions == 1:
            new_interval = 6
        else:
            new_interval = max(1, round(interval_days * ef))
        new_reps = repetitions + 1

    due_at = datetime.now(timezone.utc) + timedelta(days=new_interval)
    return new_reps, new_interval, ef, due_at
