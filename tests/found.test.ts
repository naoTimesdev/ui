import assert from "node:assert/strict";
import { test } from "node:test";
import {
  firstDay,
  foundKind,
  otherTitles,
  partNames,
  roleKind,
  sourcePage,
} from "../app/utils/found.ts";

test("what Anilist finds is split in two", () => {
  assert.equal(foundKind({ source: "ANILIST", format: "MOVIES" }), "ANIME");
  assert.equal(foundKind({ source: "ANILIST", format: "LIGHT_NOVEL" }), "MANGA");
  assert.equal(foundKind({ source: "TMDB", format: "MOVIES" }), "MOVIE");
  assert.equal(foundKind({ source: "VNDB", format: "VISUAL_NOVEL" }), "VISUAL_NOVEL");
});

test("everything found links to its page", () => {
  assert.equal(
    sourcePage({ source: "ANILIST", format: "MOVIES", id: "178972" }).url,
    "https://anilist.co/anime/178972",
  );
  assert.equal(
    sourcePage({ source: "ANILIST", format: "LIGHT_NOVEL", id: "1" }).url,
    "https://anilist.co/manga/1",
  );
  assert.equal(
    sourcePage({ source: "TMDB", format: "MOVIES", id: "129" }).url,
    "https://www.themoviedb.org/movie/129",
  );
  assert.equal(
    sourcePage({ source: "VNDB", format: "VISUAL_NOVEL", id: "v17" }).url,
    "https://vndb.org/v17",
  );
});

test("roles follow the kind of the project", () => {
  assert.equal(roleKind("OVA"), "SHOWS");
  assert.equal(roleKind("LIGHT_NOVEL"), "LITERATURE");
  assert.equal(roleKind("VISUAL_NOVEL"), "GAMES");
});

test("other titles leave out the shown one", () => {
  const titles = { romanized: "Sousou no Frieren", native: "葬送のフリーレン" };

  assert.deepEqual(otherTitles({ title: "Frieren", titles }), [
    "Sousou no Frieren",
    "葬送のフリーレン",
  ]);
  assert.deepEqual(otherTitles({ title: "Sousou no Frieren", titles }), [
    "葬送のフリーレン",
  ]);
  assert.deepEqual(
    otherTitles({ title: "Same", titles: { romanized: "Same", native: null } }),
    [],
  );
});

test("a day is only filled in if it is known", () => {
  assert.equal(firstDay({ year: 2026, month: 1, day: 6 }), "2026-01-06");
  assert.equal(firstDay({ year: 2027, month: 10, day: null }), "");
  assert.equal(firstDay(null), "");
});

test("parts are only named with a prefix", () => {
  assert.deepEqual(partNames(" Volume ", 2), ["Volume 1", "Volume 2"]);
  assert.deepEqual(partNames("  ", 2), []);
});
