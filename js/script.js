const redIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});
const yellowIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-yellow.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});
const greenIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

// 1. Initialize the map centered on UMS campus
const map = L.map('map').setView([6.0353, 116.1178], 15);

// 2. Add the OpenStreetMap base layer
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

// Fetch the OKU data from our GeoJSON file and add it to the map
fetch('data/oku.json')
    .then(response => response.json())
    .then(data => {
        L.geoJSON(data, {
            // 1. Assign the icon based on category
            pointToLayer: function (feature, latlng) {
                let selectedIcon = redIcon; // Default to red if category isn't recognized

                if (feature.properties.markerColor === "yellow"){
                    selectedIcon = yellowIcon;
                }
                else if (feature.properties.markerColor === "green"){
                         selectedIcon = greenIcon;
                }
                else if (feature.properties.markerColor === "red"){
                         selectedIcon = redIcon;
                }

                return L.marker(latlng, { icon: selectedIcon });
            },
            // 2. Keep the popup logic the same
            onEachFeature: function (feature, layer) {
                if (feature.properties && feature.properties.name) {
                    let popupContent = '<strong>' + feature.properties.name + '</strong><br/>';
                    popupContent += '<em>' + feature.properties.category + '</em><br/><br/>';
                    popupContent += feature.properties.details;

                    layer.bindPopup(popupContent);
                }
            }
        }).addTo(map);
    })
    .catch(error => console.error('Error loading OKU data:', error));
