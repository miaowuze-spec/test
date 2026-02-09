const uploadList = document.getElementById("upload-list");
const fileInput = document.getElementById("file-input");
const pasteTextBtn = document.getElementById("paste-text-btn");
const textInsert = document.getElementById("text-insert");
const textInput = document.getElementById("text-input");
const insertBtn = document.getElementById("insert-btn");
const textBack = document.getElementById("text-back");
const toast = document.getElementById("toast");
const generateBtn = document.getElementById("generate-btn");
const galleryGrid = document.getElementById("gallery-grid");
const squareGrid = document.getElementById("square-grid");
const tabs = document.querySelectorAll(".tab");
const tabContents = document.querySelectorAll(".tab-content");
const ratioSelect = document.getElementById("ratio-select");
const colorAdd = document.getElementById("color-add");
const colorPicker = document.getElementById("color-picker");
const colorInput = document.getElementById("color-input");
const addColor = document.getElementById("add-color");
const colorList = document.getElementById("color-list");
const colorCount = document.getElementById("color-count");
const presetList = document.getElementById("preset-list");
const copyStyle = document.getElementById("copy-style");
const previewModal = document.getElementById("preview-modal");
const modalImage = document.getElementById("modal-image");
const modalClose = document.getElementById("modal-close");
const zoomIn = document.getElementById("zoom-in");
const zoomOut = document.getElementById("zoom-out");
const zoomFit = document.getElementById("zoom-fit");
const requirementInput = document.getElementById("requirement");

const uploads = [];
const pastedTexts = [];
const colors = [];
let scale = 1;
let generatingCount = 0;

const presets = [
  ["#2e2f6b", "#ffd166", "#f76707"],
  ["#5f3dc4", "#339af0", "#12b886"],
  ["#343a40", "#f1f3f5", "#ff922b"],
  ["#063970", "#3ea0c7", "#dfe6ee"],
  ["#0b7285", "#e8590c", "#f1f3f5"],
  ["#3d1d6a", "#fb8500", "#ffb703"],
];

const ratioMap = {
  "1:1": 1,
  "2:3": 2 / 3,
  "3:4": 3 / 4,
  "4:3": 4 / 3,
  "16:9": 16 / 9,
  "9:16": 9 / 16,
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2000);
}

function updateInsertButton() {
  insertBtn.disabled = textInput.value.trim().length === 0;
}

function addUploadItem(name, isLoading = true, type = "file") {
  const item = document.createElement("div");
  item.className = `upload-item ${isLoading ? "loading" : "ready"}`;
  item.dataset.type = type;
  const label = document.createElement("span");
  label.textContent = name;
  const status = document.createElement("span");
  status.textContent = isLoading ? "解析中..." : "解析完成";
  const spinner = document.createElement("span");
  spinner.className = "spinner";
  const remove = document.createElement("button");
  remove.className = "remove";
  remove.textContent = "×";
  remove.addEventListener("click", () => {
    uploads.splice(
      uploads.findIndex((file) => file.name === name),
      1
    );
    if (type === "text") {
      const textIndex = pastedTexts.findIndex((item) => item.id === name);
      if (textIndex >= 0) {
        pastedTexts.splice(textIndex, 1);
      }
    }
    item.remove();
    updateGenerateState();
  });
  item.append(label, status, spinner, remove);
  uploadList.append(item);

  if (isLoading) {
    setTimeout(() => {
      item.classList.remove("loading");
      item.classList.add("ready");
      status.textContent = "解析完成";
    }, 1200);
  }
}

function updateGenerateState() {
  generateBtn.disabled = !hasMaterials();
}

fileInput.addEventListener("change", (event) => {
  const files = Array.from(event.target.files);
  files.forEach((file) => {
    uploads.push(file);
    addUploadItem(file.name, true, "file");
  });
  fileInput.value = "";
  updateGenerateState();
});

pasteTextBtn.addEventListener("click", () => {
  textInsert.classList.add("active");
  document.getElementById("material-actions").style.display = "none";
});

textBack.addEventListener("click", () => {
  textInsert.classList.remove("active");
  document.getElementById("material-actions").style.display = "flex";
  textInput.value = "";
  updateInsertButton();
});

