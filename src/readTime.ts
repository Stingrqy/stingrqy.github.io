/* Minutes to read a project page at 200 words a minute. Code and HTML don't count. */
export function readTime(markdown = "") {
  const words = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\]\([^)]*\)/g, "]")
    .match(/[\p{L}\p{N}][^\s|]*/gu);
  return `${Math.max(1, Math.round((words?.length ?? 0) / 200))} min read`;
}
