class_name Story
extends RefCounted
## Story framing (Pip asks for a favour) and PROCESS praise (names what the child
## did, never who they are) — the same copy as the web build (game/story.ts), and
## the answer key + grading for every activity type.


static func _plural(n: int, one: String, many: String) -> String:
	return one if n == 1 else many


static func ask(a: Dictionary) -> String:
	match a.type:
		"ten_frame_build":
			return "I'm hungry! Put %d %s in my basket." % [a.target, _plural(a.target, "berry", "berries")]
		"make_ten":
			return "%d %s in the basket. Add more to fill it up to 10!" % [a.addend, _plural(a.addend, "berry is", "berries are")]
		"number_line_jump":
			return "Help my frog friend hop to %d! Move it along the log." % a.target
		"base_ten_compose":
			return "Let's build %d! Use towers of ten and single blocks." % a.value
		"balance_equation":
			return "Make the seesaw even! Put stones on the empty side."
		"compare_quantity":
			return "Which pile has more berries? Or are they the same?"
		"fact_recall":
			return "Can you help me? What is %d %s %d?" % [a.a, "plus" if a.op == "+" else "minus", a.b]
	return ""


static func praise(a: Dictionary, first_try: bool) -> String:
	var lead := "" if first_try else "You kept trying! "
	match a.type:
		"ten_frame_build":
			return lead + "You put in %d %s, one at a time!" % [a.target, _plural(a.target, "berry", "berries")]
		"make_ten":
			return lead + "%d and %d make 10!" % [a.addend, 10 - a.addend]
		"number_line_jump":
			return lead + "You hopped my friend to %d!" % a.target
		"base_ten_compose":
			var tens: int = a.value / 10
			var ones: int = a.value % 10
			return lead + "%d %s and %d %s make %d!" % [tens, _plural(tens, "ten", "tens"), ones, _plural(ones, "one", "ones"), a.value]
		"balance_equation":
			return lead + "Both sides are %d. It's even!" % Content.side_value(_shown_side(a))
		"compare_quantity":
			return lead + "You looked carefully at %d and %d!" % [a.a, a.b]
		"fact_recall":
			return lead + "%d %s %d = %d!" % [a.a, a.op, a.b, fact_value(a)]
	return lead + "You did it!"


static func fact_value(a: Dictionary) -> int:
	return a.a + a.b if a.op == "+" else a.a - a.b


## The balance side that is SHOWN (loaded); the child builds the other one.
static func _shown_side(a: Dictionary):
	return a.left if a.missing == "right" else a.right


static func balance_shown_value(a: Dictionary) -> int:
	return Content.side_value(_shown_side(a))


static func balance_shown_label(a: Dictionary) -> String:
	return Content.side_label(_shown_side(a))


## The value the child must produce, per type.
static func answer_key(a: Dictionary):
	match a.type:
		"ten_frame_build": return a.target
		"make_ten": return 10 - a.addend
		"number_line_jump": return a.target
		"base_ten_compose": return a.value
		"balance_equation": return balance_shown_value(a)
		"compare_quantity": return "a" if a.a > a.b else ("b" if a.b > a.a else "same")
		"fact_recall": return fact_value(a)
	return null


static func grade(a: Dictionary, answer) -> bool:
	return answer == answer_key(a)


## A short, specific nudge for a miss: describes what to look at, never the answer.
static func hint(a: Dictionary, answer, misses: int) -> String:
	match a.type:
		"ten_frame_build":
			var n := int(answer)
			if n < a.target:
				return "Let's count the berries together. Do we need more?"
			return "Let's count the berries together. Is that too many?"
		"make_ten":
			return "Count the empty spaces. Each one needs a berry!"
		"number_line_jump":
			return "Count each hop from %d, one lily pad at a time." % a.start
		"base_ten_compose":
			return "How many tens are in %d? How many ones are left?" % a.value
		"balance_equation":
			return "Look at the seesaw. Which side is lower? That side is heavier."
		"compare_quantity":
			return "Try matching the berries in pairs. Which pile has some left over?"
		"fact_recall":
			# Two-digit facts (endless levels past place value): tens first, then ones.
			if maxi(a.a, a.b) >= 20 or (a.a >= 10 and a.b >= 10):
				return "Split %d into tens and ones. %s the tens first, then the ones." % [a.b, "Add" if a.op == "+" else "Take away"]
			if misses >= 2:
				return "Count %s from %d on your fingers." % ["up" if a.op == "+" else "back", a.a]
			return "Try counting it out. Start at %d." % a.a
	return "Let's try again!"
