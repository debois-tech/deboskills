/** "Talk to us" buttons call this to open the popup form; the popup (mounted once in the site layout) listens for it. */
export const TALK_EVENT = "debo:talk";
export const openTalk = () => window.dispatchEvent(new Event(TALK_EVENT));
