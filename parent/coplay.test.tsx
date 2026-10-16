import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { COPLAY_CARDS, coplayCardFor } from "./coplay";
import CoPlayCards from "./CoPlayCards";
import { REGIONS } from "../rewards/catalog";

/** Ability praise (Mueller & Dweck) — the cards must never use it. */
const ABILITY = /\b(smart|clever|genius|gifted|talented|brilliant|natural|born|so good at)\b/i;
/** Process verbs: the praise names something the child did. */
const PROCESS = /\b(counted|touched|found|grouped|checked|tried|matched|explained|made|used|kept)\b/i;
/** Timers, speed and competition have no place in a home maths chat. */
const PRESSURE =
  /\b(timer|timed|stopwatch|countdown|seconds?|hurry|quick(ly)?|fast(er|est)?|race|racing|win(s|ner|ning)?|lose|beat|score|points?|compete|competition|prize|streak|leaderboard)\b/i;

function allText(card: (typeof COPLAY_CARDS)[string]): string {
  return [card.title, card.talk, card.followUp, card.builds, card.praise].join(" ");
}

describe("co-play cards — content", () => {
  it("every world-map region has a complete card, and no card is orphaned", () => {
    for (const region of REGIONS) {
      const card = coplayCardFor(region.id);
      expect(card, region.id).toBeDefined();
      for (const field of ["title", "talk", "followUp", "builds", "praise"] as const) {
        expect(card![field].trim().length, `${region.id}.${field}`).toBeGreaterThan(field === "title" ? 3 : 20);
      }
    }
    expect(Object.keys(COPLAY_CARDS).sort()).toEqual(REGIONS.map((r) => r.id).sort());
  });

  it("uses process praise: names what the child did, never ability", () => {
    for (const [id, card] of Object.entries(COPLAY_CARDS)) {
      expect(card.praise, id).toMatch(/^You /);
      expect(card.praise, id).toMatch(PROCESS);
      expect(allText(card), id).not.toMatch(ABILITY);
    }
  });

  it("has no timers, speed or competition words", () => {
    for (const [id, card] of Object.entries(COPLAY_CARDS)) expect(allText(card), id).not.toMatch(PRESSURE);
  });

  it("the talk prompt asks the child something and builds is one sentence", () => {
    for (const [id, card] of Object.entries(COPLAY_CARDS)) {
      expect(card.talk, id).toMatch(/\?/);
      expect(card.followUp, id).toMatch(/\?/);
      expect(card.builds.split(/[.!?](\s|$)/).filter((s) => s.trim().length > 1), id).toHaveLength(1);
    }
  });
});

describe("CoPlayCards — rendering", () => {
  it("is a labelled 'Play together' section with one article per region, in map order", () => {
    render(<CoPlayCards />);
    const section = screen.getByRole("region", { name: "Play together" });
    const articles = within(section).getAllByRole("article");
    expect(articles).toHaveLength(REGIONS.length);
    REGIONS.forEach((region, i) => {
      const card = coplayCardFor(region.id)!;
      expect(articles[i]).toHaveAccessibleName(`${region.name}: ${card.title}`);
      expect(within(articles[i]).getByRole("heading", { level: 3 })).toHaveTextContent(region.name);
    });
  });

  it("labels every part of a card in words (icons are decorative)", () => {
    render(<CoPlayCards />);
    const card = screen.getByTestId("coplay-card-place_valley");
    for (const label of ["Talk about it", "Bigger challenge", "What it builds", "Words to say"]) {
      expect(within(card).getByText(label)).toBeInTheDocument();
    }
    expect(within(card).getByText(COPLAY_CARDS.place_valley.praise)).toBeInTheDocument();
    for (const icon of card.querySelectorAll("dt span")) expect(icon).toHaveAttribute("aria-hidden", "true");
  });
});
