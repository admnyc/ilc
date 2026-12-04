// Run Piper locally so only the voice assets are downloaded.
const model = 'en_US-ryan-medium';
const libraryUrl = 'https://esm.sh/@mintplex-labs/piper-tts-web@1.0.5?deps=onnxruntime-web@1.18.0';

self.onmessage = async ({ data }) => {
  try {
    const { predict } = await import(libraryUrl);
    const audio = await predict({ text: data.text, voiceId: model }, ({ loaded, total }) => {
      if (total > 0) self.postMessage({ progress: Math.round(100 * loaded / total) });
    });
    self.postMessage({ audio });
  } catch (error) {
    self.postMessage({ error: error.message || 'The Ryan voice could not load.' });
  }
};
