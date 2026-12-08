import type { Claim, Kind } from '../types'

const ALSO: Record<Kind, string> = {
  simulators: 'which you are also using',
  designs: 'which you are also working on',
  xcode: 'which you are also driving',
}

/** The message the holding session's model reads when this session picks up a Claude Design project or the Xcode app it holds. */
export const holderNote = (me: Claim, kind: Kind, name: string) =>
  `resource-watch: the ${me.project} session (${me.session}) has started using ${name}, ${ALSO[kind]}. ` +
  `If you are in the middle of something on it, reply to this message to ask it to wait; otherwise no reply is needed.`

/** The note this session's model reads when another session also holds the Claude Design project or Xcode app it just used. */
export const selfNote = (name: string, holders: string[]) =>
  `resource-watch: ${name} is also in use by ${holders.join(' and ')}, which has been told you are using it. ` +
  `If a reply asks you to wait, wait for its next message.`

/** The message the holding session's model reads when this session wants a simulator it holds. */
export const askNote = (me: Claim, name: string) =>
  `resource-watch: the ${me.project} session (${me.session}) wants to use ${name}, which you are using, and is waiting for your reply. ` +
  `Reply to this message to say whether it can go ahead now or should wait; resource-watch tells it when you are done.`

/** The refusal this session's model reads in place of a call on a simulator another session holds. */
export const waitNote = (name: string, holders: string[]) =>
  `resource-watch: ${name} is in use by ${holders.join(' and ')}, which has been asked whether you can use it. ` +
  `Wait for its reply before calling again: if it says go ahead, repeat the call and it will run; if it asks you to wait, wait for its next message or the note that it is done. ` +
  `Do not switch to another simulator or create one; ask your user if you cannot wait.`

/** The message a waiting session's model reads once the holder is done with its simulators. */
export const doneNote = (me: Claim, names: string[]) =>
  `resource-watch: the ${me.project} session (${me.session}) is done with ${names.join(', ')}, so you can use it now.`
