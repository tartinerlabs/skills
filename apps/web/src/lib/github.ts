// Reads this repository from the GitHub REST API, as app/api/metrics does for
// the stars and latest release. A failed request logs a warning and gives
// null, never an error.

const repository = "tartinerlabs/skills";
const timeout = 5000;

export async function github(path: string, token: string): Promise<unknown> {
  const response = await fetch(
    `https://api.github.com/repos/${repository}${path}`,
    {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(timeout),
    },
  );
  if (!response.ok) {
    console.warn(`GitHub ${path || "/"}: HTTP ${response.status}`);
    return null;
  }
  return response.json();
}
