/** Patterns shared by the rule-based parser and the resume check. */
export const SCHOOL =
  /\b(university|institute|college|school|academy|vidyalaya|polytechnic|iiit|iit|nit|bits)\b/i;
export const DEGREE =
  /\b(b\.? ?tech|m\.? ?tech|b\.? ?e|m\.? ?e|b\.? ?sc|m\.? ?sc|b\.? ?com|m\.? ?com|b\.? ?a|m\.? ?a|bca|mca|bba|mba|ph\.? ?d|bachelor\S*|master\S*|diploma|associate|class (?:x|xii|10|12)|(?:10|12)th|higher secondary|senior secondary|secondary|matriculation|intermediate)(?![\p{L}])/iu;
