extends GutTest
## Endless levels: the generator stays board-valid at every tier, the staircase
## adapts, levels only go up, and a mastered region never dead-ends.

const ALL_MASTERED := {
	"number_sense.count": 0.99, "number_sense.cardinality": 0.99, "number_sense.compare": 0.99,
	"fluency.make_ten": 0.99, "fluency.add_within_20": 0.99, "place_value.teen": 0.99,
	"place_value.two_digit": 0.99, "equality.relation": 0.99,
}


func before_each() -> void:
	Game.reset_for_tests()


func test_every_kind_is_valid_at_every_tier() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 99
	for kind in Endless.KINDS:
		for tier in [0, 1, 2, 3, 4, 5, 6, 7, 8, 12, 40, 200]:
			for i in 25:
				var a := Endless.generate(kind, tier, rng)
				assert_eq(a.type, kind)
				assert_true(Endless.is_endless(a.id))
				assert_eq(Endless.parse_id(a.id).tier, tier, "tier survives the id round trip")
				for s in a.skills:
					assert_true(Skills.DAG.has(s), "unknown skill %s" % s)
				assert_ne(Story.answer_key(a), null)
				assert_ne(Story.ask(a), "")
				match kind:
					"ten_frame_build":
						assert_between(int(a.target), 1, 20)
					"make_ten":
						assert_between(int(a.addend), 1, 9)
					"number_line_jump":
						assert_between(int(a.target), 0, 20)
						assert_ne(a.target, a.start, "a jump always moves")
					"compare_quantity":
						assert_between(int(a.a), 1, 12)
						assert_between(int(a.b), 1, 12)
					"fact_recall":
						assert_between(int(Story.fact_value(a)), 0, 99)
					"base_ten_compose":
						assert_between(int(a.value), 11, 99)
					"balance_equation":
						assert_between(int(Story.balance_shown_value(a)), 1, Endless.BALANCE_MAX_KEY)
						assert_eq(Content.side_value(a.left), Content.side_value(a.right), "both sides balance")


func test_staircase_targets_eighty_percent() -> void:
	var r := 2.0
	for i in 4:
		r = Endless.update_rating(r, true)
	assert_eq(Endless.tier_of(r), 3, "four clean answers climb one tier")
	r = Endless.update_rating(r, false)
	assert_eq(Endless.tier_of(r), 2, "one miss drops one tier")
	assert_almost_eq(Endless.MISS_STEP / (Endless.HIT_STEP + Endless.MISS_STEP), 0.8, 1e-9)
	for i in 10:
		r = Endless.update_rating(r, false)
	assert_eq(r, 0.0, "the floor is tier 0")
	for i in 200:
		r = Endless.update_rating(r, true, 4)
	assert_eq(Endless.tier_of(r), 4, "the cap holds")


func test_levels_only_go_up_and_pace_a_sawtooth() -> void:
	var prev := 0
	for n in 60:
		var info := Endless.level_info(n)
		assert_true(info.level >= prev)
		prev = info.level
	assert_true(Endless.level_info(20).challenge, "level 5 is a challenge level")
	assert_eq(Endless.pacing_offset(5), -1, "first item of a level is a warm-up")
	assert_eq(Endless.pacing_offset(6), 0)
	assert_eq(Endless.pacing_offset(21), 1, "challenge levels run one tier harder")


func test_two_digit_facts_wait_for_place_value() -> void:
	assert_eq(Endless.tier_cap("fact_recall", {}), 4)
	assert_eq(Endless.tier_cap("fact_recall", ALL_MASTERED), Endless.FACT_TIERS - 1)
	assert_eq(Endless.tier_cap("make_ten", {}), Endless.MAKE_TEN_TIERS.size() - 1, "ratings stop at saturation")


func test_a_mastered_region_never_dead_ends() -> void:
	Game.mastery = ALL_MASTERED.duplicate()
	assert_true(Mastery.select_next("fact_forest", Game.mastery, [], Game.rng).is_empty(), "curriculum exhausted")
	var kinds := {}
	var last_id := ""
	for i in 60:
		var a := Game.next_activity("fact_forest")
		assert_false(a.is_empty(), "endless levels keep coming")
		assert_ne(a.id, last_id, "never the same problem twice in a row")
		last_id = a.id
		kinds[a.type] = true
		var in_region := false
		for s in a.skills:
			if s in Skills.region("fact_forest").skills:
				in_region = true
		assert_true(in_region, "endless items stay in the region")
		Game.record(a, i % 5 != 4, "fact_forest")
	assert_eq(kinds.size(), 2, "make-ten and facts take turns")
	assert_eq(Game.level_info("fact_forest").level, 13, "60 items = 12 levels finished")
	assert_true(Game.ladders.has("fact_recall"), "the ladder moved")


func test_locked_regions_still_offer_nothing() -> void:
	assert_true(Game.next_activity("balance_bay").is_empty())


func test_activity_screen_shows_the_level_and_announces_level_up() -> void:
	Game.mastery = ALL_MASTERED.duplicate()
	Game.region_done["fact_forest"] = 4  # one item short of level 2
	var s := ActivityScreen.new()
	s.size = Vector2(1280, 800)
	add_child_autofree(s)
	s.start("fact_forest")
	await wait_process_frames(2)
	assert_false(s.activity.is_empty(), "a mastered region keeps playing")
	assert_true(Endless.is_endless(s.activity.id))
	assert_string_contains(s.level_label.text, "Level 1")
	assert_string_contains(s.level_label.text, "4 of 5")
	s.celebrate()
	assert_string_contains(s.reward_label.text, "Level 2! You finished level 1.")
	assert_string_contains(s.level_label.text, "Level 2")
	var before: String = s.activity.id
	s.advance()
	assert_false(s.activity.is_empty())
	assert_ne(s.activity.id, before)
