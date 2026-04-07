const STORAGE_KEY = "hfp-working-interview-draft-v1";
const RECORDS_KEY = "hfp-working-interview-records-v1";

const stationCriteria = [
  {
    id: "pace",
    label: "Pace without chaos",
    help: "Moved with purpose without rushing, freezing, or creating extra noise."
  },
  {
    id: "communication",
    label: "Communication",
    help: "Communicated clearly with server, expo, kitchen, and bar teammates."
  },
  {
    id: "pressure",
    label: "Under pressure",
    help: "Stayed usable and steady when corrected, delayed, or redirected."
  },
  {
    id: "station_awareness",
    label: "Station awareness",
    help: "Saw what needed doing next instead of waiting to be managed."
  },
  {
    id: "guest_read",
    label: "Guest / team read",
    help: "Read people correctly and adjusted tone, distance, and timing."
  },
  {
    id: "clean_work",
    label: "Clean work",
    help: "Kept hands, tools, space, and details organized enough for service."
  }
];

const personalityCriteria = [
  {
    id: "coachability",
    label: "Coachability",
    prompt: "Do they adjust quickly when corrected?"
  },
  {
    id: "engagement_effort",
    label: "Engagement / effort",
    prompt: "Are they pulling toward the work?"
  },
  {
    id: "awareness",
    label: "Awareness",
    prompt: "Do they see what needs to happen next?"
  },
  {
    id: "social_intelligence",
    label: "Social intelligence",
    prompt: "Do they read people and the room correctly?"
  },
  {
    id: "hospitality_warmth",
    label: "Hospitality warmth",
    prompt: "Do they feel welcoming without forcing it?"
  },
  {
    id: "composure",
    label: "Composure",
    prompt: "Do they keep a useful tone and posture under pressure?"
  }
];

const form = document.querySelector("#interview-form");
const stationScores = document.querySelector("#station-scores");
const personalityScores = document.querySelector("#personality-scores");
const payloadPreview = document.querySelector("#payload-preview");
const completionScore = document.querySelector("#completion-score");
const stationAverage = document.querySelector("#station-average");
const personalityAverage = document.querySelector("#personality-average");
const overallAverage = document.querySelector("#overall-average");
const localRecordCount = document.querySelector("#local-record-count");
const toast = document.querySelector("#toast");

function createScoreCard(criteria, groupName, descriptionKey) {
  const card = document.createElement("article");
  card.className = "score-card";
  card.innerHTML = `
    <div class="score-title">
      <strong>${criteria.label}</strong>
      <small>1-5</small>
    </div>
    <p class="score-help">${criteria[descriptionKey]}</p>
    <div class="rating-control" role="radiogroup" aria-label="${criteria.label}">
      ${[1, 2, 3, 4, 5].map((score) => `
        <label>
          <input type="radio" name="${groupName}.${criteria.id}" value="${score}">
          <span>${score}</span>
        </label>
      `).join("")}
    </div>
  `;
  return card;
}

function renderScoreCards() {
  stationCriteria.forEach((criteria) => {
    stationScores.appendChild(createScoreCard(criteria, "station", "help"));
  });

  personalityCriteria.forEach((criteria) => {
    personalityScores.appendChild(createScoreCard(criteria, "personality", "prompt"));
  });
}

function getCheckedValues(name) {
  return Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map((input) => input.value);
}

function getRadioScore(name) {
  const input = form.querySelector(`input[name="${name}"]:checked`);
  return input ? Number(input.value) : null;
}

function getRadioValue(name) {
  const input = form.querySelector(`input[name="${name}"]:checked`);
  return input ? input.value : "";
}

function buildScoreObject(criteriaList, groupName) {
  return criteriaList.reduce((scores, criteria) => {
    scores[criteria.id] = getRadioScore(`${groupName}.${criteria.id}`);
    return scores;
  }, {});
}

function averageScore(scoreObject) {
  const values = Object.values(scoreObject).filter((value) => Number.isFinite(value));
  if (!values.length) return null;
  const total = values.reduce((sum, value) => sum + value, 0);
  return Math.round((total / values.length) * 10) / 10;
}

function formatAverage(value) {
  return value ? `${value} / 5 avg` : "No score yet";
}

