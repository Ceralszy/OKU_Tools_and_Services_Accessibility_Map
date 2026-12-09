const redIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

// 1. Initialize the map centered on UMS campus
// 1. Define the corners of the invisible wall (SouthWest and NorthEast)
// These match the straight hole you cut in the mask
const southWest = L.latLng(6.0259, 116.1078);
const northEast = L.latLng(6.0570, 116.1396);
const bounds = L.latLngBounds(southWest, northEast);

// Detect if the user is on a mobile device (screen width less than 768px)
let isMobile = window.innerWidth < 768;

// Assign zoom levels dynamically based on the device
let startingZoom = isMobile ? 16 : 17;
let minimumZoom = isMobile ? 15 : 16;  // Allows zooming out one extra step on phones

// 2. Initialize the map with the restrictions applied
const map = L.map('map', {
    center: [6.0414, 116.1237],
    zoom: startingZoom,         // Uses the dynamic variable
    maxBounds: bounds,
    maxBoundsViscosity: 1.0,
    minZoom: minimumZoom,       // Uses the dynamic variable
    maxZoom: 19
});

// 2. Add the OpenStreetMap base layer
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

// 1. Define the outer boundary (the entire world)
const worldCoordinates = [
    [-90, -180],
    [90, -180],
    [90, 180],
    [-90, 180]
];

// 2. Define the inner boundary (the "hole" showing UMS)
// Note: Leaflet polygons use [Latitude, Longitude]
const umsBoundary = [
    [6.0220, 116.1040], // Pushed further South-West
    [6.0600, 116.1040], // Pushed further North-West
    [6.0600, 116.1430], // Pushed further North-East
    [6.0220, 116.1430]  // Pushed further South-East
];

// 3. Draw the mask over the map
L.polygon([worldCoordinates, umsBoundary], {
    color: '#333',       // Adds a dark border line around the UMS cutout
    weight: 2,           // Thickness of the border line
    fillColor: '#ffffff',// The color covering the rest of the world (white)
    fillOpacity: 1       // 1 = completely solid, 0 = invisible
}).addTo(map);

// --- NEW HELPER FUNCTIONS ---
// 1. Automatically converts raw text (e.g. "4 Ramp, 1 Lif") into colored icon badges
function createBadges(text) {
    if (!text) return '';
    let items = text.split(/,|&/).map(s => s.trim()).filter(s => s);
    let badgesHTML = '<div class="badge-container">';

    items.forEach(item => {
        let lower = item.toLowerCase();
        let color = '#eeeeee';
        let icon = '';

        if (lower.includes('tactile')) { color = '#e5e1a7'; icon = '<i class="fa-solid fa-shoe-prints"></i>'; } // Yellow
        else if (lower.includes('ramp')) { color = '#e5a7a7'; icon = '<i class="fa-brands fa-accessible-icon"></i>'; } // Red
        else if (lower.includes('tandas')) { color = '#a7cae5'; icon = '<i class="fa-solid fa-restroom"></i>'; } // Blue
        else if (lower.includes('lif')) { color = '#dca7e5'; icon = '<i class="fa-solid fa-elevator"></i>'; } // Purple
        else if (lower.includes('parking')) { color = '#c8e5a7'; icon = '<i class="fa-solid fa-square-parking"></i>'; } // Green

        badgesHTML += `<span class="facility-badge" style="background-color: ${color};">${icon} ${item}</span>`;
    });

    badgesHTML += '</div>';
    return badgesHTML;
}

// 2. Makes the image carousels scroll left and right (with infinite loop)
window.scrollCarousel = function(btn, direction) {
    const container = btn.parentElement.querySelector('.carousel-container');
    const scrollAmount = container.clientWidth;
    const maxScroll = container.scrollWidth - container.clientWidth;

    if (direction === 1) {
        // Right arrow clicked: If at the very end, loop back to start
        if (container.scrollLeft >= maxScroll - 5) {
            container.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
            container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        }
    } else {
        // Left arrow clicked: If at the very beginning, loop to the end
        if (container.scrollLeft <= 5) {
            container.scrollTo({ left: maxScroll, behavior: 'smooth' });
        } else {
            container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
        }
    }
};
// --- END HELPER FUNCTIONS ---


// Fetch the OKU data from our GeoJSON file and add it to the map
// Variable to store our map markers so we can clear/redraw them when filtering
let geojsonLayer;