textInput.addEventListener("input", updateInsertButton);

insertBtn.addEventListener("click", () => {
  const value = textInput.value.trim();
  if (!value) return;
  const textRecord = { id: `复制文本-${pastedTexts.length + 1}.txt`, content: value };
  pastedTexts.push(textRecord);
  addUploadItem(textRecord.id, false, "text");
  textInsert.classList.remove("active");
  document.getElementById("material-actions").style.display = "flex";
  textInput.value = "";
  updateInsertButton();
  updateGenerateState();
});

copyStyle.addEventListener("click", (event) => {
  const pill = event.target.closest(".pill");
  if (!pill) return;
  copyStyle.querySelectorAll(".pill").forEach((btn) => btn.classList.remove("active"));
  pill.classList.add("active");
});

function updateColorCount() {
  colorCount.textContent = `(${colors.length}/3)`;
}

function renderColors() {
  colorList.innerHTML = "";
  colors.forEach((color, index) => {
    const chip = document.createElement("div");
    chip.className = "color-chip";
    chip.style.background = color;
    const remove = document.createElement("button");
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      colors.splice(index, 1);
      renderColors();
    });
    chip.append(remove);
    colorList.append(chip);
  });
  updateColorCount();
}

colorAdd.addEventListener("click", () => {
  colorPicker.classList.toggle("active");
});

addColor.addEventListener("click", () => {
  if (colors.length >= 3) {
    showToast("最多选择三种颜色");
    return;
  }
  colors.push(colorInput.value);
  renderColors();
});

presets.forEach((preset) => {
  const presetItem = document.createElement("div");
  presetItem.className = "preset";
  preset.forEach((color) => {
    const span = document.createElement("span");
    span.style.background = color;
    presetItem.append(span);
  });
  presetItem.addEventListener("click", () => {
    colors.length = 0;
    preset.forEach((color) => colors.push(color));
    renderColors();
    colorPicker.classList.remove("active");
  });
  presetList.append(presetItem);
});

function createSvgDataUrl(label, ratio, palette) {
  const [width, height] = ratio;
  const gradientStops = palette
    .map((color, index) => `<stop offset="${(index / palette.length) * 100}%" stop-color="${color}"/>`)
    .join("");
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
          ${gradientStops}
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#g)" />
      <rect x="14" y="14" width="${width - 28}" height="${height - 28}" rx="18" fill="rgba(255,255,255,0.75)" />
      <text x="50%" y="45%" text-anchor="middle" font-size="${Math.max(24, width / 14)}" fill="#1b2436" font-family="Arial" font-weight="700">${label}</text>
      <text x="50%" y="60%" text-anchor="middle" font-size="${Math.max(14, width / 22)}" fill="#495057" font-family="Arial">${ratio.join(":")}</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function createCard({ ratioLabel, status = "ready", label = "AI 生成", palette }) {
  const ratioValue = ratioMap[ratioLabel];
  const baseWidth = 260;
  const height = Math.max(160, Math.round(baseWidth / ratioValue));
  const card = document.createElement("div");
  card.className = `card ${status === "loading" ? "loading" : ""}`;
  card.style.height = `${height}px`;

  const img = document.createElement("img");
  const dataUrl = createSvgDataUrl(label, [baseWidth, height], palette);
  img.src = dataUrl;
  img.dataset.download = dataUrl;
  card.append(img);

  const overlay = document.createElement("div");
  overlay.className = "overlay";
  const zoom = document.createElement("div");
  zoom.className = "zoom-icon";
  zoom.textContent = "🔍";
  overlay.append(zoom);

  const actions = document.createElement("div");
  actions.className = "actions";
  const copy = document.createElement("button");
  copy.className = "icon-btn";
  copy.textContent = "复制";
  const download = document.createElement("button");
  download.className = "icon-btn";
  download.textContent = "下载";
  const remove = document.createElement("button");
  remove.className = "icon-btn";
  remove.textContent = "删除";
  actions.append(copy, download, remove);
  overlay.append(actions);
  card.append(overlay);

  const openPreview = () => {
    modalImage.src = img.src;
    scale = 1;
    modalImage.style.transform = `scale(${scale})`;
    previewModal.classList.add("active");
  };

  overlay.addEventListener("click", (event) => {
    if (event.target === copy || event.target === download || event.target === remove) return;
    openPreview();
  });

  copy.addEventListener("click", (event) => {
    event.stopPropagation();
    if (navigator.clipboard) {
      fetch(img.src)
        .then((response) => response.blob())
        .then((blob) => navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]))
        .then(() => showToast("图片已复制到剪切板"))
        .catch(() => showToast("复制失败，请手动截图"));
    } else {
      showToast("复制失败，请手动截图");
    }
  });

  download.addEventListener("click", (event) => {
    event.stopPropagation();
    const link = document.createElement("a");
    link.href = img.dataset.download;
    link.download = "ai-image.svg";
    link.click();
  });

  remove.addEventListener("click", (event) => {
    event.stopPropagation();
    card.remove();
    showToast("图片已删除");
  });

  return card;
}

