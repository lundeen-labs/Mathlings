/**
 * The skills of the lands still being built, continuing the jungle's skill graph (`mastery/dag.ts`)
 * through Grade 3. Order and prerequisites follow the Common Core K-3 domains in
 * `docs/research/curriculum.md` and the learning-trajectory sequence (Clements and Sarama): number
 * and subtraction first, then measurement and shape as side branches, then base ten to 1000,
 * multiplication as equal groups, and fractions last (they need division and the number line;
 * Siegler et al. 2012). Gateways are the checkpoints a land's finale waits on.
 *
 * When a land opens, its skills move from here into `SKILL_DAG` with their activities; the test in
 * `story.test.ts` keeps the two graphs together and free of cycles.
 */

import type { ChartedSkill } from "./types";

const s = (id: string, label: string, grade: ChartedSkill["grade"], prerequisites: string[], tool: string, gateway = false): ChartedSkill => ({
  id,
  label,
  grade,
  prerequisites,
  tool,
  ...(gateway ? { gateway } : {}),
});

export const CHARTED_SKILLS: readonly ChartedSkill[] = [
  // Coral Reef: subtraction, story problems, counting to 120.
  s("subtraction.take_away_10", "Take away within 10", "1", ["number_sense.cardinality"], "ten-frame"),
  s("subtraction.part_whole", "Parts and whole, fact families", "1", ["subtraction.take_away_10", "fluency.make_ten"], "bar model"),
  s("subtraction.missing_addend", "Subtract as a missing part", "1", ["subtraction.part_whole"], "number line"),
  s("subtraction.within_20", "Subtract within 20", "1", ["subtraction.missing_addend", "fluency.add_within_20"], "ten-frame", true),
  s("operations.story_problems_20", "Story problems within 20", "1", ["subtraction.within_20"], "bar model"),
  s("operations.add_three", "Add three numbers", "1", ["fluency.add_within_20"], "ten-frame"),
  s("operations.properties", "Turn-around and grouping strategies", "1", ["operations.add_three"], "ten-frame"),
  s("number_sense.count_120", "Count to 120, on and back", "1", ["number_sense.count"], "number line"),
  s("place_value.ten_more_less", "10 more, 10 less", "1", ["place_value.two_digit"], "base-ten blocks"),

  // Sky Isles: length, time, graphs, skip counting.
  s("measurement.compare_length", "Compare and order lengths", "1", ["number_sense.compare"], "number line"),
  s("measurement.length_units", "Measure with units end to end", "1", ["measurement.compare_length"], "number line"),
  s("measurement.ruler", "Measure with a ruler", "2", ["measurement.length_units", "fluency.add_within_20"], "number line"),
  s("measurement.length_problems", "Add and compare lengths", "2", ["measurement.ruler", "subtraction.within_20"], "number line"),
  s("time.hour_half", "Time to the hour and half hour", "1", ["number_sense.count"], "clock"),
  s("skip_count.fives_tens", "Skip count by 5s and 10s", "2", ["place_value.two_digit"], "number line", true),
  s("time.five_minutes", "Time to 5 minutes", "2", ["time.hour_half", "skip_count.fives_tens"], "clock"),
  s("data.picture_graph", "Sort and make a picture graph", "1", ["number_sense.compare"], "bar model"),
  s("data.bar_graph", "Bar graphs: how many more", "2", ["data.picture_graph", "subtraction.within_20"], "bar model"),

  // Sunny Desert: shapes and equal shares.
  s("geometry.shapes_2d", "Name flat shapes any way round", "K", ["number_sense.count"], "shape tiles"),
  s("geometry.attributes", "What makes a shape that shape", "1", ["geometry.shapes_2d"], "shape tiles"),
  s("geometry.shapes_3d", "Solid shapes and flat shapes", "K", ["geometry.shapes_2d"], "shape tiles"),
  s("geometry.compose", "Build shapes from shapes", "1", ["geometry.attributes"], "shape tiles"),
  s("fractions.halves_quarters", "Equal shares: halves and quarters", "1", ["geometry.attributes", "number_sense.compare"], "fraction bars", true),
  s("fractions.thirds", "Thirds: more shares, smaller shares", "2", ["fractions.halves_quarters"], "fraction bars"),
  s("geometry.rows_columns", "Rows and columns of squares", "2", ["geometry.compose", "fluency.add_within_20"], "array grid"),
  s("geometry.quadrilaterals", "Sort shapes by sides and corners", "2", ["geometry.attributes"], "shape tiles"),

  // Snowy Mountains: base ten to 1000, adding and subtracting within 100, money.
  s("place_value.hundreds", "Hundreds, tens and ones", "2", ["place_value.two_digit"], "base-ten blocks", true),
  s("place_value.compare_three_digit", "Compare three-digit numbers", "2", ["place_value.hundreds"], "number line"),
  s("place_value.mental_ten_hundred", "10 or 100 more and less in your head", "2", ["place_value.ten_more_less", "place_value.hundreds"], "base-ten blocks"),
  s("base_ten.add_100", "Add within 100", "1", ["place_value.two_digit", "fluency.add_within_20"], "base-ten blocks"),
  s("base_ten.add_100_regroup", "Add within 100, making a new ten", "2", ["base_ten.add_100"], "base-ten blocks"),
  s("base_ten.subtract_100", "Subtract within 100", "2", ["base_ten.add_100_regroup", "subtraction.within_20"], "base-ten blocks", true),
  s("base_ten.add_subtract_1000", "Add and subtract within 1000", "2", ["base_ten.subtract_100", "place_value.hundreds"], "base-ten blocks"),
  s("money.coins", "Coin names and values", "2", ["skip_count.fives_tens"], "coins"),
  s("money.amounts", "Count coins and notes", "2", ["money.coins", "base_ten.add_100"], "coins"),
  s("operations.two_step", "Two-step story problems", "2", ["base_ten.subtract_100", "operations.story_problems_20"], "bar model"),

  // Savanna: equal groups, multiplication and division.
  s("multiplication.odd_even", "Odd and even by pairing", "2", ["fluency.add_within_20"], "ten-frame"),
  s("multiplication.arrays", "Arrays and adding again and again", "2", ["geometry.rows_columns", "multiplication.odd_even"], "array grid"),
  s("multiplication.equal_groups", "Equal groups as times", "3", ["multiplication.arrays", "skip_count.fives_tens"], "array grid"),
  s("multiplication.facts_2_5_10", "Times 2, 5 and 10", "3", ["multiplication.equal_groups"], "array grid"),
  s("division.share_group", "Sharing and grouping", "3", ["multiplication.equal_groups"], "array grid"),
  s("multiplication.facts_3_4_6", "Times 3, 4 and 6", "3", ["multiplication.facts_2_5_10"], "array grid"),
  s("division.missing_factor", "Division as a missing factor", "3", ["division.share_group", "multiplication.facts_2_5_10"], "bar model"),
  s("multiplication.distributive", "Break a fact into easy facts", "3", ["multiplication.arrays", "multiplication.facts_2_5_10"], "array grid"),
  s("multiplication.facts_7_8_9", "Times 7, 8 and 9", "3", ["multiplication.facts_3_4_6", "multiplication.distributive"], "array grid"),
  s("multiplication.fluency_100", "Know every product to 100", "3", ["multiplication.facts_7_8_9", "division.missing_factor"], "array grid", true),

  // Polar Ice: fractions and area.
  s("fractions.unit", "One part: a unit fraction", "3", ["fractions.thirds", "division.share_group"], "fraction bars"),
  s("fractions.build", "Build a fraction from unit parts", "3", ["fractions.unit"], "fraction bars"),
  s("fractions.number_line", "Fractions on the number line", "3", ["fractions.build", "measurement.ruler"], "number line", true),
  s("fractions.compare", "Compare fractions", "3", ["fractions.number_line"], "fraction bars"),
  s("fractions.equivalent", "Fractions that are the same size", "3", ["fractions.number_line"], "fraction bars"),
  s("fractions.whole_numbers", "Fractions that make wholes", "3", ["fractions.equivalent"], "number line"),
  s("area.tile", "Area with square tiles", "3", ["geometry.rows_columns", "multiplication.arrays"], "array grid"),
  s("area.multiply", "Area as rows times columns", "3", ["area.tile", "multiplication.facts_3_4_6"], "array grid"),
  s("area.perimeter", "Around the edge, or inside", "3", ["area.tile"], "array grid"),

  // Starlit Space: the finale, one new idea per place plus every land's review.
  s("base_ten.round", "Round to the nearest 10 and 100", "3", ["base_ten.add_subtract_1000"], "number line"),
  s("time.elapsed", "How much time has passed", "3", ["time.five_minutes", "base_ten.subtract_100"], "number line"),
  s("data.line_plot", "Line plots of measurements", "3", ["data.bar_graph", "fractions.number_line"], "number line"),
  s("operations.patterns", "Number patterns and rules", "3", ["multiplication.fluency_100"], "array grid", true),
];