// Fetch the OKU data from our GeoJSON file and add it to the map
fetch('data/oku.json')
    .then(response => response.json())
    .then(data => {

        // Wrap the map rendering in a function we can trigger on button clicks
        window.renderMarkers = function() {

            // 1. Clear existing markers off the map if they exist
            if (geojsonLayer) {
                map.removeLayer(geojsonLayer);
            }

            // 2. Check which buttons are currently active in the HTML
            const checkedFilters = Array.from(document.querySelectorAll('.fac-filter:checked')).map(cb => cb.value);

            // 3. Draw the map
            geojsonLayer = L.geoJSON(data, {

                // --- NEW FILTER LOGIC ---
                filter: function(feature) {
                    // If no buttons are checked, hide everything
                    if (checkedFilters.length === 0) return false;

                    const details = feature.properties.details ? feature.properties.details.toLowerCase() : '';

                    // Show this marker if its details contain ANY of the active checked filters
                    return checkedFilters.some(filter => details.includes(filter));
                },

                pointToLayer: function (feature, latlng) {
                    return L.marker(latlng, { icon: redIcon });
                },

                onEachFeature: function (feature, layer) {

                    let firstImage = '';

                    // Get hover image
                    if (feature.properties.hoverImage) {
                        firstImage = feature.properties.hoverImage;
                    } else {
                        if (feature.properties.areas){
                            for (let area of feature.properties.areas){
                                if(area.facilities){
                                    for (let fac of area.facilities){
                                        if(fac.images && fac.images.length > 0){
                                            firstImage = fac.images[0];
                                            break;
                                        }
                                    }
                                }
                                if (firstImage) break;
                            }
                        }

                        if(!firstImage && feature.properties.blocks){
                            for (let block of feature.properties.blocks){
                                if (block.areas){
                                    for (let area of block.areas){
                                        if (area.facilities){
                                            for (let fac of area.facilities){
                                                if (fac.images && fac.images.length > 0){
                                                    firstImage = fac.images[0];
                                                    break;
                                                }
                                            }
                                        }
                                        if (firstImage) break;
                                    }
                                }
                                if (firstImage) break;
                            }
                        }
                    }

                    // Hover/Click Popup Card (Now uses Badges instead of raw text)
                    let tooltipHTML = `
                        <div class="hover-card-header" style="background-image: url('${firstImage}');"></div>
                        <div class="hover-card-body">
                            <h4 class="hover-card-title">${feature.properties.name}</h4>
                            ${createBadges(feature.properties.details)}
                        </div>
                    `;

                    layer.bindTooltip(tooltipHTML, {
                        direction: 'top',
                        className: 'custom-hover-card',
                        offset: [0, -35]
                    });

                    layer.bindPopup(tooltipHTML, {
                        className: 'custom-hover-card',
                        offset: [0, -25],
                        closeButton: false
                    });

                    layer.on('popupopen', function() { layer.unbindTooltip(); });
                    layer.on('popupclose', function() {
                        layer.bindTooltip(tooltipHTML, { direction: 'top', className: 'custom-hover-card', offset: [0, -35] });
                    });

                    // --- MARKER CLICK (SIDEBAR RENDERING) ---
                    layer.on('click', function(e) {
                        const sidebar = document.getElementById('sidebar');
                        sidebar.style.display = 'block';
                        sidebar.scrollTop = 0;

                        setTimeout(() => { map.invalidateSize(); }, 10);

                        // 1. Sidebar Header (No symbol, just the name)
                        document.getElementById('sidebar-title').innerText = feature.properties.name;

                        // 2. Kemudahan OKU Section (Replaces the red raw text)
                        let contentHTML = `
                            <p class="sidebar-category">Kemudahan OKU</p>
                            ${createBadges(feature.properties.details)}
                            <hr class="section-divider">
                        `;

                        // Helper Function: Renders a Kawasan with Badges and an Image Carousel
                        function renderAreaHTML(area) {
                            let html = `<p class="sidebar-kawasan">KAWASAN: ${area.kawasanName}</p>`;

                            if (area.kawasanDetails) {
                                html += createBadges(area.kawasanDetails);
                            }

                            if (area.facilities && area.facilities.length > 0) {
                                html += `<div class="carousel-wrapper">
                                            <button class="carousel-btn left" onclick="scrollCarousel(this, -1)">&#10094;</button>
                                            <div class="carousel-container">`;

                                area.facilities.forEach(facility => {
                                    // Determine the facility name based on your JSON colors for the photo label
                                    let facName = "Fasiliti";
                                    if(facility.boxColor === "#e5e1a7") facName = "Tactile";
                                    else if(facility.boxColor === "#e5a7a7") facName = "Ramp";
                                    else if(facility.boxColor === "#a7cae5") facName = "Tandas";
                                    else if(facility.boxColor === "#dca7e5") facName = "Lif";
                                    else if(facility.boxColor === "#c8e5a7") facName = "Parking OKU";

                                    if (facility.images && facility.images.length > 0) {
                                        facility.images.forEach(imagePath => {
                                            html += `
                                            <div class="carousel-item">
                                                <img src="${imagePath}" alt="${area.kawasanName}">
                                                <div class="image-label" style="background-color: ${facility.boxColor};">${facName}</div>
                                            </div>`;
                                        });
                                    }
                                });

                                html += `   </div>
                                            <button class="carousel-btn right" onclick="scrollCarousel(this, 1)">&#10095;</button>
                                         </div>`;
                            }
                            return html;
                        }

                        // 3. Render Standalone Areas (e.g. Foyer)
                        if (feature.properties.areas && feature.properties.areas.length > 0) {
                            feature.properties.areas.forEach(area => {
                                contentHTML += renderAreaHTML(area);
                            });
                        }

                        // 4. Render Accordion Blocks (e.g. BLOK A1)
                        if (feature.properties.blocks && feature.properties.blocks.length > 0) {
                            contentHTML += `<div class="blocks-section-title"><i class="fa-solid fa-building"></i> BLOK</div>`;

                            feature.properties.blocks.forEach(block => {
                                // Uses native HTML <details> for perfect open/close accordion mechanics
                                contentHTML += `
                                <details class="block-accordion">
                                    <summary class="block-summary">${block.blockName}</summary>
                                    <div class="block-content">
                                `;

                                if (block.areas && block.areas.length > 0) {
                                    block.areas.forEach(area => {
                                        contentHTML += renderAreaHTML(area);
                                    });
                                }

                                contentHTML += `</div></details>`;
                            });
                        }

                        document.getElementById('sidebar-content').innerHTML = contentHTML;

                        setTimeout(() => {
                            map.invalidateSize();
                            map.flyTo(e.latlng, 18, { animate: true, duration: 0.7 });
                        }, 10);
                    });
                }
            }).addTo(map);
        };

        // Draw the markers for the first time when the page loads
        renderMarkers();
    })
    .catch(error => console.error('Error loading OKU data:', error));


