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
const container = document.getElementById("cardContainer");
const search = document.getElementById("searchInput");
const status = document.getElementById("directory-status");

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const rows = profiles.map(profile => {
  const card = element("article", "card");
  card.tabIndex = 0;
  card.setAttribute("aria-label", profile.name);
  const inner = element("div", "inner-card");
  const front = element("div", "front");
  if (profile.photoURL) {
    const image = element("img");
    image.alt = profile.name;
    image.loading = "lazy";
    image.src = profile.photoURL;
    front.append(image);
  } else {
    front.append(element("div", "avatar-fallback", profile.name.charAt(0)));
  }
  const back = element("div", "back");
  back.append(element("h3", "", profile.name), element("p", "", "Hobbies: " + profile.hobbies));
  inner.append(front, back);
  card.append(inner);
  card.addEventListener("click", () => card.classList.toggle("is-flipped"));
  container.append(card);
  return {card, name: profile.name.toLocaleLowerCase()};
});

function updateSearch() {
  const value = search.value.trim().toLocaleLowerCase();
  let count = 0;
  for (const {card, name} of rows) {
    card.hidden = !name.includes(value);
    if (!card.hidden) count++;
  }
  status.textContent = count ? count + (count === 1 ? " profile" : " profiles") : "No profiles match your search.";
}

search.addEventListener("input", updateSearch);
updateSearch();
