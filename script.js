// 📍 Database Lokasi per Provinsi
const LOCATIONS_DB = {
    jakarta: [
        {lat: -6.1754, lng: 106.8272, name: "Monas - Medan Merdeka"},
        {lat: -6.2250, lng: 106.8005, name: "Blok M - Sultan Iskandar Muda"},
        {lat: -6.1683, lng: 106.7958, name: "Tomang - S. Parman"},
        {lat: -6.2250, lng: 106.9000, name: "Cikampek - Jalan Bekasi"},
        {lat: -6.1500, lng: 106.8500, name: "Kelapa Gading - Boulevard"}
    ],
    'jawa-barat': [
        {lat: -6.9175, lng: 107.6191, name: "Bandung - Dago"},
        {lat: -6.2383, lng: 107.0020, name: "Bekasi - Grand Galaxy"},
        {lat: -6.9167, lng: 107.6000, name: "Bandung - Alun-Alun"}
    ],
    'jawa-tengah': [
        {lat: -6.9667, lng: 110.4167, name: "Semarang - Simpang Lima"},
        {lat: -7.5663, lng: 110.8308, name: "Solo - Slamet Riyadi"},
        {lat: -7.7956, lng: 110.3695, name: "Yogyakarta - Malioboro"}
    ],
    'jawa-timur': [
        {lat: -7.2656, lng: 112.7344, name: "Surabaya - Tunjungan"},
        {lat: -7.9797, lng: 112.6304, name: "Malang - Alun-Alun"},
        {lat: -7.2518, lng: 112.7563, name: "Surabaya - Jembatan Merah"}
    ],
    banten: [
        {lat: -6.1783, lng: 106.6319, name: "Tangerang - BSD"},
        {lat: -6.1104, lng: 106.1490, name: "Serang - Alun-Alun"}
    ],
    'sumatra-utara': [
        {lat: 3.5952, lng: 98.6722, name: "Medan - Merdeka Walk"},
        {lat: 3.7848, lng: 98.6856, name: "Medan - Polonia"}
    ],
    sulsel: [
        {lat: -5.1477, lng: 119.4327, name: "Makassar - Losari"},
        {lat: -5.1354, lng: 119.4235, name: "Makassar - Trans Studio"}
    ],
    bali: [
        {lat: -8.6705, lng: 115.2126, name: "Denpasar - Sanur"},
        {lat: -8.7229, lng: 115.1764, name: "Kuta Beach"}
    ]
};

// 🎯 AI Model
function aiPredict(hour, dayOfWeek, weather, roadType) {
    let score = 0;
    
    // Peak hours
    if ((hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19)) score += 40;
    
    // Weekend
    if (dayOfWeek >= 5) score -= 15;
    
    // Weather
    if (weather === 'hujan') score += 25;
    else if (weather === 'berawan') score += 5;
    
    // Road type
    if (roadType === 'arteri') score += 15;
    else if (roadType === 'lokal') score -= 10;
    
    // Night time
    if (hour >= 22 || hour <= 5) score -= 20;
    
    // Determine
    if (score >= 45) return { condition: 'MACET PARAH', score };
    if (score >= 30) return { condition: 'MACET', score };
    if (score >= 15) return { condition: 'SEDANG', score };
    return { condition: 'LANCAR', score };
}

function getProbabilities(score) {
    if (score >= 45) return { 'MACET PARAH': 70, 'MACET': 20, 'SEDANG': 8, 'LANCAR': 2 };
    if (score >= 30) return { 'MACET': 50, 'MACET PARAH': 20, 'SEDANG': 25, 'LANCAR': 5 };
    if (score >= 15) return { 'SEDANG': 45, 'LANCAR': 30, 'MACET': 20, 'MACET PARAH': 5 };
    return { 'LANCAR': 60, 'SEDANG': 25, 'MACET': 12, 'MACET PARAH': 3 };
}

// 🗺️ Map
let map;
let selectedLocation = null;
let selectedProvince = '';

function initMap() {
    map = L.map('map').setView([-2.5, 118], 5);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
    }).addTo(map);
}

