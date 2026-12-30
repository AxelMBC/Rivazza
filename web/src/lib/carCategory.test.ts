import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { CarTraits } from "@rivazza/protocol";

import { carCategory, type CarCategory } from "./carCategory";

// Class and tags as the installed cars' ui_car.json files write them.
const INSTALLED: [car: string, traits: CarTraits, category: CarCategory][] = [
  [
    "bmw_m4_gt3_acc",
    { class: "race", tags: ["rwd", "race", "sequential", "gt", "germany"] },
    "GT3",
  ],
  [
    "trr_porsche_992_gt3r",
    { class: "GT3", tags: ["GT3", "GTD", "Germany", "ELMS", "ALMS", "IMSA"] },
    "GT3",
  ],
  [
    "cky_porsche911_gt3rs_23_weissach",
    {
      class: "track",
      tags: ["#Supercars", "rwd", "semiautomatic", "trackday", "992 GT3 RS"],
    },
    "Other",
  ],
  [
    "ks_mclaren_f1_gtr",
    {
      class: "race",
      tags: ["#Vintage GT", "rwd", "race", "manual", "gt", "vintage"],
    },
    "Race",
  ],
  [
    "ferrari_sf25",
    {
      class: "race",
      tags: ["Formula 1", "Grand Prix", "2025", "Ferrari", "Charles Leclerc"],
    },
    "Formula",
  ],
  [
    "ac_friends_ferrari_499p_lmh",
    {
      class: "LMH",
      tags: ["#LMP2", "rwd", "race", "sequential", "gt", "lmp2", "LMDh"],
    },
    "Prototype",
  ],
  [
    "ks_mazda_787b",
    {
      class: "race",
      tags: ["#Proto C", "rwd", "rotary", "race", "prototype C", "vintage"],
    },
    "Prototype",
  ],
  [
    "bmw_m3_gt2",
    {
      class: "race",
      tags: ["#GTE-GT3", "rwd", "race", "sequential", "gt", "gt2", "germany"],
    },
    "Race",
  ],
  [
    "mclaren_mp412c",
    {
      class: "street",
      tags: ["#Supercars", "rwd", "semiautomatic", "turbo", "street"],
    },
    "Street",
  ],
];

describe("carCategory", () => {
  for (const [car, traits, category] of INSTALLED)
    test(`${car} is ${category}`, () => {
      assert.equal(carCategory(car, traits), category);
    });

  test("each source is enough for GT3 on its own", () => {
    assert.equal(carCategory("trr_mclaren-GT3", null), "GT3");
    assert.equal(carCategory("z06", { class: "race", tags: ["GT3"] }), "GT3");
    assert.equal(carCategory("296", { class: "GT3 Racer", tags: [] }), "GT3");
  });

  test("without class and tags only the folder name of a GT3 says its category", () => {
    assert.equal(carCategory("mercedes_sls_gt3", null), "GT3");
    assert.equal(carCategory("ferrari_sf25", null), "Other");
    assert.equal(carCategory("ks_mclaren_f1_gtr", null), "Other");
  });
});
