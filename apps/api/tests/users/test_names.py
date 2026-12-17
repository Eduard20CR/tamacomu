import random

from app.users.names import ADJECTIVES, NOUNS, random_name


def test_a_seeded_random_gives_an_adjective_and_a_noun() -> None:
    name = random_name(random.Random(7))

    adjective, noun = name.split(" ")
    assert adjective in ADJECTIVES
    assert noun in NOUNS


def test_the_same_seed_gives_the_same_name() -> None:
    assert random_name(random.Random(42)) == random_name(random.Random(42))


def test_the_longest_name_fits_in_fifty_characters() -> None:
    longest = max(len(word) for word in ADJECTIVES) + 1 + max(len(word) for word in NOUNS)

    assert longest <= 50
