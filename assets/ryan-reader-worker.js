// Run Piper locally so only the voice assets are downloaded.
const model = 'en_US-ryan-medium';
const libraryUrl = 'https://esm.sh/@mintplex-labs/piper-tts-web@1.0.5?deps=onnxruntime-web@1.18.0';

// Piper's US phonemizer treats "ay" as "eye"; "eigh" gives the letter name.
function letterNames(text) {
  return text
    .replace(/\bay\b/gi, 'eigh')
    .replace(/(\b(?:point|vertex|angle|option|choice|part|variable|set|matrix|event)\s+)A\b/gi,
      (match, label) => match.endsWith('A') ? label + 'eigh' : match)
    .replace(/\bA(?=\s*(?:[=+×÷*/<>≤≥−]|(?:equals|plus|minus|times|divided|squared|cubed)\b))/g, 'eigh');
}

self.onmessage = async ({ data }) => {
  try {
    const { predict } = await import(libraryUrl);
    const audio = await predict({ text: letterNames(data.text), voiceId: model }, ({ loaded, total }) => {
      if (total > 0) self.postMessage({ progress: Math.round(100 * loaded / total) });
    });
    self.postMessage({ audio });
  } catch (error) {
    self.postMessage({ error: error.message || 'The Ryan voice could not load.' });
  }
};
