import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

/** The scales described at the top of src/app/globals.css. */
const SPACE = "0 px 1 2 3 4 6 8 12 16 20 auto";
const SIZE = "0 1/4 2 4 5 6 8 10 12 16 20 full auto";

const RULES: [scale: string, pattern: RegExp][] = [
  [SPACE, /^-?(?:[pm][xytrbl]?|gap(?:-[xy])?|space-[xy])-(.+)$/],
  [SIZE, /^(?:size|h)-(.+)$/],
  ["control card panel t-panel full", /^rounded-?(.*)$/],
  ["sans normal semibold", /^font-(.+)$/],
  ["overlay", /^shadow-(.+)$/],
  ["0 20 50 100", /^opacity-(.+)$/],
  // Defaults that the theme switches off, so they would silently do nothing.
  ["", /^text-(xs|sm|base|lg|\dxl|xl|\[.+)$/],
  ["", /^(?:leading|tracking)-(.+)$/],
];

/** Fixed heights that belong to one place, not to a scale. */
const EXCEPTIONS = new Set(["h-dvh", "h-14", "h-48"]);

test("components only use the design scales", () => {
  const problems = globSync("src/**/*.tsx").flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(/["'`]([^"'`]*)["'`]/g)]
      .flatMap(([, text]) => text.split(/\s+/))
      .map((name) => name.slice(name.lastIndexOf(":") + 1))
      .filter((name) => !EXCEPTIONS.has(name))
      .filter((name) =>
        RULES.some(([scale, pattern]) => {
          const value = name.match(pattern)?.[1];
          return value !== undefined && !scale.split(" ").includes(value);
        }),
      )
      .map((name) => `${file}: ${name}`),
  );
  expect(problems).toEqual([]);
});
