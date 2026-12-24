export const isChinese = (env = process.env) => /^zh/i.test(env.MACREACH_LANG || env.LC_ALL || env.LC_MESSAGES || env.LANG || "");

export const translator = (env) => (isChinese(env) ? (en, zh) => zh : (en) => en);
