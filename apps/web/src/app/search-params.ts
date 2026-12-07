import { audiences, goals } from "@repo/catalog";
import {
  type inferParserType,
  parseAsArrayOf,
  parseAsString,
  parseAsStringLiteral,
  type UrlKeys,
} from "nuqs/server";
import { sorts } from "@/lib/directory";

// The home page keeps its search, filters and sort in the URL, so a filtered
// list can be shared. Values it doesn't know read as the default, and defaults
// stay out of the URL.
export const directoryParsers = {
  query: parseAsString.withDefault(""),
  goal: parseAsStringLiteral(goals),
  audience: parseAsArrayOf(parseAsStringLiteral(audiences)).withDefault([]),
  sort: parseAsStringLiteral(sorts).withDefault("installs"),
};

export const directoryUrlKeys: UrlKeys<typeof directoryParsers> = {
  query: "q",
  audience: "for",
};

export type DirectoryState = inferParserType<typeof directoryParsers>;