function buildPayload() {
  const stationScoreMap = buildScoreObject(stationCriteria, "station");
  const personalityScoreMap = buildScoreObject(personalityCriteria, "personality");
  const stationAvg = averageScore(stationScoreMap);
  const personalityAvg = averageScore(personalityScoreMap);
  const scoredAverages = [stationAvg, personalityAvg].filter((value) => Number.isFinite(value));
  const totalAverage = scoredAverages.length
    ? Math.round((scoredAverages.reduce((sum, value) => sum + value, 0) / scoredAverages.length) * 10) / 10
    : null;

  return {
    schemaVersion: "hfp.workingInterview.v1",
    source: "hfp_working_interview_form",
    spineStatus: "standalone_pending_firebase_bridge",
    createdAtLocal: new Date().toISOString(),
    candidate: {
      displayName: document.querySelector("#candidate-name").value.trim(),
      interviewDate: document.querySelector("#interview-date").value,
      targetStations: getCheckedValues("station")
    },
    evaluator: {
      displayName: document.querySelector("#evaluator-name").value.trim(),
      shiftLabel: document.querySelector("#shift-label").value.trim(),
      staffFacing: true
    },
    workingInterview: {
      stationScores: stationScoreMap,
      personalityScores: personalityScoreMap,
      averages: {
        station: stationAvg,
        personality: personalityAvg,
        overall: totalAverage
      },
      quickFlags: getCheckedValues("quickFlag"),
      standouts: getCheckedValues("standout"),
      notes: {
        stoodOut: document.querySelector("#stood-out").value.trim(),
        followUp: document.querySelector("#follow-up").value.trim()
      },
      fullShiftDecision: document.querySelector("#full-shift").value,
      confidence: document.querySelector("#confidence").value,
      recommendation: getRadioValue("recommendation")
    }
  };
}

function calculateCompletion(payload) {
  const requiredValues = [
    payload.candidate.displayName,
    payload.candidate.interviewDate,
    payload.evaluator.displayName,
    payload.evaluator.shiftLabel,
    payload.candidate.targetStations.length,
    payload.workingInterview.averages.station,
    payload.workingInterview.averages.personality,
    payload.workingInterview.notes.stoodOut,
    payload.workingInterview.fullShiftDecision,
    payload.workingInterview.confidence,
    payload.workingInterview.recommendation
  ];
  const complete = requiredValues.filter(Boolean).length;
  return Math.round((complete / requiredValues.length) * 100);
}

function updateView() {
  const payload = buildPayload();
  const completion = calculateCompletion(payload);

  stationAverage.textContent = formatAverage(payload.workingInterview.averages.station);
  personalityAverage.textContent = formatAverage(payload.workingInterview.averages.personality);
  overallAverage.textContent = formatAverage(payload.workingInterview.averages.overall);
  completionScore.textContent = `${completion}% complete`;
  payloadPreview.textContent = JSON.stringify(payload, null, 2);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  updateLocalRecordCount();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.setTimeout(() => toast.classList.remove("visible"), 2200);
}

function applyPayload(payload) {
  document.querySelector("#candidate-name").value = payload.candidate?.displayName || "";
  document.querySelector("#interview-date").value = payload.candidate?.interviewDate || "";
  document.querySelector("#evaluator-name").value = payload.evaluator?.displayName || "";
  document.querySelector("#shift-label").value = payload.evaluator?.shiftLabel || "";
  document.querySelector("#stood-out").value = payload.workingInterview?.notes?.stoodOut || "";
  document.querySelector("#follow-up").value = payload.workingInterview?.notes?.followUp || "";
  document.querySelector("#full-shift").value = payload.workingInterview?.fullShiftDecision || "";
  document.querySelector("#confidence").value = payload.workingInterview?.confidence || "";

  (payload.candidate?.targetStations || []).forEach((value) => {
    const input = form.querySelector(`input[name="station"][value="${value}"]`);
    if (input) input.checked = true;
  });

  Object.entries(payload.workingInterview?.stationScores || {}).forEach(([key, value]) => {
    const input = form.querySelector(`input[name="station.${key}"][value="${value}"]`);
    if (input) input.checked = true;
  });

  Object.entries(payload.workingInterview?.personalityScores || {}).forEach(([key, value]) => {
    const input = form.querySelector(`input[name="personality.${key}"][value="${value}"]`);
    if (input) input.checked = true;
  });

  (payload.workingInterview?.quickFlags || []).forEach((value) => {
    const input = form.querySelector(`input[name="quickFlag"][value="${value}"]`);
    if (input) input.checked = true;
  });

  (payload.workingInterview?.standouts || []).forEach((value) => {
    const input = form.querySelector(`input[name="standout"][value="${value}"]`);
    if (input) input.checked = true;
  });

  const recommendation = payload.workingInterview?.recommendation;
  if (recommendation) {
    const input = form.querySelector(`input[name="recommendation"][value="${recommendation}"]`);
    if (input) input.checked = true;
  }
}

