const filters = {
  brightness: { label: "Brightness", value: 100, min: 0, max: 200, unit: "%" },
  contrast: { label: "Contrast", value: 100, min: 0, max: 200, unit: "%" },
  saturation: { label: "Saturation", value: 100, min: 0, max: 200, unit: "%" },
  hueRotation: { label: "Hue", value: 0, min: 0, max: 360, unit: "deg" },
  sepia: { label: "Sepia", value: 0, min: 0, max: 100, unit: "%" },
  grayscale: { label: "Grayscale", value: 0, min: 0, max: 100, unit: "%" },
  invert: { label: "Invert", value: 0, min: 0, max: 100, unit: "%" },
  blur: { label: "Blur", value: 0, min: 0, max: 20, unit: "px" },
  opacity: { label: "Opacity", value: 100, min: 0, max: 100, unit: "%" }
};

const filterGroups = [
  {
    title: "Color",
    subtitle: "Tone and vibrance controls",
    filters: ["brightness", "contrast", "saturation", "hueRotation"]
  },
  {
    title: "Effects",
    subtitle: "Creative styling filters",
    filters: ["sepia", "grayscale", "invert"]
  },
  {
    title: "Blur & Opacity",
    subtitle: "Softness and transparency",
    filters: ["blur", "opacity"]
  }
];

const presets = {
  normal: {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    hueRotation: 0,
    sepia: 0,
    grayscale: 0,
    invert: 0,
    blur: 0,
    opacity: 100
  },
  vintage: {
    brightness: 108,
    contrast: 112,
    saturation: 88,
    hueRotation: 12,
    sepia: 38,
    grayscale: 8,
    invert: 0,
    blur: 0,
    opacity: 100
  },
  warm: {
    brightness: 106,
    contrast: 104,
    saturation: 130,
    hueRotation: 330,
    sepia: 18,
    grayscale: 0,
    invert: 0,
    blur: 0,
    opacity: 100
  },
  cool: {
    brightness: 98,
    contrast: 110,
    saturation: 118,
    hueRotation: 24,
    sepia: 0,
    grayscale: 6,
    invert: 0,
    blur: 0,
    opacity: 100
  },
  bw: {
    brightness: 102,
    contrast: 118,
    saturation: 0,
    hueRotation: 0,
    sepia: 0,
    grayscale: 100,
    invert: 0,
    blur: 0,
    opacity: 100
  }
};

const imageCanvas = document.querySelector("#image-canvas");
const imageInput = document.querySelector("#image-input");
const filtersContainer = document.querySelector(".filters");
const imageCanvasCTx = imageCanvas?.getContext("2d");
const placeholder = document.querySelector(".image-placeholder");
const zoomSlider = document.querySelector("#zoom-slider");
const zoomValue = document.querySelector("#zoom-value");
const resetButton = document.querySelector("#reset-btn");
const downloadButton = document.querySelector("#download-btn");
const toggleOriginalButton = document.querySelector("#toggle-original-btn");
const presetButtons = document.querySelectorAll(".preset-btn");
const dropzone = document.querySelector("#dropzone");

let image = null;
let originalImageUrl = "";
let showOriginal = false;

const syncRangeBackground = (input) => {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const value = Number(input.value || 0);
  const progress = ((value - min) / (max - min)) * 100;
  input.style.background = `linear-gradient(90deg, #3b82f6 ${progress}%, rgba(148, 163, 184, 0.2) ${progress}%)`;
};

const formatValue = (name) => `${filters[name].value}${filters[name].unit}`;

const createFilterElement = (name) => {
  const filter = filters[name];
  const wrapper = document.createElement("div");
  const header = document.createElement("div");
  const label = document.createElement("span");
  const value = document.createElement("span");
  const input = document.createElement("input");
  const footer = document.createElement("div");
  const hint = document.createElement("span");
  const reset = document.createElement("button");

  wrapper.className = "filter";
  header.className = "filter-head";
  footer.className = "filter-footer";
  label.className = "filter-label";
  value.className = "filter-value";
  hint.className = "filter-hint";
  reset.className = "filter-reset";

  label.textContent = filter.label;
  value.textContent = formatValue(name);

  input.type = "range";
  input.id = name;
  input.min = filter.min;
  input.max = filter.max;
  input.value = filter.value;

  hint.textContent = `${filter.min}${filter.unit} - ${filter.max}${filter.unit}`;
  reset.type = "button";
  reset.textContent = "Reset";
  reset.setAttribute("data-filter-reset", name);

  input.addEventListener("input", () => {
    filters[name].value = Number(input.value);
    value.textContent = formatValue(name);
    syncRangeBackground(input);
    applyFilter();
    setActivePreset(null);
  });

  reset.addEventListener("click", () => {
    filters[name].value = presets.normal[name];
    input.value = filters[name].value;
    value.textContent = formatValue(name);
    syncRangeBackground(input);
    applyFilter();
    setActivePreset(null);
  });

  header.append(label, value);
  footer.append(hint, reset);
  wrapper.append(header, input, footer);

  requestAnimationFrame(() => syncRangeBackground(input));
  return wrapper;
};

