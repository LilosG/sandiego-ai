/** Plain copy with [label](/path) links. Used for page data so links live next to the words. */
const LINK = /\[([^\]]+)\]\(((?:\/|https:\/\/)[^)\s]*)\)/g;
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const toHtml = (text: string) => escape(text).replace(LINK, '<a class="link" href="$2">$1</a>');
export const toPlain = (text: string) => text.replace(LINK, '$1');
