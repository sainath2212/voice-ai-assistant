# Quick Setup Guide

Get your Voice AI Assistant running in 5 minutes!

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up OpenAI API Key
```bash
cp env.example .env.local
```

Edit `.env.local` and add your OpenAI API key:
```env
OPENAI_API_KEY=sk-your-openai-api-key-here
```

**Get your API key from**: https://platform.openai.com/api-keys

### 3. Start Development Server
```bash
npm run dev
```

### 4. Open in Browser
Navigate to: http://localhost:3000

## 🎯 How to Use

1. **Press and hold** the microphone button
2. **Speak** your message clearly
3. **Release** to send to AI
4. **Listen** to the AI's voice response
5. **Use controls** to manage audio playback

## 🔧 Current Status

### ✅ Working Features
- Audio recording with push-to-talk
- Mock speech-to-text (simulates transcription)
- Real OpenAI API integration
- Mock text-to-speech (generates audio)
- Audio playback with full controls
- Conversation history
- PWA capabilities

### 🔄 Development Mode
The app currently uses **mock implementations** for:
- **Whisper STT**: Simulates transcription with random phrases
- **Piper TTS**: Generates sine wave audio

For **production use**, download real models:
- Whisper models: https://github.com/ggerganov/whisper.cpp/releases
- Piper models: https://huggingface.co/rhasspy/piper-voices

## 🐛 Troubleshooting

### Common Issues

**"Worker error: window is not defined"**
- ✅ **Fixed**: Web Workers now use mock implementations
- Clear browser cache if you see this error

**"OpenAI API key not configured"**
- Check your `.env.local` file
- Verify the API key is correct
- Ensure the file is in the project root

**"Microphone access denied"**
- Allow microphone permissions in browser
- Check browser settings
- Try refreshing the page

**"Audio not playing"**
- Check browser audio permissions
- Try a different browser (Chrome recommended)
- Check system volume

## 📱 Browser Support

- ✅ **Chrome/Chromium** (recommended)
- ✅ **Firefox**
- ✅ **Safari**
- ✅ **Edge**

## 🚀 Next Steps

1. **Test the basic functionality**
2. **Add your OpenAI API key**
3. **Try recording and playing back**
4. **Check the conversation history**
5. **Explore the audio controls**

## 📞 Need Help?

- Check the [main README](README.md) for detailed documentation
- Look at the [troubleshooting section](README.md#troubleshooting)
- Create an issue if you need support

---

**Enjoy your Voice AI Assistant! 🎉** 