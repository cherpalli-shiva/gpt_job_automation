import pytest

from enhancement import Ranking, apply_ranking


def test_model_can_only_reorder_existing_lines():
    lines = ["SQL", "Python"]
    assert apply_ranking(lines, Ranking([1, 0], 10, 8)) == ["Python", "SQL"]
    for invalid in [[0, 0], [1], [2, 0]]:
        with pytest.raises(ValueError):
            apply_ranking(lines, Ranking(invalid, 10, 8))
