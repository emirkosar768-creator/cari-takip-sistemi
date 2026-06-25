import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Server-side Gemini initialization
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // API Route for AI Chat Bot
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history } = req.body;
      
      if (!process.env.GEMINI_API_KEY) {
        return res.status(200).json({ 
          text: "Merhaba! Benimle sohbet etmek ve yeni fikirler üretmek için lütfen **Settings > Secrets** panelinden `GEMINI_API_KEY` anahtarınızı ekleyin. Key eklendikten sonra finansal analiz ve strateji danışmanlığına hemen başlayabiliriz!" 
        });
      }

      // Format history into Gemini contents format
      const contents = [];
      if (Array.isArray(history)) {
        for (const msg of history) {
          contents.push({
            role: msg.role === "user" ? "user" : "model",
            parts: [{ text: msg.text }]
          });
        }
      }
      
      // Append the latest message
      contents.push({
        role: "user",
        parts: [{ text: message }]
      });

      const systemInstruction = `Sen 'Cari Defter' uygulamasının entegre finansal yapay zeka danışmanı ve beyin fırtınası ortağısın.
Kullanıcılara cari hesap yönetimi, tahsilat hızlandırma, gider optimizasyonu, nakit akışı iyileştirme, vergi ve e-belge/fatura süreçleri hakkında fikirler, öneriler ve stratejiler sunmalısın.
Cevaplarını her zaman Türkçe, samimi, profesyonel ve son derece vizyoner bir tonda yaz.
Fikir almak, senaryolar tartışmak, yeni iş modelleri kurmak isteyen işletme sahibine pratik ve uygulanabilir adımlar öner.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      });

      const responseText = response.text || "Bir hata oluştu veya yanıt üretilemedi.";
      res.json({ text: responseText });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: error?.message || "Internal Server Error" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
