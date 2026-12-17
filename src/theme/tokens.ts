/** Ink color per HTTP method (CSS-variable backed, follows the theme). */
export const METHOD_COLORS: Record<string, string> = {
  GET:     "text-m-get",
  POST:    "text-m-post",
  PUT:     "text-m-put",
  PATCH:   "text-m-patch",
  DELETE:  "text-m-delete",
  HEAD:    "text-m-other",
  OPTIONS: "text-m-other",
  // Protocol badges + tRPC kinds reuse the same inks
  GQL:      "text-m-delete",
  TRPC:     "text-m-post",
  GRPC:     "text-m-put",
  QUERY:    "text-m-get",
  MUTATION: "text-m-patch",
};

/** Pastel pill wash per HTTP method — like the mint GET chip on the cover. */
export const METHOD_BG: Record<string, string> = {
  GET:     "bg-m-get/[0.12]",
  POST:    "bg-m-post/[0.12]",
  PUT:     "bg-m-put/[0.12]",
  PATCH:   "bg-m-patch/[0.13]",
  DELETE:  "bg-m-delete/[0.12]",
  HEAD:    "bg-m-other/[0.12]",
  OPTIONS: "bg-m-other/[0.12]",
  GQL:      "bg-m-delete/[0.12]",
  TRPC:     "bg-m-post/[0.12]",
  GRPC:     "bg-m-put/[0.12]",
  QUERY:    "bg-m-get/[0.12]",
  MUTATION: "bg-m-patch/[0.13]",
};

/** Status-class colors, usable directly in inline styles. */
export const TAG_COLORS: Record<string, string> = {
  "2xx":   "rgb(var(--t-2xx))",
  "3xx":   "rgb(var(--t-3xx))",
  "4xx":   "rgb(var(--t-4xx))",
  "5xx":   "rgb(var(--t-5xx))",
  "error": "rgb(var(--t-err))",
};

export const FILTER_LABELS = ["ALL", "2xx", "3xx", "4xx", "5xx", "ERR"] as const;
