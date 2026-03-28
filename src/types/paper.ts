export interface Paper {
  paperId: string;
  title: string;
  abstract: string;
  year: number;
  authors: { name: string }[];
  citationCount: number;
  fieldsOfStudy: string[];
  venue: string;
}
