const form = document.querySelector("#details-form");
const writeButton = document.querySelector("#write-button");
const writeSupport = document.querySelector("#write-support");
const writeStatus = document.querySelector("#write-status");
const fields = {
  name: document.querySelector("#rider-name"),
  contact: document.querySelector("#contact-name"),
  contactPhone: document.querySelector("#contact-phone"),
  medical: document.querySelector("#medical"),
};

function profileFromForm() {
  return {
    n: fields.name.value.trim(),
    e: fields.contact.value.trim(),
    c: fields.contactPhone.value.trim(),
    m: fields.medical.value.trim(),
  };
}

function makeProfileUrl(profile) {
  const page = new URL("scan.html", location.href);
  page.search = "";
  const params = new URLSearchParams();
  params.set("name", profile.n);
  params.set("emergencyContact", profile.e);
  params.set("emergencyPhone", profile.c);
  if (profile.m) params.set("medical", profile.m);
  page.hash = params.toString();
  return page.href;
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase() || "?";
}

function setText(selector, value) {
  document.querySelector(selector).textContent = value;
}

function updatePreview() {
  const profile = profileFromForm();
  setText("#preview-initials", initials(profile.n));
  setText("#preview-name", profile.n || "Your name here");
  setText("#preview-contact", [profile.e || "Contact name", profile.c || "Phone"].join(" · "));
  const medicalPreview = document.querySelector("#preview-medical");
  medicalPreview.classList.toggle("is-empty", !profile.m);
  setText("#preview-medical-text", profile.m || "Medical notes will appear here");

  if (location.protocol !== "https:") {
    writeSupport.textContent = "Publish this page over HTTPS before making a tag link that works on other phones.";
  } else if (profile.n && profile.e && profile.c) {
    const url = makeProfileUrl(profile);
    const length = new TextEncoder().encode(url).length + 5;
    const tagHint = length <= 144
      ? "It may fit an NTAG213; check the tag's usable capacity."
      : length <= 504
        ? "Use an NTAG215 or larger."
        : length <= 888
          ? "Use an NTAG216."
          : "This exceeds common NTAG216 capacity. Shorten the details or use a tag with more memory.";
    writeSupport.textContent = `About ${length} bytes including NDEF overhead. ${tagHint}`;
  } else {
    writeSupport.textContent = "Your tag stores a standard web link. Add the required details to see its size.";
  }
}

function setStatus(message, isError) {
  writeStatus.replaceChildren();
  writeStatus.classList.toggle("is-error", Boolean(isError));
  writeStatus.classList.add("is-visible");
  writeStatus.textContent = message;
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const temporary = document.createElement("textarea");
  temporary.value = text;
  temporary.setAttribute("readonly", "");
  temporary.style.position = "fixed";
  temporary.style.opacity = "0";
  document.body.append(temporary);
  temporary.select();
  const copied = document.execCommand("copy");
  temporary.remove();
  if (!copied) throw new Error("Copy is not available in this browser. Select and copy the link below.");
}

function showManualWrite(url) {
  writeStatus.replaceChildren();
  writeStatus.classList.remove("is-error");
  writeStatus.classList.add("is-visible");
  const explanation = document.createElement("p");
  const isLocalPreview = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  explanation.textContent = isLocalPreview
    ? "This localhost link only works on this computer. Publish the site to a public HTTPS address before writing a tag that other phones can open. This browser can't write NFC directly; on a phone with NFC write support, use a tag-writing app and choose a URL/URI record."
    : "This browser can't write NFC directly. Copy the link, then use an NFC tag-writing app on a phone with NFC write support. Choose a URL/URI record and write the link below.";
  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.className = "button button-primary copy-button";
  copyButton.textContent = "Copy tag link";
  copyButton.addEventListener("click", async () => {
    try {
      await copyText(url);
      copyButton.textContent = "Link copied";
    } catch (error) {
      setStatus(error.message, true);
    }
  });
  const link = document.createElement("input");
  link.type = "url";
  link.readOnly = true;
  link.setAttribute("aria-label", "NFC tag URL");
  link.value = url;
  writeStatus.append(explanation, copyButton, link);
}

form.addEventListener("input", () => {
  writeStatus.classList.remove("is-visible", "is-error");
  updatePreview();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  writeStatus.classList.remove("is-visible", "is-error");
  if (!form.reportValidity()) return;
  if (!window.isSecureContext) {
    setStatus("Open this page over HTTPS (or localhost for local testing) to use the tag-writing flow. A usable tag link still needs a public HTTPS address.", true);
    return;
  }

  const profile = profileFromForm();
  const url = makeProfileUrl(profile);
  const writerAvailable = "NDEFReader" in window && window.isSecureContext;
  if (!writerAvailable) {
    showManualWrite(url);
    return;
  }

  writeButton.disabled = true;
  writeButton.querySelector("span").textContent = "Hold your tag near your phone…";
  try {
    const writer = new window.NDEFReader();
    await writer.write({ records: [{ recordType: "url", data: url }] });
    setStatus("Done — your emergency link is on the tag. Scan it with another phone to check it opens.", false);
  } catch (error) {
    if (error.name === "NotAllowedError" || error.name === "NotSupportedError") {
      showManualWrite(url);
    } else {
      setStatus(error.message || "Couldn't write to the tag. Keep the tag close to your phone and try again.", true);
    }
  } finally {
    writeButton.disabled = false;
    writeButton.querySelector("span").textContent = "Write to NFC tag";
  }
});

updatePreview();