function updateMap() {
    selectedProvince = document.getElementById('provinceSelect').value;
    if (!selectedProvince) return alert('Pilih provinsi!');
    
    // Clear markers
    map.eachLayer(layer => {
        if (layer instanceof L.Marker) map.removeLayer(layer);
    });
    
    // Province center
    const centers = {
        jakarta: [-6.2, 106.8, 11],
        'jawa-barat': [-6.9, 107.6, 9],
        'jawa-tengah': [-7.5, 110.8, 8],
        'jawa-timur': [-7.2, 112.7, 8],
        banten: [-6.1, 106.6, 9],
        yogyakarta: [-7.7, 110.3, 11],
        'sumatra-utara': [3.5, 98.6, 9],
        riau: [0.5, 101.4, 9],
        'sumatra-selatan': [-2.9, 104.7, 9],
        kaltim: [0.5, 117.1, 8],
        kalsel: [-3.3, 114.5, 9],
        sulsel: [-5.1, 119.4, 9],
        sulut: [1.4, 124.8, 9],
        bali: [-8.6, 115.2, 10],
        papua: [-2.5, 138, 7]
    };
    
    const [lat, lng, zoom] = centers[selectedProvince];
    map.setView([lat, lng], zoom);
    
    // Add markers
    const locations = LOCATIONS_DB[selectedProvince] || [];
    locations.forEach(loc => {
        const marker = L.marker([loc.lat, loc.lng]).addTo(map);
        marker.bindPopup(`<b>${loc.name}</b>`);
        marker.on('click', () => {
            selectedLocation = loc;
            document.getElementById('selectedLocation').value = loc.name;
        });
    });
}

function predictTraffic() {
    if (!selectedLocation) {
        alert('⚠️ Pilih lokasi di peta terlebih dahulu!');
        return;
    }
    
    const hour = parseInt(document.getElementById('hour').value);
    const dayOfWeek = parseInt(document.getElementById('dayOfWeek').value);
    const weather = document.getElementById('weather').value;
    const roadType = document.getElementById('roadType').value;
    
    // Show loading
    document.getElementById('predictionResult').innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <i class="fas fa-cog fa-spin fa-3x" style="color: #4cc9f0;"></i>
            <p style="margin-top: 15px;">Menganalisis ${selectedLocation.name}...</p>
        </div>
    `;
    
    setTimeout(() => {
        const result = aiPredict(hour, dayOfWeek, weather, roadType);
        const probs = getProbabilities(result.score);
        displayResult(result, probs);
    }, 1000);
}

function displayResult(result, probabilities) {
    const html = `
        <div class="result-box">
            <div class="condition-badge ${result.condition.toLowerCase().replace(' ', '-')}">
                <h2>${result.condition}</h2>
            </div>
            
            <p style="margin-bottom: 10px;">
                <i class="fas fa-map-marker-alt"></i> <strong>${selectedLocation.name}</strong>
            </p>
            
            <p style="margin-bottom: 15px;">
                <i class="fas fa-tachometer-alt"></i> Score: ${result.score}
            </p>
            
            <div>
                ${Object.entries(probabilities).map(([cond, prob]) => `
                    <div style="margin: 10px 0;">
                        <label style="font-size: 0.9rem;">${cond}</label>
                        <div class="progress-bar">
                            <div class="progress-fill ${cond.toLowerCase().replace(' ', '-')}" 
                                 style="width: ${prob}%;">
                                ${prob}%
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <p style="margin-top: 15px; font-size: 0.85rem; color: #aaa;">
                <i class="fas fa-clock"></i> ${new Date().toLocaleString('id-ID')}
            </p>
        </div>
    `;
    
    document.getElementById('predictionResult').innerHTML = html;
}

// 📈 Chart
function initChart() {
    const ctx = document.getElementById('trafficChart').getContext('2d');
    
    window.trafficChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Array.from({length: 24}, (_, i) => `${i}:00`),
            datasets: [{
                label: 'Volume Kendaraan',
                data: Array(24).fill(0).map(() => Math.random() * 200 + 50),
                borderColor: '#4cc9f0',
                backgroundColor: 'rgba(76, 201, 240, 0.2)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true },
                x: { ticks: { color: '#fff' } }
            }
        }
    });
}

// Set current time
window.onload = function() {
    initMap();
    initChart();
    
    const now = new Date();
    document.getElementById('hour').value = now.getHours();
    document.getElementById('dayOfWeek').value = now.getDay();
};