# Troubleshooting Guide

## 🚨 Common Issues & Solutions

### **1. OpenAI API Error 429 (Rate Limit)**

**Problem**: "AI API error: 429" or "Rate limit exceeded"

**Solutions**:
- **Wait and retry**: Rate limits reset every minute
- **Check your usage**: Visit [OpenAI Usage Dashboard](https://platform.openai.com/usage)
- **Upgrade plan**: Consider upgrading your OpenAI plan
- **Reduce requests**: Wait between voice messages

**Quick Fix**:
```bash
# Wait 60 seconds, then try again
# The app will show fallback responses during rate limits
```

### **2. OpenAI API Key Not Configured**

**Problem**: "OpenAI API key not configured"

**Solution**:
1. Create `.env.local` file in project root:
```bash
cp env.example .env.local
```

2. Add your OpenAI API key:
```env
OPENAI_API_KEY=sk-your-actual-api-key-here
```

3. Get your API key from: https://platform.openai.com/api-keys

4. Restart the development server:
```bash
npm run dev
```

### **3. Microphone Access Denied**

**Problem**: "Microphone access denied" or no audio recording

**Solutions**:
- **Allow microphone**: Click "Allow" when browser asks for microphone access
- **Check browser settings**: Go to browser settings → Privacy → Microphone
- **Try different browser**: Chrome/Chromium works best
- **Check system permissions**: Ensure microphone is enabled in OS settings

### **4. Audio Not Playing**

**Problem**: No audio playback or controls not working

**Solutions**:
- **Check system volume**: Ensure your device volume is up
- **Allow audio**: Check browser audio permissions
- **Try different browser**: Chrome/Chromium recommended
- **Check audio drivers**: Update audio drivers if needed

### **5. Web Worker Errors**

**Problem**: "Worker error: window is not defined"

**Solutions**:
- **Clear browser cache**: Hard refresh (Ctrl+F5 or Cmd+Shift+R)
- **Check browser console**: Look for specific error messages
- **Try different browser**: Chrome/Chromium works best
- **Disable extensions**: Some browser extensions can interfere

### **6. Pipeline Failures**

**Problem**: All pipeline steps showing "Failed"

**Solutions**:
- **Check internet connection**: Ensure stable internet
- **Verify API key**: Make sure OpenAI API key is correct
- **Check billing**: Ensure OpenAI account has credits
- **Try again**: Pipeline has retry logic built-in

### **7. Performance Issues**

**Problem**: Slow response times or lag

**Solutions**:
- **Close other tabs**: Free up browser resources
- **Check internet speed**: Ensure stable connection
- **Restart browser**: Clear memory and cache
- **Update browser**: Use latest version

## 🔧 Debug Mode

Enable detailed logging:

```javascript
// In browser console (F12)
localStorage.setItem('debug', 'true');
```

Then refresh the page to see detailed logs.

## 📊 Performance Tips

### **For Better Performance**:

1. **Use Chrome/Chromium**: Best Web Audio API support
2. **Close other tabs**: Free up memory
3. **Stable internet**: For OpenAI API calls
4. **Good microphone**: Clear audio input
5. **Quiet environment**: Reduce background noise

### **For Development**:

1. **Mock responses**: App works without OpenAI API key
2. **Test recording**: Try short audio clips first
3. **Check console**: Monitor for errors
4. **Clear cache**: If experiencing issues

## 🆘 Still Having Issues?

### **Check These First**:

1. **Browser Console** (F12): Look for error messages
2. **Network Tab**: Check API calls and responses
3. **Environment Variables**: Verify `.env.local` file
4. **API Key**: Test your OpenAI API key separately

### **Common Error Messages**:

| Error | Meaning | Solution |
|-------|---------|----------|
| `429` | Rate limit exceeded | Wait 60 seconds, try again |
| `401` | Invalid API key | Check your OpenAI API key |
| `402` | Billing issue | Add credits to OpenAI account |
| `503` | Network error | Check internet connection |

### **Get Help**:

1. **Check this guide**: Look for your specific error
2. **Browser console**: Copy error messages
3. **Environment**: Note your browser and OS
4. **Steps to reproduce**: What you were doing when it failed

## 🎯 Quick Test

To test if everything is working:

1. **Open browser console** (F12)
2. **Try recording**: Press and hold microphone button
3. **Check for errors**: Look for red error messages
4. **Verify API key**: Should see "OpenAI API key configured" message

If you see errors, follow the specific solutions above.

---

**Need more help?** Check the [main README](README.md) for detailed documentation. 