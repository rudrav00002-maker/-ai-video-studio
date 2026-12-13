
const promptInput = document.getElementById("prompt");
const generateBtn = document.getElementById("generateBtn");
const message = document.getElementById("message");
const progressArea = document.getElementById("progressArea");
const progressBar = document.getElementById("progressBar");
const progressPercent = document.getElementById("progressPercent");
const progressText = document.getElementById("progressText");
const videoPlayer = document.getElementById("videoPlayer");
const downloadBtn = document.getElementById("downloadBtn");
const placeholder = document.getElementById("placeholder");

let progressTimer = null;
let progress = 0;

promptInput.addEventListener("input", () => {
  document.getElementById("count").textContent =
    `${promptInput.value.length}/2000`;
});

function showMessage(text, type) {
  message.textContent = text;
  message.className = type;
}

function startProgress() {
  progress = 0;
  progressArea.hidden = false;
  progressBar.style.width = "0%";
  progressPercent.textContent = "0%";
  progressText.textContent = "Creating your video...";

  clearInterval(progressTimer);

  // This is an estimated UI indicator, not actual provider progress.
  progressTimer = setInterval(() => {
    if (progress < 90) {
      progress += Math.max(1, Math.floor((90 - progress) * 0.08));
      progressBar.style.width = progress + "%";
      progressPercent.textContent = progress + "%";
    }
  }, 900);
}

function stopProgress() {
  clearInterval(progressTimer);
  progress = 100;
  progressBar.style.width = "100%";
  progressPercent.textContent = "100%";
  progressText.textContent = "Video ready!";
}

async function generateVideo() {
  const prompt = promptInput.value.trim();
  const aspectRatio = document.getElementById("ratio").value;
  const duration = document.getElementById("duration").value;

  if (!prompt) {
    showMessage("Please enter a video description first.", "error");
    promptInput.focus();
    return;
  }

  generateBtn.disabled = true;
  generateBtn.textContent = "Generating...";
  videoPlayer.hidden = true;
  downloadBtn.hidden = true;
  placeholder.hidden = false;
  showMessage("", "");
  startProgress();

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        prompt,
        aspect_ratio: aspectRatio,
        duration
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Video generation failed.");
    }

    if (!data.video_url) {
      throw new Error("The API did not return a video URL.");
    }

    stopProgress();

    videoPlayer.src = data.video_url;
    videoPlayer.hidden = false;
    placeholder.hidden = true;

    downloadBtn.href = data.video_url;
    downloadBtn.hidden = false;

    if (data.demo) {
      showMessage(
        "Demo video loaded. Connect a real video API to generate your own videos.",
        "success"
      );
    } else {
      showMessage("Your video has been generated successfully!", "success");
    }

  } catch (error) {
    clearInterval(progressTimer);
    progressArea.hidden = true;

    showMessage(error.message, "error");

  } finally {
    generateBtn.disabled = false;
    generateBtn.textContent = "✦ Generate Video";
  }
}
