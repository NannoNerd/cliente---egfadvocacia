import type { News } from "./egf-news";

export type NewsSummary = Pick<News, "path" | "listing_title" | "listing_date" | "published">;

export type NewsEditor = {
  path: string;
  title: string;
  date: string;
  summary: string;
  body: string;
  cover: string;
  published: boolean;
  revision: string;
};

export function formatNewsDate(date: string) {
  return date.split("-").reverse().join("/");
}