function restoreDraft() {
  const savedDraft = localStorage.getItem(STORAGE_KEY);
  if (!savedDraft) {
    document.querySelector("#interview-date").valueAsDate = new Date();
    return;
  }

  try {
    applyPayload(JSON.parse(savedDraft));
  } catch (error) {
    localStorage.removeItem(STORAGE_KEY);
    document.querySelector("#interview-date").valueAsDate = new Date();
  }
}

function loadLocalRecords() {
  try {
    return JSON.parse(localStorage.getItem(RECORDS_KEY)) || [];
  } catch (error) {
    return [];
  }
}

function saveLocalRecords(records) {
  localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  updateLocalRecordCount();
}

function updateLocalRecordCount() {
  const records = loadLocalRecords();
  const label = records.length === 1 ? "record" : "records";
  localRecordCount.textContent = `${records.length} local ${label} saved on this device.`;
}

function saveLocalRecord() {
  const payload = buildPayload();
  const records = loadLocalRecords();
  const recordId = [
    "wi",
    payload.candidate.displayName || "candidate",
    payload.candidate.interviewDate || new Date().toISOString().slice(0, 10),
    Date.now()
  ].join("-").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  records.push({
    id: recordId,
    savedAtLocal: new Date().toISOString(),
    payload
  });

  saveLocalRecords(records);
  showToast("Local working interview record saved on this device.");
}

async function copyPayload() {
  const payload = JSON.stringify(buildPayload(), null, 2);
  try {
    if (!navigator.clipboard) throw new Error("Clipboard API unavailable");
    await navigator.clipboard.writeText(payload);
    showToast("Working interview JSON copied.");
  } catch (error) {
    const fallback = document.createElement("textarea");
    fallback.value = payload;
    fallback.setAttribute("readonly", "");
    fallback.style.position = "fixed";
    fallback.style.opacity = "0";
    document.body.appendChild(fallback);
    fallback.select();
    document.execCommand("copy");
    document.body.removeChild(fallback);
    showToast("Working interview JSON copied.");
  }
}

function downloadPayload() {
  const payload = buildPayload();
  const candidateSlug = payload.candidate.displayName
    ? payload.candidate.displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
    : "candidate";
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `hfp-working-interview-${candidateSlug}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("JSON download created.");
}

function exportLocalRecords() {
  const records = loadLocalRecords();
  const blob = new Blob([JSON.stringify({
    schemaVersion: "hfp.workingInterview.localRecords.v1",
    exportedAtLocal: new Date().toISOString(),
    records
  }, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `hfp-working-interview-local-records-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast(records.length ? "Local records export created." : "Empty local records export created.");
}

renderScoreCards();
restoreDraft();
updateView();

form.addEventListener("input", updateView);
form.addEventListener("change", updateView);
form.addEventListener("reset", () => {
  window.setTimeout(() => {
    localStorage.removeItem(STORAGE_KEY);
    document.querySelector("#interview-date").valueAsDate = new Date();
    updateView();
    showToast("Form cleared.");
  }, 0);
});

document.querySelector("#copy-json").addEventListener("click", copyPayload);
document.querySelector("#download-json").addEventListener("click", downloadPayload);
document.querySelector("#save-local-record").addEventListener("click", saveLocalRecord);
document.querySelector("#export-local-records").addEventListener("click", exportLocalRecords);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {
      // The form still works without offline caching, especially when opened as a local file.
    });
  });
}
