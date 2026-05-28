# K-5 Mathematics: Curriculum & Learning-Science Reference

**Purpose:** Research reference to inform the design of a K-5 children's math learning app. Not implementation guidance — this is the domain model (what to teach, in what order) plus the learning-science model (how children acquire it).

**Primary authority:** Common Core State Standards for Mathematics (CCSS-M), the de-facto skill spine adopted (in original or lightly-relabeled form) by ~41 U.S. states. Cross-referenced with the National Council of Teachers of Mathematics (NCTM) *Principles to Actions*, the official CCSS-M Progressions documents, and the cognitive-science literature on math learning. Sources listed at the end.

**A note on standards variants:** Some states use renamed frameworks (Texas TEKS, Florida B.E.S.T., Virginia SOL) that diverge in sequencing and in a few topics (e.g., money is taught earlier in several state frameworks; some introduce basic data/probability sooner). CCSS-M is the best single backbone for a national app, but the app's content engine should be **standard-agnostic at the data layer** — model skills as atomic nodes in a prerequisite graph, then map them onto whichever state framework a user selects. Where CCSS-M and common state variants differ materially, it is flagged inline.

---

## PART 1 — GRADE-BY-GRADE SKILL MAP

CCSS-M domain codes used throughout:
- **CC** = Counting & Cardinality (Kindergarten only)
- **OA** = Operations & Algebraic Thinking
- **NBT** = Number & Operations in Base Ten
- **NF** = Number & Operations—Fractions (Grades 3-5 only)
- **MD** = Measurement & Data
- **G** = Geometry

Typical age ranges are U.S. norms; a child's age within a grade spans ~12 months depending on birthdate cutoffs and any retention/acceleration.

---

### KINDERGARTEN — typical age 5-6

**Critical areas (CCSS-M):** (1) representing, relating, and operating on whole numbers, initially with sets of objects; (2) describing shapes and space. *More learning time should be devoted to number than to any other topic.*