function hasMaterials() {
  return uploads.length > 0 || pastedTexts.length > 0;
}

function renderSquare() {
  const ratios = ["1:1", "16:9", "4:3", "9:16", "3:4"];
  ratios.forEach((ratio, index) => {
    const card = createCard({
      ratioLabel: ratio,
      status: "ready",
      label: `广场作品 ${index + 1}`,
      palette: presets[index % presets.length],
    });
    squareGrid.append(card);
  });
}

function renderGallerySeed() {
  const seed = [
    { ratio: "16:9", label: "行业简报" },
    { ratio: "4:3", label: "市场洞察" },
  ];
  seed.forEach((item, index) => {
    const card = createCard({
      ratioLabel: item.ratio,
      status: "ready",
      label: item.label,
      palette: presets[(index + 2) % presets.length],
    });
    galleryGrid.append(card);
  });
}

function switchTab(target) {
  tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === target));
  tabContents.forEach((content) => content.classList.toggle("active", content.id === target));
}

const generateImage = () => {
  if (!hasMaterials()) {
    showToast("生图素材缺失");
    return;
  }
  if (generatingCount >= 3) {
    showToast("已有较多图片正在生成，等稍后再试");
    return;
  }
  generatingCount += 1;
  switchTab("gallery");
  const ratioLabel = ratioSelect.value;
  const palette = colors.length ? colors : ["#7f5cff", "#c7bfff", "#f2f0ff"];
  const requirementText = requirementInput.value.trim();
  const title = requirementText ? requirementText.slice(0, 8) : "AI 生成";
  const card = createCard({
    ratioLabel,
    status: "loading",
    label: "生成中",
    palette,
  });
  galleryGrid.prepend(card);
  setTimeout(() => {
    card.classList.remove("loading");
    card.querySelector("img").src = createSvgDataUrl(title, [260, parseInt(card.style.height, 10)], palette);
    generatingCount -= 1;
    updateGenerateState();
  }, 1800);
};

tabs.forEach((tab) => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});

modalClose.addEventListener("click", () => {
  previewModal.classList.remove("active");
});

zoomIn.addEventListener("click", () => {
  scale += 0.1;
  modalImage.style.transform = `scale(${scale})`;
});

zoomOut.addEventListener("click", () => {
  scale = Math.max(0.3, scale - 0.1);
  modalImage.style.transform = `scale(${scale})`;
});

zoomFit.addEventListener("click", () => {
  scale = 1;
  modalImage.style.transform = "scale(1)";
});

previewModal.addEventListener("wheel", (event) => {
  if (!previewModal.classList.contains("active")) return;
  event.preventDefault();
  const delta = event.deltaY > 0 ? -0.05 : 0.05;
  scale = Math.min(3, Math.max(0.4, scale + delta));
  modalImage.style.transform = `scale(${scale})`;
});

previewModal.addEventListener("click", (event) => {
  if (event.target === previewModal) {
    previewModal.classList.remove("active");
  }
});

generateBtn.addEventListener("click", generateImage);

renderSquare();
renderGallerySeed();
renderColors();
updateGenerateState();

document.addEventListener("click", (event) => {
  if (!colorPicker.contains(event.target) && !colorAdd.contains(event.target)) {
    colorPicker.classList.remove("active");
  }
});
