// Serveri aadress
var SERVER = "https://tinkr.tech/sdb/poly/wander";

// Salvestame mängija info siia
var playerKey = null;
var myUsername = null;

// Kaardi suurus
var mapWidth = 800;
var mapHeight = 600;

var world = document.getElementById("world");
var worldWrap = document.getElementById("world-wrap");
var statusText = document.getElementById("status");
var errorText = document.getElementById("error");
var joinForm = document.getElementById("join-form");
var talkRow = document.getElementById("talk-row");
var playerCount = document.getElementById("player-count");

// MAAILMA LAADIMINE

function laadiMaailm() {
  fetch(SERVER)
    .then(function(vastus) {
      return vastus.json();
    })
    .then(function(data) {
      // Salvesta kaardi suurus
      mapWidth = data.map_width;
      mapHeight = data.map_height;

      // Näita mängijaid
      kuvataMangijad(data.players);

      // Näita mängijate arvu
      playerCount.textContent = data.players.length + " mängijat maailmas";
    })
    .catch(function() {
      // Kui midagi läheb valesti, ei tee midagi
    });
}

// MÄNGIJATE KUVAMINE

function kuvataMangijad(mangijad) {
  // Skaleeri kaart vastavalt lehe laiusele
  var skaal = worldWrap.clientWidth / mapWidth;
  world.style.width = mapWidth + "px";
  world.style.height = mapHeight + "px";
  world.style.transform = "scale(" + skaal + ")";
  worldWrap.style.height = (mapHeight * skaal) + "px";

  // Kustuta vanad mängijad
  world.innerHTML = "";

  // Lisa iga mängija kaardile
  for (var i = 0; i < mangijad.length; i++) {
    var m = mangijad[i];

    // Loo mängija konteiner
    var div = document.createElement("div");
    div.className = "mangija";
    div.style.left = m.x + "px";
    div.style.top = m.y + "px";

    // Lisa kõnemull
    if (m.message) {
      var mull = document.createElement("div");
      mull.className = "mull";
      mull.textContent = m.message;
      div.appendChild(mull);
    }

    // Lisa pilt
    var pilt = document.createElement("img");
    pilt.src = "https://tinkr.tech" + m.image;
    pilt.alt = m.username;
    div.appendChild(pilt);

    // Lisa nimi
    var nimiEl = document.createElement("div");
    nimiEl.textContent = m.username;
    if (m.username === myUsername) {
      nimiEl.className = "nimi minu-nimi";
    } else {
      nimiEl.className = "nimi";
    }
    div.appendChild(nimiEl);

    world.appendChild(div);
  }
}

// LIITUMINE

document.getElementById("join-btn").addEventListener("click", function() {
  var nimi = document.getElementById("username-input").value.trim();

  if (!nimi) {
    errorText.textContent = "Sisesta nimi!";
    return;
  }

  statusText.textContent = "Liitun...";
  errorText.textContent = "";

  fetch(SERVER, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "join", username: nimi })
  })
    .then(function(vastus) {
      return vastus.json();
    })
    .then(function(data) {
      if (data.ok) {
        // Liitumine õnnestus
        playerKey = data.player_key;
        myUsername = nimi;

        statusText.textContent = "Mängid kui: " + nimi;
        joinForm.style.display = "none";
        talkRow.style.display = "block";

        // Laadi maailm
        laadiMaailm();
        setInterval(laadiMaailm, 1000);
      } else {
        // Liitumine ebaõnnestus
        if (data.error === "username_taken") {
          errorText.textContent = "See nimi on juba kasutusel!";
        } else if (data.error === "invalid_username") {
          errorText.textContent = "Vigane nimi!";
        } else {
          errorText.textContent = "Viga: " + data.error;
        }
        statusText.textContent = "";
      }
    });
});

// Enter klahv liitumiseks
document.getElementById("username-input").addEventListener("keydown", function(e) {
  if (e.key === "Enter") {
    document.getElementById("join-btn").click();
  }
});

// LIIKUMINE

worldWrap.addEventListener("click", function(e) {
  // Ei saa liikuda kui pole liitunud
  if (!playerKey) return;

  // Arvuta kus kaardil klikkisime
  var rect = world.getBoundingClientRect();
  var skaalX = mapWidth / rect.width;
  var skaalY = mapHeight / rect.height;
  var x = Math.round((e.clientX - rect.left) * skaalX);
  var y = Math.round((e.clientY - rect.top) * skaalY);

  // Saada liikumise käsk serverile
  fetch(SERVER, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "move", player_key: playerKey, x: x, y: y })
  });
});

// RÄÄKIMINE

document.getElementById("talk-btn").addEventListener("click", function() {
  var sonnum = document.getElementById("talk-input").value.trim();

  if (!sonnum) return;

  fetch(SERVER, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "talk", player_key: playerKey, message: sonnum })
  });

  document.getElementById("talk-input").value = "";
});

// Enter klahv rääkimiseks
document.getElementById("talk-input").addEventListener("keydown", function(e) {
  if (e.key === "Enter") {
    document.getElementById("talk-btn").click();
  }
});

// LAHKUMINE

document.getElementById("leave-btn").addEventListener("click", function() {
  playerKey = null;
  myUsername = null;
  joinForm.style.display = "block";
  talkRow.style.display = "none";
  statusText.textContent = "Logisid välja.";
  world.innerHTML = "";
});

// ALGUS

// Laadi maailm kohe lehe avamisel
laadiMaailm();

// Skaleeri kaart uuesti kui aken muutub
window.addEventListener("resize", function() {
  var skaal = worldWrap.clientWidth / mapWidth;
  world.style.transform = "scale(" + skaal + ")";
  worldWrap.style.height = (mapHeight * skaal) + "px";
});