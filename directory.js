"use strict";

const profiles = [
  {
    "name": "Sulphyne",
    "hobbies": "Reading, Writing, Adding commas to her money",
    "photoURL": "Sulphyne.jpg"
  },
  {
    "name": "Alan",
    "hobbies": "Playing FIFA2025, EFOOTBALL, Fashion, Listening to music",
    "photoURL": "Alan.jpg"
  },
  {
    "name": "Comfort",
    "hobbies": "Football, Music, Trips, Dancing",
    "photoURL": "Comfort.jpg"
  },
  {
    "name": "Ederbert",
    "hobbies": "Football, Music, Partying",
    "photoURL": "Ederbert.jpg"
  },
  {
    "name": "Comfort Icom",
    "hobbies": "Fashion",
    "photoURL": "ComfortIcom.jpg"
  },
  {
    "name": "DISMAS",
    "hobbies": "Music, Reading, Fashion",
    "photoURL": "DISMAS.jpg"
  },
  {
    "name": "Dan Kyathumba",
    "hobbies": "Football, Music, Dancing",
    "photoURL": "Dankyathumba.jpg"
  },
  {
    "name": "Philip Arts",
    "hobbies": "Debating, Art, Painting",
    "photoURL": "PhilipArts.jpg"
  },
  {
    "name": "Frank Praise",
    "hobbies": "Coming soon",
    "photoURL": ""
  },
  {
    "name": "Fred TSO",
    "hobbies": "Coming soon",
    "photoURL": ""
  },
  {
    "name": "ANITA EDITH",
    "hobbies": "Music, listening to music and Reading",
    "photoURL": "anitaedith.jpg"
  },
  {
    "name": "KIKENGE",
    "hobbies": "Football",
    "photoURL": "hiv.jpg"
  },
  {
    "name": "AKRAM PETER (HP)",
    "hobbies": "Preaching, Debating",
    "photoURL": "akram.jpg"
  },
  {
    "name": "SHELIA",
    "hobbies": "Singing and reading",
    "photoURL": "shelia.jpg"
  }
];
const byId = id => document.getElementById(id);
const container = byId("cardContainer");
const search = byId("searchInput");
const clearSearch = byId("clearSearch");
const status = byId("directory-status");
const gallery = byId("galleryGrid");

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0,2).map(part => part[0]).join("").toUpperCase();
}
function portrait(profile, descriptive = false) {
  const image = element("img");
  // The directory card already displays the name as a heading.
  image.alt = descriptive ? profile.name : "";
  image.loading = "lazy";
  image.decoding = "async";
  image.src = profile.photoURL;
  return image;
}

const list = document.createDocumentFragment();
const rows = profiles.map((profile, index) => {
  const card = element("article", "class-card");
  const faces = element("div", "card-faces");
  const front = element("div", "card-front");
  const back = element("div", "card-back");
  back.id = "class-card-back-" + index;
  back.setAttribute("aria-hidden", "true");
  back.inert = true;
  const imageWrap = element("div", "profile-image");
  if (profile.photoURL) imageWrap.append(portrait(profile));
  else {
    const monogram = element("span", "initials", initials(profile.name));
    monogram.setAttribute("aria-hidden", "true");
    imageWrap.append(monogram);
  }
  const info = element("div", "profile-info");
  info.append(element("h3", "", profile.name));
  front.append(imageWrap, info);
  back.append(element("p", "card-back-label", "PARAGONS CLASS BOOK"), element("h3", "", profile.name));
  if (profile.hobbies && profile.hobbies !== "Coming soon") {
    back.append(element("p", "profile-hobbies-label", "Hobbies"), element("p", "profile-hobbies", profile.hobbies));
  } else {
    back.append(element("p", "profile-hobbies", "No hobbies are listed on this card."));
    const portal = element("a", "card-portal", "Manage your profile");
    portal.href = "https://paragonsbss-members-preview.vercel.app/";
    back.append(portal);
  }
  const flip = element("button", "card-flip");
  const icon = element("span", "card-flip-icon", "↻");
  icon.setAttribute("aria-hidden", "true");
  const label = element("span", "", "Flip card");
  flip.type = "button";
  flip.setAttribute("aria-controls", back.id);
  flip.setAttribute("aria-expanded", "false");
  flip.setAttribute("aria-label", "Flip card: " + profile.name);
  flip.append(icon, label);
  let flipped = false;
  function toggleCard() {
    flipped = !flipped;
    if (!flipped && back.contains(document.activeElement)) flip.focus();
    card.classList.add("has-flipped");
    card.classList.toggle("is-flipped", flipped);
    front.setAttribute("aria-hidden", String(flipped));
    front.inert = flipped;
    back.setAttribute("aria-hidden", String(!flipped));
    back.inert = !flipped;
    flip.setAttribute("aria-expanded", String(flipped));
    label.textContent = flipped ? "Show front" : "Flip card";
    flip.setAttribute("aria-label", label.textContent + ": " + profile.name);
  }
  flip.addEventListener("click", toggleCard);
  card.addEventListener("click", event => {
    // Use a native button for keyboard or assistive tech; a tap anywhere
    // else on the card has the same effect. Preserve real links.
    if (event.target instanceof Element && event.target.closest("button, a")) return;
    toggleCard();
  });
  faces.append(front, back);
  card.append(flip, faces);
  list.append(card);
  return {card, name: profile.name.toLocaleLowerCase()};
});
container.append(list);

function updateSearch() {
  const value = search.value.trim().toLocaleLowerCase();
  let count = 0;
  for (const {card, name} of rows) {
    card.hidden = !name.includes(value);
    if (!card.hidden) count++;
  }
  clearSearch.hidden = !search.value;
  status.textContent = count === 0 ? "No profiles match your search." : count + (count === 1 ? " profile" : " profiles");
}
search.addEventListener("input", updateSearch);
clearSearch.addEventListener("click", () => {
  search.value = "";
  updateSearch();
  search.focus();
});
updateSearch();

const photos = profiles.filter(profile => profile.photoURL);
const dialog = byId("photoDialog");
const fullPhoto = byId("fullPhoto");
const photoCount = byId("photoCount");
let photoIndex = 0;
let opener;
function displayPhoto(index) {
  photoIndex = (index + photos.length) % photos.length;
  const photo = photos[photoIndex];
  byId("photoTitle").textContent = photo.name;
  fullPhoto.src = photo.photoURL;
  fullPhoto.alt = photo.name;
  photoCount.textContent = (photoIndex + 1) + " of " + photos.length;
}
const tiles = document.createDocumentFragment();
photos.forEach((profile, index) => {
  // An ordinary local image link is a fallback if this browser lacks modal dialogs.
  const tile = element("a", "gallery-tile");
  tile.href = profile.photoURL;
  tile.setAttribute("aria-label", "View photo of " + profile.name);
  tile.append(portrait(profile), element("span", "gallery-caption", profile.name));
  tile.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof dialog.showModal !== "function") return;
    event.preventDefault();
    opener = tile;
    displayPhoto(index);
    dialog.showModal();
    byId("closePhoto").focus();
  });
  tiles.append(tile);
});
gallery.append(tiles);

byId("closePhoto").addEventListener("click", () => dialog.close());
byId("prevPhoto").addEventListener("click", () => displayPhoto(photoIndex - 1));
byId("nextPhoto").addEventListener("click", () => displayPhoto(photoIndex + 1));
dialog.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    displayPhoto(photoIndex + (event.key === "ArrowLeft" ? -1 : 1));
  }
});
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
dialog.addEventListener("close", () => { opener?.focus(); });
