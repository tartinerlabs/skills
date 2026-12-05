import { localDev, vercelOidc } from "eve/channels/auth";
import { eveChannel } from "eve/channels/eve";

const local = localDev();

// Vercel OIDC admits the project's own callers and `eve remote connect`;
// everyone else gets a 401. Only a local dev server may stub tools, which the
// evals need to stand in for drawing and publishing.
export default eveChannel({
  auth: [
    vercelOidc(),
    async (request) => {
      const caller = await local(request);
      return caller ? { ...caller, allowToolStubs: true } : null;
    },
  ],
});