const createFilterGroup = ({ title, subtitle, filters: items }) => {
  const group = document.createElement("section");
  const groupHeader = document.createElement("div");
  const titleElement = document.createElement("div");
  const subtitleElement = document.createElement("span");

  group.className = "filter-group";
  groupHeader.className = "filter-group-header";
  titleElement.className = "filter-group-title";
  subtitleElement.className = "filter-group-subtitle";

  titleElement.textContent = title;
  subtitleElement.textContent = subtitle;
  groupHeader.append(titleElement, subtitleElement);
  group.appendChild(groupHeader);

  items.forEach((name) => {
    group.appendChild(createFilterElement(name));
  });

  return group;
};

const renderFilters = () => {
  filtersContainer.innerHTML = "";
  filterGroups.forEach((group) => {
    filtersContainer.appendChild(createFilterGroup(group));
  });
};

const drawImage = (useOriginal = false) => {
  if (!image) return;

  imageCanvasCTx.clearRect(0, 0, imageCanvas.width, imageCanvas.height);
  imageCanvasCTx.filter = useOriginal
    ? "none"
    : `
      brightness(${filters.brightness.value}${filters.brightness.unit})
      blur(${filters.blur.value}${filters.blur.unit})
      contrast(${filters.contrast.value}${filters.contrast.unit})
      grayscale(${filters.grayscale.value}${filters.grayscale.unit})
      hue-rotate(${filters.hueRotation.value}${filters.hueRotation.unit})
      invert(${filters.invert.value}${filters.invert.unit})
      opacity(${filters.opacity.value}${filters.opacity.unit})
      saturate(${filters.saturation.value}${filters.saturation.unit})
      sepia(${filters.sepia.value}${filters.sepia.unit})
    `.trim();
  imageCanvasCTx.drawImage(image, 0, 0);
};

const applyFilter = () => {
  drawImage(showOriginal);
};

const updatePreviewState = () => {
  if (!image) return;
  drawImage(showOriginal);
  toggleOriginalButton.setAttribute("aria-pressed", String(showOriginal));
};

const loadImageFile = (file) => {
  if (!file) return;

  if (originalImageUrl) {
    URL.revokeObjectURL(originalImageUrl);
  }

  originalImageUrl = URL.createObjectURL(file);
  const img = new Image();
  img.src = originalImageUrl;
  img.onload = () => {
    image = img;
    showOriginal = false;
    imageCanvas.width = img.width;
    imageCanvas.height = img.height;
    imageCanvas.style.display = "block";
    placeholder.style.display = "none";
    setActivePreset("normal");
    applyZoom();
    updatePreviewState();
  };
};

const applyZoom = () => {
  const zoom = Number(zoomSlider.value);
  imageCanvas.style.transform = `scale(${zoom / 100})`;
  zoomValue.textContent = `${zoom}%`;
  syncRangeBackground(zoomSlider);
};

const setActivePreset = (presetName) => {
  presetButtons.forEach((button) => {
    const isActive = presetName && button.dataset.preset === presetName;
    button.classList.toggle("active", Boolean(isActive));
  });
};

const applyPreset = (presetName) => {
  const preset = presets[presetName];
  if (!preset) return;

  Object.keys(preset).forEach((key) => {
    filters[key].value = preset[key];
  });

  document.querySelectorAll(".filter input[type='range']").forEach((input) => {
    const name = input.id;
    input.value = filters[name].value;
    syncRangeBackground(input);
    input.parentElement.querySelector(".filter-value").textContent = formatValue(name);
  });

  setActivePreset(presetName);
  applyFilter();
};

const resetAllFilters = () => {
  applyPreset("normal");
};

renderFilters();
applyZoom();

imageInput?.addEventListener("change", (event) => {
  const [file] = event.target.files;
  loadImageFile(file);
});

zoomSlider?.addEventListener("input", applyZoom);

presetButtons.forEach((button) => {
  button.addEventListener("click", () => {
    applyPreset(button.dataset.preset);
  });
});

toggleOriginalButton?.addEventListener("click", () => {
  if (!image) return;
  showOriginal = !showOriginal;
  updatePreviewState();
});

resetButton?.addEventListener("click", () => {
  resetAllFilters();
  showOriginal = false;
  toggleOriginalButton.setAttribute("aria-pressed", "false");
});

downloadButton?.addEventListener("click", () => {
  if (!image) return;
  const link = document.createElement("a");
  link.download = "imagelab-edited.png";
  link.href = imageCanvas.toDataURL("image/png");
  link.click();
});

["dragenter", "dragover"].forEach((eventName) => {
  dropzone?.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add("drag-active");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropzone?.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove("drag-active");
  });
});

dropzone?.addEventListener("drop", (event) => {
  const [file] = event.dataTransfer.files;
  loadImageFile(file);
});
