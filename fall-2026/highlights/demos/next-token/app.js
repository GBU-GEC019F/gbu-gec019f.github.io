const examples = {
  normal: {
    prompt: "An apple a day keeps the doctor ",
    note: "A familiar phrase often produces one dominant continuation.",
    candidates: [
      { token: "away", weight: 0.78 },
      { token: "out", weight: 0.08 },
      { token: "healthy", weight: 0.06 },
      { token: "happy", weight: 0.04 },
      { token: ".", weight: 0.04 }
    ]
  },
  ambiguous: {
    prompt: "this is a ",
    note: "The short context supports many plausible continuations, so uncertainty is higher.",
    candidates: [
      { token: "test", weight: 0.25 },
      { token: "good", weight: 0.22 },
      { token: "new", weight: 0.20 },
      { token: "very", weight: 0.18 },
      { token: "simple", weight: 0.15 }
    ]
  }
};

const promptInput = document.querySelector("#prompt");
const predictionInput = document.querySelector("#prediction");
const revealButton = document.querySelector("#reveal");
const results = document.querySelector("#results");
const chart = document.querySelector("#chart");
const temperature = document.querySelector("#temperature");
const temperatureValue = document.querySelector("#temperature-value");
const contextPreview = document.querySelector("#context-preview");
const selectedToken = document.querySelector("#selected-token");
const sampleButton = document.querySelector("#sample");
const feedback = document.querySelector("#prediction-feedback");
const modeNote = document.querySelector("#mode-note");
const exampleButtons = [...document.querySelectorAll(".example-button")];

let activeExample = "normal";
let probabilities = [];

function selectExample(name) {
  activeExample = name;
  promptInput.value = examples[name].prompt;
  modeNote.textContent = examples[name].note;
  predictionInput.value = "";
  results.classList.add("hidden");
  temperature.value = "1";
  temperatureValue.value = "1.0";
  exampleButtons.forEach(button => {
    button.classList.toggle("active", button.dataset.example === name);
  });
}

function temperatureAdjust(items, value) {
  const powered = items.map(item => ({
    token: item.token,
    score: Math.pow(item.weight, 1 / value)
  }));
  const total = powered.reduce((sum, item) => sum + item.score, 0);
  return powered
    .map(item => ({ token: item.token, probability: item.score / total }))
    .sort((a, b) => b.probability - a.probability);
}

function renderChart() {
  const value = Number(temperature.value);
  temperatureValue.value = value.toFixed(1);
  probabilities = temperatureAdjust(examples[activeExample].candidates, value);
  chart.replaceChildren();

  probabilities.forEach(item => {
    const row = document.createElement("div");
    row.className = "bar-row";

    const label = document.createElement("span");
    label.className = "token-label";
    label.textContent = item.token === "." ? '"."' : `“${item.token}”`;

    const track = document.createElement("div");
    track.className = "bar-track";
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${item.probability * 100}%`;
    track.append(fill);

    const percent = document.createElement("span");
    percent.className = "probability";
    percent.textContent = `${(item.probability * 100).toFixed(1)}%`;

    row.append(label, track, percent);
    chart.append(row);
  });
}

function sampleToken() {
  let draw = Math.random();
  let choice = probabilities.at(-1);
  for (const item of probabilities) {
    draw -= item.probability;
    if (draw <= 0) {
      choice = item;
      break;
    }
  }
  contextPreview.textContent = promptInput.value;
  selectedToken.textContent = choice.token;
}

function reveal() {
  renderChart();
  results.classList.remove("hidden");
  const prediction = predictionInput.value.trim();
  feedback.textContent = prediction
    ? `You predicted “${prediction}”. Compare it with the simulated candidates below.`
    : "No prediction was entered; inspect the simulated candidates below.";
  contextPreview.textContent = promptInput.value;
  selectedToken.textContent = probabilities[0].token;
  results.scrollIntoView({ behavior: "smooth", block: "start" });
}

exampleButtons.forEach(button => {
  button.addEventListener("click", () => selectExample(button.dataset.example));
});
revealButton.addEventListener("click", reveal);
temperature.addEventListener("input", () => {
  renderChart();
  selectedToken.textContent = probabilities[0].token;
});
sampleButton.addEventListener("click", sampleToken);

promptInput.addEventListener("input", () => {
  modeNote.textContent = "The candidate distribution remains a simulation for the selected example; custom text is not analyzed by a live model.";
});
