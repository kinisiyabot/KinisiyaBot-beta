/* #===================#
   # 𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓 #
   #=====================# */
// KINISIYA CORE IDENTITY
// This file is part of the protected core. Do not edit it by hand.
// Author: KINISIYA
// License: proprietary. All rights reserved.

export const LOGO = "/* #===================#\n   # 𝐊𝐈𝐍𝐈𝐒𝐈𝐘𝐀 𝐁𝐎𝐓 #\n   #=====================# */";

export const CORE = Object.freeze({
  name: 'KINISIYA',
  title: 'KINISIYA BOT',
  version: '2.0.0',
  edition: 'beta',
  signature: '،،',
  author: 'KINISIYA',
  license: 'Proprietary — all rights reserved',
  startedAt: '2026',
});

export const CORE_FILES = Object.freeze(['identity.js', 'persona.js']);

export const CORE_NOTICE = [
  'KINISIYA CORE is integrity-protected.',
  'If any protected file is missing or modified, the bot refuses to start.',
  'Run `npm run core:hash` only when you intentionally change the core.',
].join('\n');