| Domain | Core skills |
|---|---|
| **Counting & Cardinality (CC)** | Count to 100 by ones and by tens (rote/verbal). Count forward from any given number (not just from 1). Write numerals 0-20; represent a count of objects with a numeral. **One-to-one correspondence**: pair each object with one and only one number name. **Cardinality**: the last number said tells *how many* (the count's purpose). Count up to 20 objects in a line/array/circle, up to 10 in a scattered arrangement. Compare two groups (greater than / less than / equal) by matching and by counting; compare two written numerals 1-10. |
| **Operations & Algebraic Thinking (OA)** | Represent addition as *putting together / adding to* and subtraction as *taking apart / taking from*, using objects, fingers, drawings, acting-out, verbal explanation. Solve add/subtract word problems within 10. **Decompose numbers** ≤10 into pairs in more than one way (e.g., 5 = 4+1 = 3+2). For any number 1-9, find the number that makes 10 (the "make-ten" partner). Fluently add and subtract **within 5**. |
| **Number & Operations in Base Ten (NBT)** | Compose/decompose numbers **11-19** into ten ones plus some further ones (e.g., 13 = 10 + 3). This is the *seed* of place value — the single most important Kindergarten NBT idea. |
| **Measurement & Data (MD)** | Describe measurable attributes (length, weight) of objects. Directly compare two objects on a shared attribute ("longer/shorter," "heavier"). Classify objects into categories; count and sort by category. |
| **Geometry (G)** | Name shapes regardless of orientation or size (square, circle, triangle, rectangle, hexagon, cube, cone, cylinder, sphere). Describe relative positions (above, below, beside, in front of, behind, next to). Distinguish 2-D ("flat") from 3-D ("solid"). Analyze, compare, and *build/draw* shapes; compose simple shapes to form larger shapes. |

---

### GRADE 1 — typical age 6-7

**Critical areas:** (1) addition/subtraction within 20 and strategies for them; (2) whole-number relationships and place value including grouping in tens and ones; (3) linear measurement and iterating length units; (4) reasoning about geometric attributes and composing/decomposing shapes.

| Domain | Core skills |
|---|---|
| **Operations & Algebraic Thinking (OA)** | Add/subtract word problems within 20 (add-to, take-from, put-together, take-apart, *compare* — including unknown in all positions). Add three whole numbers ≤ summing to 20. Apply properties as strategies: **commutative** (8+3 = 3+8) and **associative** (to make ten: 6+3+4 → 6+4+3 = 10+3). Understand subtraction as an unknown-addend problem (10−8 = "8 + ? = 10"). **Relate counting to addition/subtraction.** Strategies: counting on, making ten, decomposing to a ten, using the 10+ facts, creating equivalent easier sums. **Fluently add/subtract within 10.** Understand the meaning of the equal sign; determine if equations are true/false; find an unknown in any position (8 + ? = 11). |
| **Number & Operations in Base Ten (NBT)** | Count to 120, starting at any number; read and write numerals to 120. **Place value to two digits**: understand a two-digit number as tens + ones; 10 = "a bundle of ten ones" (a *unit*); decade numbers (10,20,…,90) as 1-9 tens with zero ones. Compare two two-digit numbers using >, =, < with place-value reasoning. Add within 100 (two-digit + one-digit, two-digit + multiple of ten) using models/place value; understand that you add tens to tens, ones to ones, and sometimes compose a ten. Mentally find 10 more / 10 less without counting. Subtract multiples of 10 from multiples of 10 (10-90). |
| **Measurement & Data (MD)** | Order three objects by length; compare lengths indirectly (transitivity: if A>B and B>C then A>C). Measure length by iterating a same-size unit end-to-end with no gaps/overlaps. Tell and write time to the hour and half-hour (analog and digital). Organize, represent, interpret data with up to three categories; answer "how many in each / total / how many more." |
| **Geometry (G)** | Distinguish **defining** attributes (a triangle has 3 sides) from **non-defining** (color, orientation, size). Compose 2-D shapes (rectangles, squares, trapezoids, triangles, half-/quarter-circles) and 3-D shapes (cubes, prisms, cones, cylinders) to build composite shapes. Partition circles and rectangles into 2 and 4 equal shares; name *halves, fourths, quarters*; understand that more equal shares = smaller shares (the conceptual seed of fractions). |

---

### GRADE 2 — typical age 7-8

**Critical areas:** (1) extending base-ten understanding to the hundreds; (2) building fluency with addition and subtraction; (3) using standard units of measure; (4) describing and analyzing shapes.

| Domain | Core skills |
|---|---|
| **Operations & Algebraic Thinking (OA)** | Use add/subtract within 100 to solve one- and two-step word problems (all problem types, unknown in all positions). **Fluently add and subtract within 20** using mental strategies. By end of grade, *know from memory all sums of two one-digit numbers* (the addition-facts mastery gate). Work toward multiplication readiness: determine odd/even (pairing or counting by 2s); use rectangular arrays (up to 5×5) and write a repeated-addition sum for the total. |
| **Number & Operations in Base Ten (NBT)** | **Place value to three digits (within 1000)**: understand hundreds, tens, ones; 100 = "ten tens" (a unit); skip-count by 5s, 10s, 100s. Read/write numbers to 1000 in standard, word, and expanded form. Compare two three-digit numbers using >, =, <. **Fluently add and subtract within 100** using place value, properties, and the relationship between addition and subtraction. Add/subtract within 1000 using concrete models or drawings (compose/decompose hundreds and tens); add up to four two-digit numbers; mentally add/subtract 10 or 100 from a given number 100-900; explain why strategies work. |
| **Measurement & Data (MD)** | Measure length with standard tools (ruler, yardstick, meter stick, tape) in inches/feet/centimeters/meters; understand that smaller units yield larger counts. Estimate lengths; compare lengths (how much longer). Represent whole-number lengths on a **number line** and use it for add/subtract. Tell/write time to the nearest 5 minutes (a.m./p.m.). **Money**: solve word problems with dollar bills, quarters, dimes, nickels, pennies (cents and dollar symbols). Generate measurement data; show on line plots; draw picture graphs and bar graphs; solve put-together/take-apart/compare problems from a graph. *(State variants: Texas/Florida often push money and basic data slightly differently — design money as a separable module.)* |
| **Geometry (G)** | Recognize and draw shapes by attributes (specified number of angles/faces); identify triangles, quadrilaterals, pentagons, hexagons, cubes. Partition a rectangle into rows and columns of same-size squares and count them (foundation for area & multiplication arrays). Partition circles/rectangles into 2, 3, 4 equal shares; describe as halves, thirds, fourths / "two/three/four halves etc."; recognize equal shares of identical wholes need not have the same shape. |

---

### GRADE 3 — typical age 8-9 ⚠️ *PIVOTAL YEAR*

**Critical areas:** (1) multiplication & division and strategies within 100; (2) **fractions, especially unit fractions** (this is where fractions formally begin); (3) rectangular area and its connection to multiplication; (4) two-dimensional shapes. *Grade 3 is the most common point of divergence between students who thrive and students who fall behind — it introduces two new conceptual systems (multiplicative reasoning and fractions) simultaneously.*

| Domain | Core skills |
|---|---|
| **Operations & Algebraic Thinking (OA)** | Interpret products (5×7 = total of 5 groups of 7) and quotients (whole-number partition / measurement division). Multiply and divide within 100 in word problems (equal groups, arrays, area, measurement quantities; unknown in all positions). Understand division as an unknown-factor problem (32 ÷ 8 = "8 × ? = 32"). Apply properties as strategies: commutative, associative, **distributive** (8×7 = 8×(5+2) = 40+16) — the distributive property is the conceptual engine of later multi-digit and algebraic work. **Fluently multiply and divide within 100; by end of grade, know from memory all products of two one-digit numbers** (the multiplication-facts mastery gate). Solve two-step word problems with all four operations; assess reasonableness; identify arithmetic patterns. |
| **Number & Operations in Base Ten (NBT)** | Use place value to round to nearest 10 or 100. Fluently add/subtract within 1000. Multiply one-digit whole numbers by multiples of 10 (e.g., 9×80) using place value. |
| **Number & Operations—Fractions (NF)** *[denominators limited to 2,3,4,6,8]* | Understand a **unit fraction 1/b** as one part when a whole is split into b equal parts; a/b as a copies of 1/b. **Fraction as a number on the number line** (locate 1/b and a/b — critical for treating fractions as magnitudes, not "two whole numbers"). Equivalent fractions (1/2 = 2/4) via reasoning and visual models; express whole numbers as fractions (3 = 3/1); recognize fractions equivalent to whole numbers. Compare two fractions **with the same numerator or same denominator** via reasoning about size (valid only when referring to the same whole); record with >, =, <; justify with a visual model. |
| **Measurement & Data (MD)** | Tell/write time to the nearest minute; measure/solve elapsed-time word problems (number line). Measure & estimate liquid volume and mass (grams, kilograms, liters); solve one-step problems. Draw scaled picture and bar graphs; solve two-step "how many more/less" from graphs. Measure lengths to the nearest half- and quarter-inch; show on line plots. **Area**: understand area as covering with unit squares; measure by counting/tiling; relate area to multiplication (a×b array) and to the distributive property (area of a+b region); recognize area as additive. Distinguish perimeter from area (a persistent confusion — teach them contrastively). |
| **Geometry (G)** | Classify shapes by shared attributes (e.g., quadrilaterals); understand rhombi/rectangles/squares as quadrilateral subcategories. Partition shapes into equal-area parts; express each as a unit fraction of the whole (ties G back to NF). |

---

### GRADE 4 — typical age 9-10

**Critical areas:** (1) multi-digit multiplication fluency and multi-digit division; (2) fraction equivalence, add/subtract with like denominators, multiply a fraction by a whole number; (3) classifying geometric figures by properties (parallel/perpendicular sides, angle measures, symmetry).

| Domain | Core skills |
|---|---|
| **Operations & Algebraic Thinking (OA)** | Interpret multiplication as a **comparison** ("35 is 5 times as many as 7") — distinct from additive comparison; solve multiplicative-comparison word problems. Solve multistep word problems (four operations, whole numbers), including interpreting remainders; represent with equations using a letter for the unknown; assess reasonableness via estimation/rounding. Find factor pairs 1-100; recognize a number as a multiple of each factor; determine prime vs. composite. Generate and analyze number/shape patterns from a rule. |
| **Number & Operations in Base Ten (NBT)** *[whole numbers ≤ 1,000,000]* | Place value: a digit in one place is 10× the same digit to its right. Read/write multi-digit numbers (base-ten numerals, names, expanded form); compare with >, =, <. Round multi-digit numbers to any place. **Fluently add and subtract multi-digit numbers using the standard algorithm.** Multiply up to 4-digit × 1-digit and 2-digit × 2-digit using place value and properties; illustrate with equations, arrays, **area models**. Divide up to 4-digit ÷ 1-digit (quotients with remainders) using place value and the division-multiplication relationship; illustrate with models. |
| **Number & Operations—Fractions (NF)** | Extend equivalence: a/b = (n×a)/(n×b) via visual models. Compare fractions with **different numerators and denominators** by creating common denominators/numerators or comparing to a benchmark (1/2); valid only for the same whole; justify with models. **Build fractions from unit fractions**: a/b = a × (1/b); add/subtract fractions and mixed numbers with **like denominators** (decompose into unit fractions); solve word problems. Multiply a fraction by a whole number (3 × 2/5 = 6/5). **Decimal notation for fractions**: express fractions with denominator 10 or 100 as decimals; use 10↔100 equivalence (3/10 = 30/100); compare decimals to hundredths by reasoning about size (same-whole caveat). |
| **Measurement & Data (MD)** | Convert measurements within a system from larger to smaller units (km→m, hr→min); express in a two-column table. Solve word problems involving distance, time, volume, mass, money (including fractions/decimals); use the number line for measurement quantities. Apply area & perimeter formulas for rectangles. Make line plots with fractional units (1/2, 1/4, 1/8); add/subtract fractions using the plot. **Angles**: understand angle measure as a fraction of a 360° circular arc; measure/sketch with a protractor; recognize angle additivity (decompose into parts). |
| **Geometry (G)** | Draw/identify points, lines, line segments, rays, angles (right/acute/obtuse), parallel and perpendicular lines. Classify 2-D figures by presence of these features and by angle type. Recognize and draw **lines of symmetry**. |

---

### GRADE 5 — typical age 10-11

**Critical areas:** (1) add/subtract fractions with unlike denominators (fluency) and multiply/divide fractions in limited cases; (2) extend division to 2-digit divisors, integrate **decimals** into the place-value system and operate on decimals to hundredths with fluency; (3) volume.

| Domain | Core skills |
|---|---|
| **Operations & Algebraic Thinking (OA)** | Write and interpret numerical expressions, including grouping symbols (parentheses/brackets); evaluate respecting order of operations (precursor to algebra). Generate two numerical patterns from two rules; form ordered pairs; graph on the **coordinate plane** (first quadrant). |
| **Number & Operations in Base Ten (NBT)** | **Place value spanning the decimal point**: a digit is 10× the place to its right and 1/10 the place to its left; explain patterns when multiplying/dividing by powers of 10 (and exponent notation 10ⁿ). Read/write/compare decimals to thousandths (base-ten numerals, names, expanded form). Round decimals to any place. **Fluently multiply multi-digit whole numbers using the standard algorithm.** Divide with up to 2-digit divisors using place value, properties, and the division-multiplication relationship; illustrate with models. **Add, subtract, multiply, and divide decimals to hundredths** using concrete models/drawings and place-value strategies; relate to a written method and explain the reasoning. |
| **Number & Operations—Fractions (NF)** | **Add/subtract fractions and mixed numbers with unlike denominators** by finding equivalent fractions (common denominator); solve word problems; estimate and use benchmarks/number sense to judge reasonableness (e.g., 2/5 + 1/2 ≈ 1, so an answer of 3/7 is unreasonable). Interpret a fraction as **division** (a/b = a ÷ b). Multiply a fraction or whole number by a fraction; interpret (a/b) × q as scaling/resizing; explain why multiplying by a fraction <1 yields a *smaller* product (a deliberate counter to the "multiplication always makes bigger" misconception); relate area of a fractional-side rectangle to fraction multiplication. **Divide** unit fractions by whole numbers and whole numbers by unit fractions (e.g., (1/3) ÷ 4, 4 ÷ (1/5)); solve via story contexts and visual models. |
| **Measurement & Data (MD)** | Convert among different-size standard units within a system (multi-step, real-world). Make line plots with fractional measurements; use the four operations on those fractions to solve problems. **Volume**: understand volume via unit cubes; measure by counting/packing; relate to multiplication V = l×w×h and V = (area of base)×height; apply formulas to right rectangular prisms; recognize volume as additive (sum of two non-overlapping prisms). |
| **Geometry (G)** | Coordinate plane: understand axes, origin, ordered pairs; plot points and interpret coordinate values in real-world/mathematical contexts (first quadrant). Classify 2-D figures in a **hierarchy** based on properties (e.g., all squares are rectangles; all rectangles are parallelograms) — attributes of a category belong to all subcategories. |

---

## PART 2 — LEARNING PROGRESSIONS & GATEWAY SKILLS

Mathematics is unusually **vertical**: each new idea is literally built from earlier ideas as operands. A gap is not a missing fact — it is a missing *operand* for everything downstream. This is why math gaps compound and why early intervention has outsized returns. The CCSS-M was explicitly designed around research-based "learning progressions" (Daro, Confrey, NRC *Adding It Up*).

### 2.1 The macro-progression (the spine)

```
SUBITIZING / COUNTING (K)
   small-set perception → one-to-one correspondence → cardinality → counting on
        │
        ▼
ADDITION & SUBTRACTION (K–2)
   joining/separating → fact strategies (make-ten, doubles) → fact AUTOMATICITY
   built on: counting; the base-ten unit "ten"
        │
        ▼
PLACE VALUE (1–2, extended 4–5)
   "ten as a unit" → 2-digit → 3-digit → millions → across the decimal point
   built on: counting, addition; enables every multi-digit algorithm
        │
        ▼
MULTIPLICATION & DIVISION (3–4)
   equal groups / arrays → distributive property → multi-digit algorithms → mult. comparison
   built on: repeated addition, place value, skip-counting; fact automaticity required
        │
        ▼
FRACTIONS (3–5)
   unit fraction 1/b → fraction as a NUMBER (on the number line) → equivalence
   → +/− → ×/÷ of fractions
   built on: division (a/b = a÷b), equal partitioning, multiplicative reasoning
        │
        ▼
DECIMALS (4–5)
   fractions of 10/100 → decimals as an extension of place value → decimal operations
   built on: place value AND fractions (decimals are the intersection of both)
        │
        ▼
RATIO / PROPORTION / ALGEBRA (Grade 6+, out of K-5 scope)
   built on: fractions, multiplicative reasoning, the equal sign as relation
```

The hand-offs that fail most often: **counting → addition** (children who never move off counting-all), **addition → place value** ("ten as a unit" never clicks), **additive → multiplicative reasoning** (Grade 3), and **whole numbers → fractions** (Grades 3-5).

### 2.2 The four gateway skills (where kids get stuck and which gate later success)

These four are disproportionately predictive of later math achievement in longitudinal research. **An app's adaptive engine should treat these as mastery checkpoints — do not advance a child past them on coverage alone.**

| Gateway | Window | Why it gates | Failure signature |
|---|---|---|---|
| **1. Number sense** (magnitude, the mental number line, subitizing, estimation) | Pre-K–2 | The substrate for everything. Kindergarten symbolic number-line/magnitude tasks predict later math better than almost any other early measure (Siegler's integrated theory of numerical development; Jordan; Geary). A weak internal number line makes estimation, reasonableness-checking, and fractions inaccessible. | Can't say which of two numbers is bigger quickly; no sense whether an answer is "about right"; counts on fingers for tiny sums well past the age peers have moved on. |
| **2. Math-fact fluency / automaticity** (single-digit +/− then ×/÷) | +/− by end of G2; ×/÷ by end of G3 | **Working-memory bottleneck.** WM holds ~4 chunks. If 7×8 must be *computed*, that computation consumes the WM slots needed to track a multi-digit or multi-step problem; the child loses the thread and fails problems whose underlying concept they actually understand. Automatic recall offloads facts to long-term memory and frees WM for reasoning. Fluency is *enabling*, not the goal — but its absence caps everything above it. | Slow, effortful, error-prone on basic facts; can do a procedure with a calculator but collapses on multi-step problems; math anxiety (chronic WM overload). |
| **3. Place value** ("ten as a unit," then the full positional system) | G1–G2, extended G4–G5 | The standard algorithms for +, −, ×, ÷ are *all* place-value manipulations. A child who sees 47 as "4 and 7" rather than "4 tens and 7 ones" cannot understand carrying, borrowing, or why the partial products in long multiplication line up where they do. Decimals are place value extended rightward. | Carry/borrow errors that ignore column meaning; writes 305 for "thirty-five"; can't explain why 0.3 > 0.25. |
| **4. Fractions** (fraction as a number, then operations) | G3–G5 | The single strongest K-5 predictor of later algebra success — **fraction and division knowledge in Grade 5 predicts algebra achievement in high school even after controlling for IQ, working memory, whole-number skill, and family background** (Siegler et al., 2012, *Psychological Science*). Fractions are most students' first encounter with numbers that are *not* counts, breaking the intuitions built over five years; mastering them is the conceptual bridge to all rational-number and algebraic reasoning. | Whole-number bias (treating numerator/denominator as separate whole numbers); "1/4 > 1/3 because 4 > 3"; can't place a fraction on a number line. |

Two cross-cutting "silent" gateways the app should not overlook:
- **The equal sign as a relation, not an operator.** Many children read "=" as "now write the answer," so 8 + 4 = ☐ + 5 gets answered "12." This *operational* misreading quietly blocks algebra. Teach "=" as *balance/sameness* from Grade 1 with true/false and missing-number-in-any-position tasks.
- **The number line as a unifying model.** It is the one representation that carries continuously from whole numbers → fractions → decimals → negatives → coordinates. Heavy, consistent number-line use is one of the most transferable design choices available.

---

## PART 3 — COMMON MISCONCEPTIONS BY GRADE BAND

Misconceptions are not random errors — they are usually *over-generalizations of a rule that was true in a narrower domain*. Good instruction does not just re-explain; it engineers a situation where the faulty rule visibly fails, creating cognitive conflict, then supplies the corrected model. (A systematic review through 2024 catalogs ~78 distinct persistent K-6 misconceptions.)

### Band K–2 (counting, addition/subtraction, place value)

| Misconception | What's really going on | Instructional fix |
|---|---|---|
| **Counting ≠ cardinality** — recounts when asked "how many?" after just counting | Hasn't grasped that the last count word *is* the quantity | "How many?" immediately after counting; hide-and-count; subitizing with dot cards so quantity is seen, not counted |
| **Counting-all instead of counting-on** — to add 8+3, restarts "1,2,3…11" | Addition still tied to physical recount; hasn't compressed a set into a single starting number | Cover the first set, label it "8," count on; number-line jumps |
| **"Bigger number first" / can't subtract** — does 5 − 8 as 8 − 5 | Over-applies a rule; no concept of order-dependence in subtraction | Number-line direction; story contexts where order matters |
| **Digit ≠ value (place value)** — reads 23 as "two, three"; writes "thirty-five" as 305 | Treats positions as independent digits, not units of different size | Bundling sticks / base-ten blocks: 23 = 2 *bundles* of ten + 3; expanded form 20+3; "10 more/10 less" drills |
| **Equal sign = "answer goes here"** | Operational, not relational, reading of "=" | True/false equations; unknown in every position (8 + ☐ = 11, ☐ = 6 + 5); balance imagery |
| **Teen-number reversals** — writes 41 for "fourteen" | English number words say the ones before the tens for teens | Explicit 11-19 = ten + ones decomposition; place-value mats |

### Band 3–4 (multiplication/division, early fractions, area/perimeter)

| Misconception | What's really going on | Instructional fix |
|---|---|---|
| **Multiplication is "just repeated addition"** — then stuck when scaling/fractions arrive | A useful entry model over-generalized into the *definition* | Introduce array/area and *scaling/comparison* meanings alongside groups, so the concept isn't welded to repeated addition |
| **"Multiplication always makes bigger; division always makes smaller"** | True for whole numbers >1; false for fractions/decimals <1 | Deliberately show ½ × 8 = 4 (smaller!) and 8 ÷ ½ = 16 (bigger!) with area/number-line models — engineer the rule's failure |
| **Whole-number bias in fractions** — "1/4 > 1/3 because 4 > 3"; "2/5 + 1/5 = 3/10" (adds denominators) | Applies whole-number rules to a numeral made of two whole numbers | Fraction as a *single number* on the number line; fraction bars/circles; unit-fraction (a/b = a copies of 1/b) framing; same-size-whole emphasis |
| **Fraction parts needn't be equal** — calls any 1-of-4 pieces "one fourth" | "Fourth" misread as "one of four pieces" rather than "one of four *equal* pieces" | Compare equal vs. unequal partitions side by side; fold paper |
| **Confusing area and perimeter** (or believing same perimeter ⇒ same area) | Two distinct attributes taught too close together without contrast | Teach contrastively: tile for area (covering), trace for perimeter (boundary); show different-area shapes with equal perimeter |
| **A fraction always means "less than 1"** | Only ever shown proper fractions | Improper fractions and fractions = whole numbers (8/4 = 2) early; number-line past 1 |

### Band 4–5 (fractions operations, decimals, place value extended)

| Misconception | What's really going on | Instructional fix |
|---|---|---|
| **"Longer decimal = bigger"** — 0.05 > 0.5 because "more digits" | Whole-number length-implies-magnitude rule carried into decimals | Place-value columns; "annexing zeros" to equalize length (0.5 = 0.50); decimal number line / hundredths grids |
| **"Shorter decimal = bigger"** — 0.3 > 0.45 because "tenths beat hundredths" / fewer pieces (the *fraction* over-correction) | Reasoning that bigger place-value name = bigger number | Hundredths grids comparing 0.30 vs 0.45 by shaded area; common-denominator framing |
| **The decimal point "separates two whole numbers"** — treats 3.7 like the pair (3, 7); 3.7 + 3.7 = 6.14 | No model of place value continuing rightward; decimal seen as a divider not a position marker | Extend the place-value chart through the point; money (\$3.70); base-ten blocks redefining the unit |
| **Add/subtract fractions by operating on tops and bottoms separately** — 1/2 + 1/3 = 2/5 | Treats the two whole numbers independently; no common-unit concept | Need a *common unit* (denominator) to add; fraction bars showing halves+thirds don't align until sixths |
| **"Multiply across" generalized to addition** — applies the (valid) multiplication rule to addition | Pattern-matching a procedure without its meaning | Contrast *why* multiplication multiplies both but addition needs a common denominator (area model vs. same-unit model) |
| **Mishandled remainders** in division word problems — ignores context (round up? drop? report as fraction?) | Treats remainder as a detached number, not a real quantity in the story | Story contexts that force interpretation ("how many buses?" → round up; "how much each?" → fraction) |

---

## PART 4 — EVIDENCE-BASED PEDAGOGY FOR YOUNG MATH LEARNERS

Each principle below is stated as **mechanism first** (why it works at the cognitive level), then design implications. These are the principles the app must honor.

### 4.1 Concrete → Pictorial → Abstract (CPA / Bruner)

**Mechanism.** Bruner's three modes of representation — **enactive** (action/manipulation), **iconic** (image), **symbolic** (notation) — are progressively more abstract encodings of the same idea. Abstract symbols (the numeral "7," the expression "3 × ¼") are arbitrary; they carry meaning only once mapped onto a referent the learner already grasps. CPA builds that referent first (manipulate objects), abstracts it to a picture (which preserves structure while shedding physicality), then attaches the symbol. The symbol becomes a *compressed pointer* to a rich mental model instead of a meaningless mark. Cognitively this also manages **intrinsic load**: concrete/pictorial stages externalize structure so working memory isn't simultaneously holding the concept *and* decoding notation. (Roots: Bruner 1966; consistent with Piaget's concrete-operational stage ~ ages 7-11; substantial efficacy evidence including students with learning difficulties.)

**Design implications:** Every new concept should open in a manipulable concrete mode (draggable counters, base-ten blocks, fraction bars), transition to a pictorial mode (drawn models / diagrams) that *visibly preserves the same structure*, then to symbolic notation — and critically, **fade across stages with overlap, not abrupt jumps** (keep a faded picture beside the symbol). Don't strand a child at "abstract" because they finished a level; let them drop back to concrete on demand. The standards themselves bake this in ("using concrete models or drawings and strategies based on place value").

### 4.2 Number-sense development (the mental number line)

**Mechanism.** Humans have an evolved **Approximate Number System** (ANS) — a fuzzy, ratio-based magnitude sense (Dehaene's "number sense"; Feigenson, Halberda). Formal math achievement depends on mapping precise symbols onto this analog magnitude representation — building an accurate, *linear* mental number line. Children initially represent magnitudes logarithmically (overweighting small numbers); the shift to a linear representation correlates with and predicts math achievement (Siegler & Booth; Siegler's *integrated theory of numerical development*: development = repeatedly broadening the set of numbers — whole, fraction, negative — that you can place on one number line). Subitizing (instant apprehension of 1-4 items) gives a non-counting anchor for small quantities.

**Design implications:** Make the **number line a first-class, recurring object** that grows with the child (whole numbers → fractions → decimals → negatives). Use estimation and number-placement tasks, not just exact computation. Dot-pattern / subitizing tasks (flash 1-6 dots) build small-quantity fluency. Magnitude-comparison games ("which is bigger, fast"). Always ask for an estimate / reasonableness check before/after exact work.

### 4.3 Retrieval practice & spaced repetition (for fact fluency)

**Mechanism.** Two distinct, compounding effects. **(a) The testing/retrieval effect:** the act of *recalling* a fact (vs. re-reading it) is itself the primary driver of durable memory — effortful reconstruction strengthens and re-consolidates the memory trace far more than restudy. **(b) The spacing effect:** retrievals distributed over expanding intervals beat the same number massed together; each successful retrieval at the edge of forgetting strengthens the trace more (a "desirable difficulty" — Bjork). The end state is **automaticity**: facts retrieved from long-term memory in <~1s with negligible working-memory cost, which (per the §2.2 fluency mechanism) frees WM for higher-order reasoning. Direct evidence shows retrieval practice produces stronger short- and long-term multiplication-fact fluency than restudy in real classrooms (Ophuis-Cox et al., 2023). *Caveat: build conceptual understanding and strategies (make-ten, doubles, distributive) FIRST; drill automaticity SECOND. Drilling facts a child doesn't understand produces brittle, anxiety-laden memorization. Fluency = accuracy + efficiency + flexibility, not speed alone.*

**Design implications:** A genuine **spaced-repetition scheduler** (Leitner/SM-2-style: per-fact intervals that expand on success, contract on error) targeting individual math facts is one of the highest-leverage features. Mix new and review items. Keep retrieval low-stakes and frequent (short daily sets > long weekly ones). Track per-fact mastery, not just per-topic. Gate timed practice behind demonstrated conceptual understanding + a strategy phase. Be cautious with high-pressure timing for anxiety-prone learners — interleave untimed reasoning.

### 4.4 Productive struggle (desirable difficulty)

**Mechanism.** Learning with understanding requires the learner to *do the cognitive work* of forming and connecting relationships; that effortful grappling is what builds robust, transferable schemas. NCTM (*Principles to Actions*) names "support productive struggle" as one of eight core teaching practices: struggle is "an opportunity for deepening understanding," not a sign of failure. Mechanistically this is Bjork's **desirable difficulties** and the generation effect — material the learner partly generates is encoded more deeply than material received passively. The key word is *productive*: the task must sit in the learner's zone of proximal development (Vygotsky) — hard enough to require new thinking, not so hard it triggers helplessness. The instructional failure mode is **rescuing too early** (handing over the method the instant a child hesitates), which removes the very work that produces learning.

**Design implications:** Don't auto-solve the moment a child pauses or errs. Offer *graduated* hints (a nudge / a representation / a worked sub-step) before the answer, so the child keeps doing the cognitive work. Frame errors as information ("let's see what this tells us"), not failure. Pose tasks with multiple solution paths. Calibrate difficulty to ZPD via adaptivity (§4.6). Protect a "just-right" frustration band — neither trivial nor crushing.

### 4.5 Immediate corrective feedback

**Mechanism.** Feedback works by closing the gap between current and desired understanding (Hattie & Timperley) — but *timing* and *content* matter. For young learners acquiring facts and procedures, **immediate** feedback prevents the encoding of errors and short-circuits practicing-the-wrong-thing; the closer the correction to the error, the less the faulty pattern consolidates. Crucially, effective feedback is **elaborative/corrective** (points toward the right idea or surfaces the specific error), not merely **verification** ("wrong, try again") — the latter leaves the child guessing. Feedback should target the *task/process* and avoid the person ("you're so smart"), which research links to fragile, fixed-mindset responses to later difficulty (Dweck). *Nuance: for higher-order problem-solving and productive-struggle tasks, slightly delayed feedback can be better — it preserves the struggle. So feedback timing should be **fact/procedure → immediate; reasoning/problem-solving → delayed-enough-to-let-them-grapple.***

**Design implications:** Immediate right/wrong + a *specific, corrective* explanation tied to the likely misconception (diagnose the error type — e.g., "you added the denominators" — not just "incorrect"). Process praise ("you used the make-ten strategy"), never ability praise. For multi-step reasoning tasks, let the child finish/attempt before full correction. Allow error-driven retry loops.

### 4.6 Adaptive difficulty & mastery learning

**Mechanism.** **Mastery learning** (Bloom) holds *learning* constant and lets *time* vary — a learner advances to the next concept only after demonstrating mastery of its prerequisites, instead of moving on a fixed calendar with accumulating gaps. Because math is strictly vertical (§2), an un-mastered prerequisite poisons everything downstream; mastery gating is therefore especially potent here. Bloom's "2-sigma" result (one-to-one mastery tutoring ≈ +2 SD over conventional instruction) is the aspirational target adaptive software chases. Adaptivity also keeps tasks in the **ZPD** continuously — too easy wastes attention and breeds boredom; too hard overloads WM and breeds anxiety; the sweet spot maximizes learning rate. Mechanistically, item-level adaptivity (e.g., Bayesian Knowledge Tracing-style models estimating P(skill mastered)) routes each child to the item with highest expected learning gain.

**Design implications:** Model the curriculum as a **prerequisite graph of fine-grained skills** (not coarse grade levels); estimate per-skill mastery from response accuracy/latency; **gate advancement on mastery of the four gateway skills especially**; auto-remediate to the specific missing prerequisite when a child stalls (don't just re-serve the failed item — drop to its parent). Continuously tune item difficulty to hold a target success rate (~70-85% is a common "desirable difficulty" band). Let time-to-mastery vary per child — the explicit rejection of one-pace-fits-all.

### 4.7 Manipulatives & visual models — the core toolkit (which model for which concept)

**Mechanism.** Visual/concrete models off-load structure from working memory into the external display and make abstract relationships *perceptually available* (you can *see* that 3 tens + 4 tens makes 7 tens). They are the concrete/pictorial substrate of CPA (§4.1). The caveat from research (Uttal; Sarama & Clements): a manipulative only helps if the child maps its structure to the math — "concreteness" alone isn't magic, and overly "fun"/realistic objects can distract from the structure. Models must be chosen to embody the *specific* structure of the target concept.

| Model | Embodies | Best for |
|---|---|---|
| **Ten frame** (2×5 grid) | Quantities relative to 5 and 10; subitizing | K-1 number sense, make-ten strategy, addition/subtraction within 20 |
| **Number line** | Magnitude as linear distance; the unifying continuous model | Everything — counting, +/−, fractions, decimals, negatives, coordinates (§2.2, §4.2) |
| **Base-ten blocks** (unit/rod/flat/cube) | Place value as physically *nested* units (ten ones = one rod) | Place value, multi-digit +/−/×, regrouping; redefine the unit for decimals |
| **Arrays / area model** | Multiplication as rows×columns; the distributive property; area | Multiplication, division, distributive property, multi-digit ×, fraction × fraction |
| **Fraction bars / circles / tape diagram** | A whole partitioned into equal parts; equivalence by re-partitioning | Fractions, equivalence, comparison, +/− with unlike denominators |
| **Hundredths grid (10×10)** | Decimals/percents as area of a unit square | Decimals to hundredths, decimal comparison, percent (later) |
| **Bar / tape diagram (Singapore)** | Part-whole and comparison relationships in word problems | Word-problem structure across all four operations; ratio (later) |

**Design implication:** Don't ship one generic manipulative. Bind each concept to the model that embodies *its* structure, keep models interactive (drag, partition, group), and ensure the model's action visibly mirrors the symbolic operation (grouping ten units snaps into a rod *as* you write the carried 1).

### 4.8 Supporting principles (briefer)

- **Interleaving.** Mixing problem *types* within practice (vs. blocking one type) improves discrimination and transfer (Rohrer & Taylor) — children learn not just *how* but *when* to apply a method. Mechanism: forces retrieval of *which* strategy, not just execution of a primed one. Design: mix problem types in review sets once basics are in place.
- **Dual coding / multimedia.** Pairing verbal and visual channels (Paivio; Mayer) leverages two partly-independent WM subsystems, increasing total usable capacity and giving two retrieval routes. Design: narrate + animate together; avoid redundant on-screen text competing with narration (the redundancy effect).
- **Worked examples → faded guidance.** Novices learn more from studying worked examples than from unguided problem-solving (the worked-example effect; Sweller). As competence grows, fade the worked steps (completion problems → independent) to avoid the *expertise-reversal effect* (scaffolds that help novices hinder experts). Design: scaffold heavily for new skills, fade as mastery rises (dovetails with §4.6).
- **Concrete-to-abstract fading of contexts.** Start in a relatable context, then *progressively decontextualize* so the underlying structure transfers (vs. staying welded to one cover story). Design: vary contexts for the same skill.
- **Spacing > massing at the curriculum level too.** Beyond fact drill, *revisiting topics* across weeks beats teaching a unit once and never returning. Design: build cumulative review into the schedule, not just end-of-unit tests.
- **Affect matters.** Math anxiety directly consumes working memory (Ashcraft & Kirk) — anxious learners have *less* WM available exactly when they need it, a vicious cycle. Design: low-stakes practice, growth-mindset framing, error-as-information, controllable pacing, avoid high-pressure timing as the default.

---

## CONFIDENCE & CAVEATS

- **High confidence (verified against official sources this session):** the CCSS-M grade-by-grade domain structure, the critical areas per grade, the fraction-denominator limits (G3: 2,3,4,6,8), fluency expectations (memory of +/− facts by G2, ×/÷ facts by G3, standard algorithms by G4-5), and the named pedagogical frameworks (CPA/Bruner, retrieval practice, productive struggle/NCTM, mastery learning/Bloom).
- **High confidence (well-established literature, training knowledge):** the four gateway skills and the Siegler et al. (2012) finding that Grade-5 fraction/division knowledge predicts high-school algebra; the working-memory mechanism for fact fluency; whole-number-bias and decimal-magnitude misconceptions; ANS / mental-number-line theory.
- **Age ranges** are typical U.S. norms; real classrooms span a wide range and entry-age cutoffs vary by state/district.
- **Standards variation:** CCSS-M is the backbone, but Texas (TEKS), Florida (B.E.S.T.), Virginia (SOL), and others differ in sequencing and a few topics (notably *money*, introduced/weighted differently, and *basic data/probability* timing). Treat money and data as separable modules and model skills as a remappable prerequisite graph rather than hard-coding one state's grade placements.
- **Specific effect sizes** (e.g., Bloom's "2 sigma") are cited as the *direction and aspiration* of the evidence; exact magnitudes vary across replications and meta-analyses and should not be quoted as precise guarantees.
- I did **not** invent specific standard codes beyond those corroborated; where a precise sub-standard wasn't verified this session it is described conceptually rather than given a false code.

## SOURCES

- Common Core State Standards for Mathematics — official content & introductions (thecorestandards.org; mirrored authoritative state copies: Oregon DOE, California DOE, CCSSO):
  - [Mathematics Standards — CCSS Initiative](https://www.thecorestandards.org/Math/)
  - [CCSS-M full standards (CCSSO PDF)](https://learning.ccsso.org/wp-content/uploads/2022/11/Math_Standards1.pdf)
  - [California CCSS-M electronic edition (PDF)](https://www.cde.ca.gov/be/st/ss/documents/ccssmathstandardaug2013.pdf)
  - Oregon DOE grade copies: [Grade 2](https://www.oregon.gov/ode/educator-resources/standards/mathematics/Documents/ccssm2.pdf), [Grade 3](https://www.oregon.gov/ode/educator-resources/standards/mathematics/Documents/ccssm3.pdf), [Grade 4](https://www.oregon.gov/ode/educator-resources/standards/mathematics/Documents/ccssm4.pdf), [Grade 5](https://www.oregon.gov/ode/educator-resources/standards/mathematics/Documents/ccssm5.pdf)
- [CCSS-M Progressions documents (achievethecore.org / mathematicalmusings)](https://mathematicalmusings.org/wp-content/uploads/2023/02/Progressions.pdf) — the research-based learning progressions underlying the standards
- [CCSS-M K-2 and 3-5 Domain Progressions (Connecticut SDE)](https://portal.ct.gov/-/media/SDE/CT-Core-Standards/2014/08/CCSS_math_3_5_Domain_Progressions.pdf)
- NCTM, *Principles to Actions: Ensuring Mathematical Success for All* — the eight effective teaching practices incl. productive struggle: [NCTM Principles to Actions](https://www.nctm.org/PtA/)
- CPA / Bruner: [Concrete-Pictorial-Abstract teaching guide (Structural Learning)](https://www.structural-learning.com/post/concrete-pictorial-abstract-approaches-in-the-classroom); [CPA instruction & achievement (peer-reviewed, Taylor & Francis 2025)](https://www.tandfonline.com/doi/full/10.1080/2331186X.2025.2558303)
- Retrieval practice & fact fluency: [Ophuis-Cox et al. (2023), *Applied Cognitive Psychology* — retrieval practice & multiplication fluency](https://onlinelibrary.wiley.com/doi/10.1002/acp.4141)
- Misconceptions: [Whole Number Bias & fraction misconceptions (OISE, Robertson Program)](https://www.oise.utoronto.ca/robertson/blog/whole-number-bias-and-3-misconceptions-about-fractions-junior-math-2022-05-26); [Inhibiting whole-number bias — ERP study (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7064278/); [Error patterns in ordering fractions, at-risk Grade 4 (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5018237/); [Systematic review of Grades 3-6 misconceptions (~78 catalogued)](https://www.academia.edu/144298990/Common_Mathematical_Misconceptions_in_Grades_3_6_A_Systematic_Review_of_Number_Structure_Operations_Fractions_Decimals_and_Problem_Solving)
- Key works referenced from established literature (training knowledge, not re-fetched this session): Siegler et al. (2012), "Early Predictors of High School Mathematics Achievement," *Psychological Science* (fractions/division → algebra); Siegler, integrated theory of numerical development; Dehaene, *The Number Sense* (ANS); Bjork, "desirable difficulties"; Bloom (1984), "The 2 Sigma Problem" (mastery learning); Sweller (worked-example effect / cognitive load); Hattie & Timperley (2007), "The Power of Feedback"; Ashcraft & Kirk (math anxiety & working memory); Uttal / Sarama & Clements (manipulatives); What Works Clearinghouse practice guides on early math and fractions.
