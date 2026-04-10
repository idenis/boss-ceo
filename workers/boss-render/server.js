const express = require("express");
const cors = require("cors");
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
app.use(cors());
app.use(express.json({ limit: "50mb" }));

const PIPER = "/opt/piper/piper/piper";
const VOICE = "/opt/piper/en_US-lessac-medium.onnx";
const OUTPUT_DIR = "/tmp/boss-renders";
const R2_WORKER = "https://boss-media.cendien.workers.dev";

if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

app.get("/health", (req, res) => {
  const os = require("os");
  res.json({ status: "ok", server: "boss-render", hostname: os.hostname(), cpu: os.cpus().length, mem: Math.round(os.totalmem() / 1e9) + "GB", piper: fs.existsSync(PIPER), ffmpeg: true });
});

app.post("/tts", (req, res) => {
  const { text, id } = req.body;
  if (!text) return res.status(400).json({ error: "text required" });
  const fileId = id || crypto.randomBytes(8).toString("hex");
  const outFile = path.join(OUTPUT_DIR, fileId + ".wav");
  try {
    const inputFile = path.join(OUTPUT_DIR, fileId + "-input.txt");
    fs.writeFileSync(inputFile, text);
    execSync(`${PIPER} --model ${VOICE} --output_file ${outFile} < ${inputFile}`, { timeout: 30000 });
    fs.unlinkSync(inputFile);
    res.json({ ok: true, id: fileId, file: outFile, size: fs.statSync(outFile).size });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

function sanitize(t) {
  // Remove special chars that break FFmpeg drawtext
  return (t || "").replace(/[':;\\]/g, "").replace(/"/g, "").replace(/\n/g, " ").trim().substring(0, 60);
}

app.post("/render", async (req, res) => {
  const { composition, id } = req.body;
  if (!composition || !composition.scenes) return res.status(400).json({ error: "composition required" });
  const videoId = id || crypto.randomBytes(8).toString("hex");
  const workDir = path.join(OUTPUT_DIR, videoId);
  fs.mkdirSync(workDir, { recursive: true });

  try {
    // 1. Generate TTS narration
    const narration = composition.narrationScript || composition.scenes.map(s =>
      (s.content && (s.content.heading || s.content.subheading)) || ""
    ).filter(Boolean).join(". ");

    const narrationFile = path.join(workDir, "narration.wav");
    const inputFile = path.join(workDir, "narration.txt");
    fs.writeFileSync(inputFile, narration);
    execSync(`${PIPER} --model ${VOICE} --output_file ${narrationFile} < ${inputFile}`, { timeout: 120000 });
    console.log("TTS done:", fs.statSync(narrationFile).size, "bytes");

    // 2. Create scene videos
    const sceneFiles = [];
    for (let i = 0; i < composition.scenes.length; i++) {
      const scene = composition.scenes[i];
      const heading = sanitize(scene.content && scene.content.heading);
      const duration = scene.duration || 10;
      const sceneFile = path.join(workDir, `scene_${i}.mp4`);

      // Build FFmpeg command — simple colored background + centered text
      let vf = "";
      if (heading) {
        // Escape spaces for drawtext
        const escaped = heading.split(" ").join("\\ ");
        vf = ` -vf "drawtext=text='${escaped}':fontcolor=white:fontsize=48:x=(w-text_w)/2:y=(h-text_h)/2:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"`;
      }

      const cmd = `ffmpeg -y -f lavfi -i color=c=0x1a1a2e:s=1280x720:d=${duration}${vf} -c:v libx264 -preset ultrafast -pix_fmt yuv420p ${sceneFile}`;
      execSync(cmd, { timeout: 30000, stdio: "pipe" });
      sceneFiles.push(sceneFile);
      console.log(`Scene ${i + 1}/${composition.scenes.length}: ${heading}`);
    }

    // 3. Concatenate all scenes
    const listContent = sceneFiles.map(f => `file '${f}'`).join("\n");
    const listFile = path.join(workDir, "scenes.txt");
    fs.writeFileSync(listFile, listContent);
    const concatFile = path.join(workDir, "concat.mp4");
    execSync(`ffmpeg -y -f concat -safe 0 -i ${listFile} -c copy ${concatFile}`, { timeout: 60000, stdio: "pipe" });
    console.log("Concatenated all scenes");

    // 4. Combine video + narration audio
    const finalFile = path.join(workDir, "final.mp4");
    execSync(`ffmpeg -y -i ${concatFile} -i ${narrationFile} -c:v copy -c:a aac -shortest ${finalFile}`, { timeout: 60000, stdio: "pipe" });
    const finalSize = fs.statSync(finalFile).size;
    console.log("Final video:", finalSize, "bytes");

    // 5. Upload to Cloudflare R2
    const r2Key = `videos/${videoId}.mp4`;
    const fileBuffer = fs.readFileSync(finalFile);
    const r2Res = await fetch(`${R2_WORKER}/upload?filename=${encodeURIComponent(r2Key)}&type=video&title=${encodeURIComponent(composition.title || "BOSS Video")}&public=true`, {
      method: "POST",
      headers: { "Content-Type": "video/mp4" },
      body: fileBuffer,
    });
    const r2Data = await r2Res.json();

    // Cleanup temp files
    fs.rmSync(workDir, { recursive: true, force: true });

    res.json({
      ok: true,
      id: videoId,
      size: finalSize,
      duration: composition.totalDuration || composition.scenes.reduce((a, s) => a + (s.duration || 10), 0),
      r2: r2Data,
      videoUrl: `${R2_WORKER}/file/${r2Key}`,
    });
  } catch (e) {
    console.error("Render error:", e.message);
    res.status(500).json({ error: e.message });
  }
});

app.get("/download/:file", (req, res) => {
  const filePath = path.join(OUTPUT_DIR, req.params.file);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: "not found" });
  res.sendFile(filePath);
});

app.listen(4000, "0.0.0.0", () => console.log("BOSS Render Server running on :4000"));
