const repositoryPattern =
  /^(?=.{1,39}\/)[a-z\d]+(?:-[a-z\d]+)*\/[a-z\d_.-]{1,100}$/i

export function parseRepository(input: string): string | null {
  const repository = input
    .trim()
    .replace(/^https:\/\/github\.com\//i, "")
    .replace(/\/$/, "")
    .replace(/\.git$/i, "")
  if (!repositoryPattern.test(repository) || /\/\.{1,2}$/.test(repository))
    return null
  return repository
}

export function positiveInteger(
  input: string | null,
  max = Number.MAX_SAFE_INTEGER
) {
  if (!input || !/^[1-9]\d*$/.test(input)) return null
  const value = Number(input)
  return value <= max ? value : null
}
