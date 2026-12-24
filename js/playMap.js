import { localization } from "./localization/ua.js";
import { isSoundEnabled, setSoundEnabled } from "./sfx.js";
import { WORLD_MAP_BOUNDS } from "./config.js";
import * as model from "./model.js";
import { takeChatForMap } from "./chat.js";
import { watchScoreField } from "./scorePopup.js";

export function preloadBoundsTiles(map, bounds, timeoutMs = 700) {
  try {
    let layer;
    map.eachLayer((l) => {
      if (l instanceof L.TileLayer) layer = l;
    });
    if (!layer) return Promise.resolve();
    const maxZoom = layer.options.maxZoom ?? 18;
    const zoom = Math.min(Math.round(map.getBoundsZoom(bounds)), maxZoom);
    const center = map.project(L.latLngBounds(bounds).getCenter(), zoom);
    const half = map.getSize().divideBy(2);
    const tile = layer.getTileSize().x;
    const count = 2 ** zoom;
    const x0 = Math.floor((center.x - half.x) / tile) - 1;
    const x1 = Math.floor((center.x + half.x) / tile) + 1;
    const y0 = Math.max(0, Math.floor((center.y - half.y) / tile) - 1);
    const y1 = Math.min(count - 1, Math.floor((center.y + half.y) / tile) + 1);
    const loads = [];
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        loads.push(
          new Promise((resolve) => {
            const img = new Image();
            img.onload = img.onerror = resolve;
            img.src = layer.getTileUrl({
              x: ((x % count) + count) % count,
              y,
              z: zoom,
            });
          }),
        );
      }
    }
    return Promise.race([
      Promise.all(loads),
      new Promise((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  } catch (e) {
    return Promise.resolve();
  }
}

function mapFieldAccent(label, gameMode) {
  if (label === "Your Map") return "#5b8def";
  return gameMode === "computer" ? "#8b5cf6" : "#f97316";
}

export class PlayMap {
  map;
  mapId;
  gameConfiguration;
  game;
  playerOne;
  playerTwo;
  countriesNumber;
  countryBoundariesAndMarkersLayer;
  constructor(
    mapId,
    gameConfiguration,
    playerOneSelectedCountriesContainerId,
    playerOneSelectedCountriesNumber,
    playerTwoSelectedCountriesContainerId,
    playerTwoSelectedCountriesNumber,
    playerMapLabel,
    latLon,
    defaultZoomLevel = 2.4,
  ) {
    this.countryBoundariesAndMarkersLayer = {
      boundaries: {},
      markers: {},
      bounds: {},
    };
    this.mapId = mapId;
    this.gameConfiguration = gameConfiguration;
    if (this.gameConfiguration.onlyIndependentCountries) {
      this.countriesNumber = model.worldCountries.countries.filter(
        (country) => country.independent,
      ).length;
    } else {
      this.countriesNumber = model.worldCountries.countries.length;
    }
    this.createMap(
      mapId,
      playerOneSelectedCountriesContainerId,
      playerOneSelectedCountriesNumber,
      playerTwoSelectedCountriesContainerId,
      playerTwoSelectedCountriesNumber,
      playerMapLabel,
      latLon,
      defaultZoomLevel,
    );
  }

  createMap(
    mapId,
    playerOneSelectedCountriesContainerId,
    playerOneSelectedCountriesNumber,
    playerTwoSelectedCountriesContainerId,
    playerTwoSelectedCountriesNumber,
    playerMapLabel,
    latLon,
    defaultZoomLevel = 2.4,
  ) {
    document.getElementById(this.mapId).innerHTML = `<div
        id="map"
        style="
          background-color: #b8e6f7;
          width: 100vw;
          height: 100vh;
          position: fixed;
        "
      ></div>`;
    function centerMap(e) {
      this.map.panTo(e.latlng);
    }
    function zoomIn() {
      this.map.zoomIn();
    }

    function zoomOut() {
      this.map.zoomOut();
    }
    function reset() {
      this.map.fitBounds(WORLD_MAP_BOUNDS, { animate: false });
    }
    function gameRules() {
      this.gameRulesFunction();
    }
    const TILE_OPTIONS = { keepBuffer: 4 };
    const streetLayer = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      TILE_OPTIONS,
    );
    const natGeoWorldMap = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}",
      TILE_OPTIONS,
    );
    const openStreetMap = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      TILE_OPTIONS,
    );
    const worldTopoMap = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      TILE_OPTIONS,
    );
    const physicalMap = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}",
      TILE_OPTIONS,
    );
    const siteliteLayer = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      TILE_OPTIONS,
    );
    const baseMaps = {
      WorldStreetMap: streetLayer,
      NatGeoWorldMap: natGeoWorldMap,
      OpenStreetMap: openStreetMap,
      WorldTopoMap: worldTopoMap,
      PhysicalMap: physicalMap,
      Satellite: siteliteLayer,
    };
    this.map = L.map("map", {
      attributionControl: false,
      contextmenu: true,
      layers: [streetLayer],
      contextmenuItems: [
        {
          text:
            "📍 " +
            localization[model.worldCountries.language]["Center Map Here"],
          callback: centerMap,
          context: this,
        },
        "-",
        {
          text: "➕ " + localization[model.worldCountries.language]["Zoom In"],
          callback: zoomIn,
          context: this,
        },
        {
          text: "➖ " + localization[model.worldCountries.language]["Zoom Out"],
          callback: zoomOut,
          context: this,
        },
        {
          text: "🔍 " + localization[model.worldCountries.language]["Reset"],
          callback: reset,
          context: this,
        },
        "-",
        {
          text:
            "📝 " + localization[model.worldCountries.language]["Game Rules"],
          callback: gameRules,
          context: this,
        },
      ],
      minZoom: defaultZoomLevel,
      zoomSnap: 0.25,
      worldCopyJump: true,
      zoomAnimation: true,
      zoomAnimationThreshold: 2,
      fullscreenControl: true,
      fullscreenControlOptions: {
        position: "topleft",
        title: "Full Screen",
        titleCancel: "Exit Fullscreen Mode",
        forceSeparateButton: false,
        forcePseudoFullscreen: false,
        addFullScreen: true,
        zoomResetFunction: reset.bind(this),
      },
      maxBounds: [
        [85.1217211716937, 270.48437500000003],
        [-86.37146534864254, -250.27343750000003],
      ],
    })
      .fitWorld()
      .setView(latLon, defaultZoomLevel);
    L.control.layers(baseMaps).setPosition("topleft").addTo(this.map);
    L.Control.playerOneScoreField = L.Control.extend({
      onAdd: function (map) {
        const playerOneScoreField = L.DomUtil.create("div");
        playerOneScoreField.id = "player-one-score-field";
        playerOneScoreField.style.backgroundColor = "rgba(255, 255, 255, 0.7)";
        playerOneScoreField.style.boxShadow =
          "0 2px 8px rgba(15, 23, 42, 0.25), inset 0 2px 0 #5b8def";
        playerOneScoreField.style.paddingRight = "3px";
        playerOneScoreField.style.width = "50px";
        playerOneScoreField.classList.add("text-center");
        playerOneScoreField.style.paddingLeft = "3px";
        playerOneScoreField.style.paddingTop = "2px";
        playerOneScoreField.style.paddingBottom = "2px";
        playerOneScoreField.style.fontSize = "0.7rem";
        playerOneScoreField.style.borderRadius = "5px";
        playerOneScoreField.style.fontWeight = "700";
        playerOneScoreField.style.marginTop = "5px";
        playerOneScoreField.style.color = "green";
        playerOneScoreField.textContent = "🏅 0";
        playerOneScoreField.title =
          localization[model.worldCountries.language]["Score"];
        watchScoreField(playerOneScoreField);
        return playerOneScoreField;
      },
      onRemove: function (map) {},
    });
    L.control.playeronescorefield = function (opts) {
      return new L.Control.playerOneScoreField(opts);
    };
    L.control.playeronescorefield({ position: "topleft" }).addTo(this.map);
    L.Control.PlayerOneCountriesField = L.Control.extend({
      gameConfiguration: this.gameConfiguration,
      cleanFunction: this.cleanSelection.bind(this),
      undoFunction: this.undoLastSelection.bind(this),
      randomFunction: this.reandomCountriesSelection.bind(this),
      onAdd: function (map) {
        const container = L.DomUtil.create("div");
        container.id = playerOneSelectedCountriesContainerId;
        container.classList.add("text-center");
        container.style.width = "50px";
        container.style.paddingTop = "1px";
        container.style.backgroundColor = "rgba(255, 255, 255, 0.7)";
        container.style.borderRadius = "5px";
        container.style.overflow = "hidden";
        container.style.boxShadow =
          "0 2px 8px rgba(15, 23, 42, 0.25), inset 0 2px 0 #5b8def";
        const userIconContainer = L.DomUtil.create("span");
        userIconContainer.textContent = "🧑";
        const userCountriesNumber = L.DomUtil.create("span");
        userCountriesNumber.style.marginLeft = "5px";
        userCountriesNumber.id = playerOneSelectedCountriesNumber;
        userCountriesNumber.style.fontWeight = "700";
        userCountriesNumber.style.color = "#1e3a8a";
        userCountriesNumber.textContent = "0";
        container.appendChild(userIconContainer);
        container.appendChild(userCountriesNumber);
        const addHoverTint = (element) => {
          element.style.transition = "background-color 0.2s ease";
          element.addEventListener("mouseover", () => {
            element.style.backgroundColor = "rgba(37, 99, 235, 0.15)";
          });
          element.addEventListener("mouseout", () => {
            element.style.backgroundColor = "transparent";
          });
        };
        const random = L.DomUtil.create("div");
        random.style.height = "23px";
        random.style.display = "flex";
        random.style.justifyContent = "center";
        random.style.alignItems = "center";
        random.style.cursor = "pointer";
        random.title =
          localization[model.worldCountries.language][
            "Random Countries Selection"
          ];
        random.id = "random-user-countries-selection";
        random.style.borderTop = "1px solid rgba(100, 116, 139, 0.25)";
        random.textContent = "🎲";
        random.addEventListener("click", this.randomFunction);
        addHoverTint(random);
        const undo = L.DomUtil.create("div");
        undo.style.height = "23px";
        undo.style.display = "flex";
        undo.style.justifyContent = "center";
        undo.style.alignItems = "center";
        undo.style.cursor = "pointer";
        undo.title =
          localization[model.worldCountries.language][
            "Undo Last Country Alliance Selection"
          ];
        undo.id = "undo-user-countries-selection";
        undo.style.borderTop = "1px solid rgba(100, 116, 139, 0.25)";
        undo.textContent = "↩️";
        undo.style.display = "none";
        undo.addEventListener("click", this.undoFunction);
        addHoverTint(undo);
        const clean = L.DomUtil.create("div");
        clean.style.height = "23px";
        clean.style.display = "flex";
        clean.style.justifyContent = "center";
        clean.style.alignItems = "center";
        clean.style.cursor = "pointer";
        clean.title = localization[model.worldCountries.language]["Clean"];
        clean.id = "clean-user-countries-selection";
        clean.style.borderTop = "1px solid rgba(100, 116, 139, 0.25)";
        clean.textContent = "🗑️";
        clean.addEventListener("click", this.cleanFunction);
        addHoverTint(clean);
        container.insertAdjacentHTML(
          "beforeend",
          this.gameConfiguration.countriesUnionsHtml,
        );
        container.appendChild(random);
        container.appendChild(undo);
        container.appendChild(clean);
        const sound = L.DomUtil.create("div");
        sound.id = "sound-map-button";
        sound.setAttribute("role", "button");
        sound.style.height = "23px";
        sound.style.display = "none";
        sound.style.justifyContent = "center";
        sound.style.alignItems = "center";
        sound.style.cursor = "pointer";
        sound.style.borderTop = "1px solid rgba(100, 116, 139, 0.25)";
        sound.addEventListener("click", (e) => {
          e.stopPropagation();
          setSoundEnabled(!isSoundEnabled());
        });
        addHoverTint(sound);
        container.appendChild(sound);
        queueMicrotask(() => document.dispatchEvent(new Event("soundchange")));
        return container;
      },
      onRemove: function (map) {},
    });
    L.control.playerOneCountriesField = function (opts) {
      return new L.Control.PlayerOneCountriesField(opts);
    };
    L.control.playerOneCountriesField({ position: "topleft" }).addTo(this.map);
    L.Control.MessageField = L.Control.extend({
      onAdd: function (map) {
        const messageField = L.DomUtil.create("div");
        messageField.id = "countries-battle-game-message";
        messageField.classList.add("text-center");
        messageField.style.backgroundColor = "rgba(255, 255, 255, 0.88)";
        messageField.style.backdropFilter = "blur(8px)";
        messageField.style.webkitBackdropFilter = "blur(8px)";
        messageField.style.border = "rgba(0, 0, 0, 0.2) 0px solid";
        messageField.style.color = "#1e293b";
        messageField.style.fontWeight = "600";
        messageField.style.letterSpacing = "0.01em";
        messageField.style.fontSize = "0.8rem";
        messageField.style.padding = "3px";
        messageField.style.width = "100%";
        messageField.style.marginTop = "0px";
        messageField.style.overflow = "auto";
        messageField.style.borderBottomLeftRadius = "10px";
        messageField.style.borderBottomRightRadius = "10px";
        messageField.style.fontFamily =
          "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
        messageField.style.transition = "box-shadow 0.25s ease";
        const accentByEmoji = [
          ["🎯", "#22c55e"],
          ["⛔", "#94a3b8"],
          ["💣", "#ef4444"],
          ["⚠️", "#eab308"],
          ["🎁", "#800080"],
          ["💎", "#00FFFF"],
        ];
        const setAccent = () => {
          const text = messageField.textContent.trimStart();
          const match = accentByEmoji.find(([emoji]) => text.startsWith(emoji));
          const color = match ? match[1] : "#5b8def";
          messageField.style.boxShadow = `0 4px 16px rgba(15, 23, 42, 0.25), inset 0 -3px 0 ${color}`;
        };
        new MutationObserver(setAccent).observe(messageField, {
          childList: true,
          characterData: true,
          subtree: true,
        });
        const shiftSideCorners = () => {
          if (!messageField.isConnected) return;
          const probe = messageField.cloneNode(false);
          probe.textContent = "A";
          probe.style.visibility = "hidden";
          probe.style.position = "absolute";
          messageField.parentNode.appendChild(probe);
          const oneLine = probe.offsetHeight;
          probe.remove();
          const extra = Math.max(0, messageField.offsetHeight - oneLine);
          ["topleft", "topright"].forEach((corner) => {
            const el = map._controlCorners[corner];
            el.style.transition = "transform 0.2s ease";
            el.style.transform = extra ? `translateY(${extra}px)` : "";
          });
        };
        new ResizeObserver(shiftSideCorners).observe(messageField);
        messageField.textContent =
          localization[model.worldCountries.language][
            "Choose one alliance from four countries"
          ];
        return messageField;
      },

      onRemove: function (map) {},
    });
    L.control.messagefield = function (opts) {
      return new L.Control.MessageField(opts);
    };
    L.control.messagefield({ position: "topcenter" }).addTo(this.map);
    if (this.gameConfiguration.gameMode === "user") {
      L.Control.OpponentConnectionField = L.Control.extend({
        onAdd: function (map) {
          const opponentConnectionField = L.DomUtil.create("div");
          opponentConnectionField.id = "opponent-connection-field";
          opponentConnectionField.style.backgroundColor = "white";
          opponentConnectionField.style.boxShadow =
            "0 2px 5px #00000080, inset 0 2px 10px #0000001f";
          opponentConnectionField.style.paddingRight = "3px";
          opponentConnectionField.style.paddingLeft = "3px";
          opponentConnectionField.style.fontSize = "0.5rem";
          opponentConnectionField.style.opacity = "0.7";
          opponentConnectionField.style.borderRadius = "2px";
          opponentConnectionField.style.fontWeight = "bolder";
          opponentConnectionField.style.marginTop = "10px";
          const opponentConnectionIndicator = L.DomUtil.create("span");
          opponentConnectionIndicator.id = "opponent-connection-indicator";
          opponentConnectionIndicator.style.borderRadius = "50%";
          opponentConnectionIndicator.style.border = "1px solid grey";
          opponentConnectionIndicator.style.marginRight = "3px";
          opponentConnectionIndicator.style.boxShadow =
            "0 2px 5px #00000080, inset 0 2px 10px #0000001f";
          opponentConnectionIndicator.style.width = "7px";
          opponentConnectionIndicator.style.height = "7px";
          opponentConnectionIndicator.style.verticalAlign = "middle";
          opponentConnectionIndicator.style.display = "inline-block";
          opponentConnectionIndicator.style.backgroundColor = "red";
          const opponentConnectionText = L.DomUtil.create("span");
          opponentConnectionText.id = "opponent-connection-text";
          opponentConnectionText.style.color = "red";
          opponentConnectionText.textContent =
            localization[model.worldCountries.language][
              "Opponent is not online"
            ];
          opponentConnectionField.appendChild(opponentConnectionIndicator);
          opponentConnectionField.appendChild(opponentConnectionText);
          return opponentConnectionField;
        },
        onRemove: function (map) {},
      });
      L.control.opponentconnectionfield = function (opts) {
        return new L.Control.OpponentConnectionField(opts);
      };
      L.control
        .opponentconnectionfield({ position: "topcenter" })
        .addTo(this.map);
      L.Control.Chat = L.Control.extend({
        onAdd: function (map) {
          return takeChatForMap();
        },
        onRemove: function (map) {},
      });
      L.control.chat = function (opts) {
        return new L.Control.Chat(opts);
      };
      L.control.chat({ position: "bottomcenter" }).addTo(this.map);
    }
    L.Control.MapField = L.Control.extend({
      gameConfiguration: this.gameConfiguration,
      onAdd: function (map) {
        const container = L.DomUtil.create("div");
        container.style.marginTop = "15px";
        container.style.opacity = "0.7";
        container.style.filter = "drop-shadow(0 2px 3px #00000080)";
        const timerFieldContainer = L.DomUtil.create("div");
        timerFieldContainer.id = "timer-field-container";
        timerFieldContainer.style.display = "none";
        timerFieldContainer.style.backgroundColor = "white";
        timerFieldContainer.style.borderRadius = "0 0 3px 3px";
        timerFieldContainer.style.padding = "0 6px";
        const timerFieldTimer = L.DomUtil.create("span");
        timerFieldTimer.textContent = "⏱️";
        const timerField = L.DomUtil.create("span");
        timerField.id = "timer-field";
        timerField.style.fontSize = "0.65rem";
        timerField.style.fontWeight = "700";
        timerField.style.fontVariantNumeric = "tabular-nums";
        timerField.style.color = "green";
        timerField.textContent = "60";
        timerField.style.verticalAlign = "middle";
        timerField.style.paddingLeft = "3px";
        timerFieldContainer.appendChild(timerFieldTimer);
        timerFieldContainer.appendChild(timerField);
        const mapFiled = L.DomUtil.create("div");
        mapFiled.id = "map-field";
        mapFiled.style.display = "block";
        container.style.textAlign = "center";
        mapFiled.style.backgroundColor = "white";
        mapFiled.style.borderRadius = "3px 3px 0 0";
        mapFiled.style.borderBottom = `2px solid ${mapFieldAccent(
          playerMapLabel,
          this.gameConfiguration.gameMode,
        )}`;
        mapFiled.style.padding = "0 6px";
        mapFiled.style.fontSize = "0.6rem";
        mapFiled.style.fontWeight = "700";
        mapFiled.style.letterSpacing = "0.03em";
        mapFiled.style.color = "darkblue";
        mapFiled.textContent =
          "🗺️ " + localization[model.worldCountries.language][playerMapLabel];
        container.appendChild(mapFiled);
        container.appendChild(timerFieldContainer);
        return container;
      },
      onRemove: function (map) {},
    });
    L.control.mapfield = function (opts) {
      return new L.Control.MapField(opts);
    };
    L.control.mapfield({ position: "topcenter" }).addTo(this.map);
    L.Control.SelectedCountryField = L.Control.extend({
      onAdd: function (map) {
        const selectedCountryField = L.DomUtil.create("div");
        selectedCountryField.id = "selected-country-field";
        selectedCountryField.style.backgroundColor = "white";
        selectedCountryField.style.boxShadow =
          "0 2px 5px #00000080, inset 0 2px 10px #0000001f";
        selectedCountryField.style.paddingRight = "3px";
        selectedCountryField.style.paddingLeft = "3px";
        selectedCountryField.style.paddingTop = "3px";
        selectedCountryField.style.textAlign = "center";
        selectedCountryField.style.paddingBottom = "3px";
        selectedCountryField.style.maxWidth = "200px";
        selectedCountryField.style.fontSize = "0.7rem";
        selectedCountryField.style.opacity = "0.7";
        selectedCountryField.style.borderRadius = "3px";
        selectedCountryField.style.fontWeight = "bolder";
        selectedCountryField.style.marginTop = "10px";
        selectedCountryField.style.color = "darkblue";
        selectedCountryField.innerHTML = "";
        return selectedCountryField;
      },
      onRemove: function (map) {},
    });
    L.control.selectedcountryfield = function (opts) {
      return new L.Control.SelectedCountryField(opts);
    };
    L.control.selectedcountryfield({ position: "topcenter" }).addTo(this.map);
    L.Control.CountriesField = L.Control.extend({
      onAdd: function (map) {
        const countriesField = L.DomUtil.create("div");
        countriesField.id = "countries-field";
        countriesField.style.backgroundColor = "white";
        countriesField.style.color = "darkblue";
        countriesField.style.boxShadow =
          "0 2px 5px #00000080, inset 0 2px 10px #0000001f";
        countriesField.style.paddingRight = "3px";
        countriesField.style.paddingLeft = "3px";
        countriesField.style.opacity = "0.7";
        countriesField.style.borderRadius = "2px";
        countriesField.style.fontWeight = "bolder";
        countriesField.style.fontSize = "0.5rem";
        countriesField.style.marginTop = "35px";
        countriesField.textContent =
          "🌍 " +
          localization[model.worldCountries.language]["Available Countries:"] +
          " ";
        const countriesNumberField = L.DomUtil.create("span");
        countriesNumberField.id = "countries-number-field";
        countriesField.appendChild(countriesNumberField);
        return countriesField;
      },
      onRemove: function (map) {},
    });
    L.control.countriesfield = function (opts) {
      return new L.Control.CountriesField(opts);
    };
    L.control.countriesfield({ position: "topright" }).addTo(this.map);
    L.Control.BonusCountriesField = L.Control.extend({
      onAdd: function (map) {
        const bonusCountriesField = L.DomUtil.create("div");
        bonusCountriesField.id = "bonus-countries-field";
        bonusCountriesField.style.backgroundColor = "white";
        bonusCountriesField.style.color = "darkblue";
        bonusCountriesField.style.boxShadow =
          "0 2px 5px #00000080, inset 0 2px 10px #0000001f";
        bonusCountriesField.style.paddingRight = "3px";
        bonusCountriesField.style.paddingLeft = "3px";
        bonusCountriesField.style.opacity = "0.7";
        bonusCountriesField.style.borderRadius = "2px";
        bonusCountriesField.style.fontWeight = "bolder";
        bonusCountriesField.style.fontSize = "0.5rem";
        bonusCountriesField.style.marginTop = "10px";
        bonusCountriesField.textContent =
          "🎁 " +
          localization[model.worldCountries.language]["Bonus Countries"] +
          ": ";
        const bonusCountriesNumberField = L.DomUtil.create("span");
        bonusCountriesNumberField.id = "bonus-countries-number-field";
        bonusCountriesField.appendChild(bonusCountriesNumberField);
        return bonusCountriesField;
      },
      onRemove: function (map) {},
    });
    L.control.bonuscountriesfield = function (opts) {
      return new L.Control.BonusCountriesField(opts);
    };
    L.control.bonuscountriesfield({ position: "topright" }).addTo(this.map);
    L.Control.PlayButton = L.Control.extend({
      playFunction: this.playGameHandler.bind(this),
      onAdd: function (map) {
        const playButton = L.DomUtil.create("button");
        playButton.classList.add("btn");
        playButton.classList.add("btn-sm");
        playButton.classList.add("btn-danger");
        playButton.classList.add("guess-country-game-play");
        playButton.classList.add("rounded-pill");
        playButton.style.marginTop = "12px";
        playButton.style.marginBottom = "6px";
        playButton.style.paddinTop = "0.35rem";
        playButton.style.paddinBottom = "0.35rem";
        playButton.style.fontSize = "0.75rem";
        playButton.style.boxShadow =
          "0 2px 5px #00000080, inset 0 2px 10px #0000001f";
        playButton.disabled = true;
        playButton.textContent =
          "🕹️ " + localization[model.worldCountries.language]["Play"];
        playButton.addEventListener("click", this.playFunction);
        return playButton;
      },

      onRemove: function (map) {},
    });
    L.control.playbutton = function (opts) {
      return new L.Control.PlayButton(opts);
    };
    L.control.playbutton({ position: "topright" }).addTo(this.map);
    L.Control.FinishButton = L.Control.extend({
      finishFunction: this.finishGameHandler.bind(this, true, false),
      onAdd: function (map) {
        const finishButton = L.DomUtil.create("button");
        finishButton.classList.add("btn");
        finishButton.classList.add("btn-sm");
        finishButton.classList.add("btn-primary");
        finishButton.classList.add("guess-country-game-finish");
        finishButton.classList.add("rounded-pill");
        finishButton.style.marginTop = "8px";
        finishButton.style.fontSize = "0.75rem";
        finishButton.style.marginBottom = "7px";
        finishButton.style.boxShadow =
          "0 2px 5px #00000080, inset 0 2px 10px #0000001f";
        finishButton.style.paddinTop = "0.35rem";
        finishButton.style.paddinBottom = "0.35rem";
        finishButton.textContent =
          localization[model.worldCountries.language]["Finish"];
        finishButton.addEventListener("click", this.finishFunction);
        return finishButton;
      },
      onRemove: function (map) {},
    });
    L.control.finishbutton = function (opts) {
      return new L.Control.FinishButton(opts);
    };
    L.control.finishbutton({ position: "topright" }).addTo(this.map);
    L.Control.GameRulesButton = L.Control.extend({
      gameRulesFunction: this.gameRulesFunction.bind(this),
      onAdd: function (map) {
        const gameRulesButton = L.DomUtil.create("button");
        gameRulesButton.classList.add("btn");
        gameRulesButton.classList.add("btn-sm");
        gameRulesButton.classList.add("btn-secondary");
        gameRulesButton.classList.add("guess-country-game-rules");
        gameRulesButton.classList.add("rounded-pill");
        gameRulesButton.style.marginTop = "7px";
        gameRulesButton.style.fontSize = "0.75rem";
        gameRulesButton.style.marginBottom = "7px";
        gameRulesButton.style.boxShadow =
          "0 2px 5px #00000080, inset 0 2px 10px #0000001f";
        gameRulesButton.style.paddinTop = "0.35rem";
        gameRulesButton.style.paddinBottom = "0.35rem";
        gameRulesButton.textContent =
          localization[model.worldCountries.language]["Rules"];
        gameRulesButton.addEventListener("click", this.gameRulesFunction);
        return gameRulesButton;
      },
      onRemove: function (map) {},
    });
    L.control.gamerulesbutton = function (opts) {
      return new L.Control.GameRulesButton(opts);
    };
    L.control.gamerulesbutton({ position: "topright" }).addTo(this.map);
    L.Control.AvailableCountriesPanel = L.Control.extend({
      gameConfiguration: this.gameConfiguration,
      onAdd: function (map) {
        const availableCountriesPanel = L.DomUtil.create("div");
        availableCountriesPanel.id = "available-countries-panel";
        availableCountriesPanel.classList.add("not-displayed");
        availableCountriesPanel.style.backgroundColor = "white";
        availableCountriesPanel.style.opacity = "0.85";
        availableCountriesPanel.style.borderRadius = "3px";
        availableCountriesPanel.style.padding = "2px 5px";
        availableCountriesPanel.style.width = "fit-content";
        availableCountriesPanel.style.overflow = "hidden";
        availableCountriesPanel.style.marginTop = "10px";
        availableCountriesPanel.style.letterSpacing = "0.03em";
        availableCountriesPanel.style.color = "darkblue";
        const accent = mapFieldAccent(
          "Opponent Map",
          this.gameConfiguration.gameMode,
        );
        const availableCountriesHeader = `<div class="text-center" style="border-bottom:2px solid ${accent}; margin-bottom:2px;"><span style="font-size:0.7rem; font-weight:bold;">🌍 ${
          localization[model.worldCountries.language]["Available Countries:"]
        }</span></div>`;
        availableCountriesPanel.insertAdjacentHTML(
          "beforeend",
          availableCountriesHeader,
        );
        const availableCountriesPanelContent = L.DomUtil.create("div");
        availableCountriesPanelContent.id = "available-countries-panel-content";
        availableCountriesPanel.appendChild(availableCountriesPanelContent);

        return availableCountriesPanel;
      },
      onRemove: function (map) {},
    });
    L.control.availablecountriespanel = function (opts) {
      return new L.Control.AvailableCountriesPanel(opts);
    };
    L.control
      .availablecountriespanel({ position: "topcenter" })
      .addTo(this.map);
    L.Control.HintsPanel = L.Control.extend({
      onAdd: function (map) {
        const hintsPanel = L.DomUtil.create("div");
        hintsPanel.id = "hints-panel";
        hintsPanel.classList.add("not-displayed");
        hintsPanel.style.backgroundColor = "white";
        hintsPanel.style.opacity = "0.7";
        hintsPanel.style.width = "fit-content";
        hintsPanel.style.maxWidth = "220px";
        hintsPanel.style.minWidth = "100px";
        hintsPanel.style.borderRadius = "3px";
        hintsPanel.style.boxShadow =
          "0 2px 5px #00000080, inset 0 2px 10px #0000001f";
        hintsPanel.style.marginTop = "10px";
        hintsPanel.style.padding = "3px";
        hintsPanel.style.overflow = "hidden";
        hintsPanel.style.fontSize = "0.7rem;";
        const hintsPanelsHeader = `<div class="text-center" style="border-bottom:1px dashed black; margin-bottom:2px;"><span style="font-size:0.75rem;font-weight:bold;">💡 ${
          localization[model.worldCountries.language]["Hints:"]
        }</span></div>`;
        hintsPanel.insertAdjacentHTML("beforeend", hintsPanelsHeader);
        const hintsPanelContent = L.DomUtil.create("div");
        hintsPanelContent.id = "hints-panel-content";
        hintsPanel.appendChild(hintsPanelContent);

        return hintsPanel;
      },
      onRemove: function (map) {},
    });
    L.control.hintspanel = function (opts) {
      return new L.Control.HintsPanel(opts);
    };
    L.control.hintspanel({ position: "topcenter" }).addTo(this.map);
    L.Control.GuessedCountryAlliancePanel = L.Control.extend({
      onAdd: function (map) {
        const guessedCountryAlliancePanel = L.DomUtil.create("div");
        guessedCountryAlliancePanel.id = "guessed-country-alliance-panel";
        guessedCountryAlliancePanel.classList.add("not-displayed");
        guessedCountryAlliancePanel.style.backgroundColor = "white";
        guessedCountryAlliancePanel.style.opacity = "0.9";
        guessedCountryAlliancePanel.style.width = "fit-content";
        guessedCountryAlliancePanel.style.borderRadius = "3px";
        guessedCountryAlliancePanel.style.boxShadow =
          "0 2px 5px #00000080, inset 0 2px 10px #0000001f";
        guessedCountryAlliancePanel.style.marginTop = "10px";
        guessedCountryAlliancePanel.style.padding = "5px";
        guessedCountryAlliancePanel.style.overflow = "hidden";
        guessedCountryAlliancePanel.style.fontSize = "0.7rem;";
        guessedCountryAlliancePanel.style.border = "3px solid white";
        const guessedCountryAlliancePanelHeader = `<div id="guessed-country-alliance-header" class="text-center"><span style="font-size:0.75rem;font-weight:bold;color:green;">👏 ${
          localization[model.worldCountries.language]["Congratulations!"]
        }</span></div>`;
        guessedCountryAlliancePanel.insertAdjacentHTML(
          "beforeend",
          guessedCountryAlliancePanelHeader,
        );
        const guessedCountryAlliancePanelContent = L.DomUtil.create("div");
        guessedCountryAlliancePanelContent.classList.add("text-center");
        guessedCountryAlliancePanelContent.id =
          "guessed-country-alliance-panel-content";
        guessedCountryAlliancePanel.appendChild(
          guessedCountryAlliancePanelContent,
        );

        return guessedCountryAlliancePanel;
      },
      onRemove: function (map) {},
    });
    L.control.guessedcountryalliancepanel = function (opts) {
      return new L.Control.GuessedCountryAlliancePanel(opts);
    };
    L.control
      .guessedcountryalliancepanel({ position: "topcenter" })
      .addTo(this.map);
    L.Control.playerTwoScoreField = L.Control.extend({
      gameConfiguration: this.gameConfiguration,
      onAdd: function (map) {
        const playerTwoScoreField = L.DomUtil.create("div");
        playerTwoScoreField.id = "player-two-score-field";
        playerTwoScoreField.style.backgroundColor = "rgba(255, 255, 255, 0.7)";
        const opponentAccent =
          this.gameConfiguration.gameMode === "computer"
            ? "#8b5cf6"
            : "#f97316";
        playerTwoScoreField.style.boxShadow = `0 2px 8px rgba(15, 23, 42, 0.25), inset 0 2px 0 ${opponentAccent}`;
        playerTwoScoreField.style.paddingRight = "3px";
        playerTwoScoreField.style.width = "50px";
        playerTwoScoreField.classList.add("text-center");
        playerTwoScoreField.style.paddingLeft = "3px";
        playerTwoScoreField.style.paddingTop = "2px";
        playerTwoScoreField.style.paddingBottom = "2px";
        playerTwoScoreField.style.marginTop = "4px";
        playerTwoScoreField.style.fontSize = "0.7rem";
        playerTwoScoreField.style.borderRadius = "5px";
        playerTwoScoreField.style.fontWeight = "700";
        playerTwoScoreField.style.color = "green";
        playerTwoScoreField.textContent = "🏅 0";
        playerTwoScoreField.title =
          localization[model.worldCountries.language]["Score"];
        watchScoreField(playerTwoScoreField);
        return playerTwoScoreField;
      },
      onRemove: function (map) {},
    });
    L.control.playertwoscorefield = function (opts) {
      return new L.Control.playerTwoScoreField(opts);
    };
    L.control.playertwoscorefield({ position: "topright" }).addTo(this.map);
    L.Control.PlayerTwoCountriesField = L.Control.extend({
      gameConfiguration: this.gameConfiguration,
      onAdd: function (map) {
        const container = L.DomUtil.create("div");
        container.id = playerTwoSelectedCountriesContainerId;
        container.classList.add("text-center");
        container.style.width = "50px";
        container.style.paddingTop = "1px";
        container.style.marginTop = "5px";
        container.style.backgroundColor = "rgba(255, 255, 255, 0.7)";
        container.style.borderRadius = "5px";
        container.style.overflow = "hidden";
        const opponentAccent =
          this.gameConfiguration.gameMode === "computer"
            ? "#8b5cf6"
            : "#f97316";
        container.style.boxShadow = `0 2px 8px rgba(15, 23, 42, 0.25), inset 0 2px 0 ${opponentAccent}`;
        const userIconContainer = L.DomUtil.create("span");
        userIconContainer.style.marginTop = "1px";
        if (this.gameConfiguration.gameMode === "computer") {
          userIconContainer.textContent = "🤖";
        } else {
          userIconContainer.textContent = "👨🏻‍🦰";
        }
        const userCountriesNumber = L.DomUtil.create("span");
        userCountriesNumber.style.marginLeft = "5px";
        userCountriesNumber.id = playerTwoSelectedCountriesNumber;
        userCountriesNumber.style.fontWeight = "700";
        userCountriesNumber.style.color = "#1e3a8a";
        userCountriesNumber.textContent = "0";
        container.appendChild(userIconContainer);
        container.appendChild(userCountriesNumber);

        container.insertAdjacentHTML(
          "beforeend",
          this.gameConfiguration.countriesUnionsHtml,
        );
        return container;
      },
      onRemove: function (map) {},
    });
    L.control.playerTwoCountriesField = function (opts) {
      return new L.Control.PlayerTwoCountriesField(opts);
    };
    L.control.playerTwoCountriesField({ position: "topright" }).addTo(this.map);
    this.map.fitBounds(WORLD_MAP_BOUNDS, { animate: false });
  }

  setGame(gameInstanse) {
    this.game = gameInstanse;
  }

  setPlayerOne(playerOneInstance) {
    this.playerOne = playerOneInstance;
  }

  setPlayerTwo(playerTwoInstance) {
    this.playerTwo = playerTwoInstance;
  }

  cleanMap() {
    this.map.eachLayer(
      function (layer) {
        if (
          layer instanceof L.Marker ||
          layer instanceof L.Polyline ||
          layer instanceof L.Polygon ||
          layer instanceof L.GeoJSON ||
          layer instanceof L.LayerGroup ||
          layer instanceof L.FeatureGroup
        ) {
          this.map.removeLayer(layer);
        }
      }.bind(this),
    );
  }

  destroyMap() {
    if (this.map) {
      this.map.remove();
    }
    const mapElement = document.getElementById(this.mapId);
    if (mapElement) {
      mapElement.innerHTML = `<div
        id="map"
        style="
          background-color: #b8e6f7;
          width: 100vw;
          height: 100vh;
          position: fixed;
        "
      ></div>`;
    }
    this.map = null;
    this.mapId = null;
    this.gameConfiguration = null;
    this.game = null;
    this.playerOne = null;
    this.playerTwo = null;
    this.countriesNumber = null;
    this.countryBoundariesAndMarkersLayer = null;
  }

  cleanSelection() {
    this.playerOne.cleanSelection();
    const randomSection = document.getElementById(
      "random-user-countries-selection",
    );
    randomSection.style.display = "flex";
  }

  undoLastSelection() {
    this.playerOne.undoCountryUnionSelection();
  }

  reandomCountriesSelection() {
    this.playerOne.randomCountrySelection();
    const randomSection = document.getElementById(
      "random-user-countries-selection",
    );
    randomSection.style.display = "none";
    const cleanSection = document.getElementById(
      "clean-user-countries-selection",
    );
    cleanSection.style.display = "flex";
    if (window.gtag) gtag("event", "game_random_countries_selection");
  }

  exitFullScreen() {
    if (this.map && this.map._isFullscreen) {
      const control = this.map.fullscreenControl;
      if (
        !control._screenfull.isEnabled ||
        control.options.forcePseudoFullscreen
      ) {
        control.toggleFullScreen();
        return Promise.resolve();
      }
      return this.map.fullscreenControl._screenfull
        .exit()
        .then(() => this.map.invalidateSize())
        .catch(() => {});
    }
    return Promise.resolve();
  }
  gameRulesFunction() {
    if (this.game && this.game.started) {
      const gameRulesModal = document.getElementById("gameRulesModal");
      gameRulesModal.addEventListener(
        "shown.bs.modal",
        this.clearPlayerTimeout.bind(this),
        { once: true },
      );
      gameRulesModal.addEventListener(
        "hidden.bs.modal",
        this.setPlayerTimeout.bind(this),
        { once: true },
      );
    }
    this.game.showGameRules();
  }

  setPlayerTimeout() {
    const timerField = document.getElementById("timer-field");
    if (timerField) {
      this.playerOne.setHitTimeout(+timerField.textContent);
    }
  }
  clearPlayerTimeout() {
    if (
      this.playerOne.hitTimeoutIds &&
      this.playerOne.hitTimeoutIds.length != 0
    )
      this.playerOne.clearAllTimeouts(this.playerOne);
    if (
      this.playerOne.hitIntervalIds &&
      this.playerOne.hitIntervalIds.length != 0
    )
      this.playerOne.clearAllIntervals(this.playerOne);
  }

  finishGameHandler(useConfirm, deleteGameRoom) {
    if (useConfirm) {
      this.clearPlayerTimeout();
      const confirmExit = confirm(
        "❓ " +
          localization[model.worldCountries.language][
            "Are you sure you want to leave this game?"
          ],
      );
      if (confirmExit) {
        this.game.finishGame(deleteGameRoom);
      } else {
        if (this.game && this.game.started) this.setPlayerTimeout();
      }
    } else {
      this.game.finishGame(deleteGameRoom);
    }
  }

  setSelectedCountryFiledHtml(content) {
    const selectedCountryField = document.getElementById(
      "selected-country-field",
    );
    selectedCountryField.innerHTML = "";
    selectedCountryField.innerHTML = content;
  }

  setMapFiledLabel(label) {
    const mapField = document.getElementById("map-field");
    mapField.textContent =
      "🗺️ " + localization[model.worldCountries.language][label];
    const accent = mapFieldAccent(label, this.gameConfiguration.gameMode);
    mapField.style.borderBottomColor = accent;
    this.setTurnFrame(accent, label !== "Your Map");
  }

  setTurnFrame(accent, playerTurn) {
    try {
      const container = this.map.getContainer();
      let frame = document.getElementById("turn-frame");
      if (!frame || !container.contains(frame)) {
        frame = document.createElement("div");
        frame.id = "turn-frame";
        frame.style.cssText =
          "position:absolute; top:0; left:0; right:0; bottom:0; " +
          "pointer-events:none; z-index:640; transition:box-shadow 0.4s ease;";
        container.appendChild(frame);
      }
      const changed = this.turnFrameAccent !== accent;
      this.turnFrameAccent = accent;
      this.turnFramePlayerTurn = playerTurn;
      this.setTurnFrameUrgent(false);
      const reducedMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (
        changed &&
        playerTurn &&
        !reducedMotion &&
        typeof frame.animate === "function"
      ) {
        frame.animate(
          [
            {
              boxShadow: `inset 0 0 0 3px ${accent}, inset 0 0 18px ${accent}66`,
            },
            {
              boxShadow: `inset 0 0 0 7px ${accent}, inset 0 0 70px ${accent}cc`,
              offset: 0.3,
            },
            {
              boxShadow: `inset 0 0 0 3px ${accent}, inset 0 0 18px ${accent}66`,
            },
          ],
          { duration: 900, easing: "ease-out" },
        );
      }
    } catch (err) {}
  }

  setTurnFrameUrgent(urgent) {
    try {
      const frame = document.getElementById("turn-frame");
      if (!frame) return;
      if (this.turnFrameUrgentAnimation) {
        this.turnFrameUrgentAnimation.cancel();
        this.turnFrameUrgentAnimation = null;
      }
      this.turnFrameUrgent = urgent;
      if (urgent) {
        frame.style.boxShadow =
          "inset 0 0 0 3px #dc2626, inset 0 0 32px #dc262699";
        const reducedMotion = window.matchMedia?.(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        if (!reducedMotion && typeof frame.animate === "function") {
          this.turnFrameUrgentAnimation = frame.animate(
            [{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }],
            { duration: 1000, iterations: Infinity, easing: "ease-in-out" },
          );
        }
        return;
      }
      const accent = this.turnFrameAccent;
      if (!accent) return;
      frame.style.boxShadow = this.turnFramePlayerTurn
        ? `inset 0 0 0 3px ${accent}, inset 0 0 18px ${accent}66`
        : `inset 0 0 0 2px ${accent}99`;
    } catch (err) {}
  }

  showMapElement(elementId) {
    document.getElementById(elementId).classList.remove("not-displayed");
  }

  hideMapElement(elementId) {
    const element = document.getElementById(elementId);
    if (element) element.classList.add("not-displayed");
  }

  initSelectionCountriesMapView() {
    document.querySelector(".guess-country-game-play").disabled = true;
    const cleanSection = document.getElementById(
      "clean-user-countries-selection",
    );
    cleanSection.style.display = "none";
    const randomSection = document.getElementById(
      "random-user-countries-selection",
    );
    randomSection.style.display = "flex";
    const undoSelection = document.getElementById(
      "undo-user-countries-selection",
    );
    undoSelection.style.display = "none";
    document.getElementById("countries-number-field").textContent =
      this.countriesNumber;
    document.getElementById("bonus-countries-number-field").textContent =
      this.gameConfiguration.bonusCountries;
    document.getElementById("hints-panel").classList.add("not-displayed");
    const selectedCountryField = document.getElementById(
      "selected-country-field",
    );
    selectedCountryField.classList.remove("not-displayed");
    selectedCountryField.style.opacity = "0.7";
    selectedCountryField.style.minWidth = "";
    document
      .getElementById("available-countries-panel")
      .classList.add("not-displayed");
  }

  initStartPlayMapView() {
    document.querySelector(".guess-country-game-play").disabled = true;
    const cleanSection = document.getElementById(
      "clean-user-countries-selection",
    );
    cleanSection.style.display = "none";
    const randomSection = document.getElementById(
      "random-user-countries-selection",
    );
    randomSection.style.display = "none";
    const undoSelection = document.getElementById(
      "undo-user-countries-selection",
    );
    undoSelection.style.display = "none";
    document.getElementById("sound-map-button").style.display = "flex";
    document.getElementById("countries-number-field").textContent =
      this.countriesNumber;
    document.getElementById("bonus-countries-number-field").textContent =
      this.gameConfiguration.bonusCountries;
    document.getElementById("hints-panel").classList.add("not-displayed");
    document
      .getElementById("available-countries-panel")
      .classList.add("not-displayed");
    document
      .getElementById("selected-country-field")
      .classList.add("not-displayed");
    this.map.fitBounds(WORLD_MAP_BOUNDS, { animate: false });
  }

  playGameHandler() {
    this.game.startGame();
  }
}
