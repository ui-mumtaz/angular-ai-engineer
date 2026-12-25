/** Prices and last days, copied from the pricing and deprecations pages of OpenAI on 2026-12-25. Check them again before you trust them. */
export const VOICE_MODELS = {
  transcribe: { model: 'gpt-transcribe', usdPerMinute: 0.0045, retires: undefined },
  speak: { model: 'gpt-realtime-2.1-mini', usdPerMillion: { textIn: 0.6, textOut: 2.4, audioOut: 20 }, retires: undefined },
} as const;

/** Models that many tutorials still use. */
export const RETIRED_ON: Record<string, string> = {
  'tts-1': '2027-01-06', 'tts-1-hd': '2027-01-06', 'gpt-4o-mini-tts': '2027-01-06',
  'whisper-1': '2027-02-26', 'gpt-4o-transcribe': '2027-02-26', 'gpt-4o-mini-transcribe': '2027-02-26',
};

/** For the start of the server or for a test: which of our models stop working soon? */
export const endingSoon = (models: readonly string[], today: Date, days = 90, list = RETIRED_ON) =>
  models.flatMap((m) => (list[m] && Date.parse(list[m]) - today.getTime() < days * 86_400_000 ? [`${m} stops on ${list[m]}`] : []));