// --- CHECKBOX TOGGLE LISTENERS ---

// When the "All" button is clicked
document.getElementById('check-all').addEventListener('change', function(e) {
    const isChecked = e.target.checked;

    // Force all specific facility checkboxes to match the "All" button's state
    document.querySelectorAll('.fac-filter').forEach(cb => cb.checked = isChecked);

    // Redraw map
    if(window.renderMarkers) window.renderMarkers();
});

// When any specific facility button is clicked
document.querySelectorAll('.fac-filter').forEach(cb => {
    cb.addEventListener('change', function() {
        const allFacs = document.querySelectorAll('.fac-filter');
        const checkedFacs = document.querySelectorAll('.fac-filter:checked');

        // If the user manually checked all 5 buttons, automatically check the "All" button
        // If they unchecked even one, automatically uncheck the "All" button
        document.getElementById('check-all').checked = (allFacs.length === checkedFacs.length);

        // Redraw map
        if(window.renderMarkers) window.renderMarkers();
    });
});

// Hide the sidebar when clicking an empty space on the map
map.on('click', function() {
    const sidebar = document.getElementById('sidebar');

    // Only trigger if the sidebar is currently open
    if (sidebar.style.display === 'block') {
        sidebar.style.display = 'none';

        // Redraw the map to fill the newly available space
        setTimeout(() => {
            map.invalidateSize();

            const currentCenter = map.getCenter();

            map.flyTo(currentCenter, 16.9, {
                animate: true,
                duration: 0.5

           });
        },10);
    }
});

// Replace with the URL you copied from Google Apps Script
const appsScriptUrl = "https://script.google.com/macros/s/AKfycbwTcJ_clEclsiV9dudzXDYNsq0OhbYXjnQSY3WI_RULl6D0WKpBFtax0XMjCm6Lq2F5cA/exec";

fetch(appsScriptUrl)
    .then(response => response.json())
    .then(data => {
        document.getElementById('view-count').innerText = data.visits;
    })
    .catch(error => {
        console.error('Error fetching visit count:', error);
        document.getElementById('view-count').innerText = "Unavailable";
    });