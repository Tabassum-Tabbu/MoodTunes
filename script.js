// Global Variables
let currentMood = null;
let isPlaying = false;
let musicMuted = false;
let moodHistory = JSON.parse(localStorage.getItem('moodHistory')) || [];
let userPlaylists = JSON.parse(localStorage.getItem('userPlaylists')) || [];
let recentlyPlayed = JSON.parse(localStorage.getItem('recentlyPlayed')) || [];
let badges = JSON.parse(localStorage.getItem('badges')) || [];
let recognition;
let faceModel;

// DOM Elements
const introScreen = document.getElementById('introScreen');
const mainApp = document.getElementById('mainApp');
const backgroundMusic = document.getElementById('backgroundMusic');
const musicToggle = document.getElementById('musicToggle');
const musicIcon = document.getElementById('musicIcon');
const mainMusicToggle = document.getElementById('mainMusicToggle');
const mainMusicIcon = document.getElementById('mainMusicIcon');
const moodButtons = document.querySelectorAll('.mood-button');
const particleContainer = document.getElementById('particleContainer');

// Initialize App
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Start intro sequence
    setTimeout(() => {
        playBackgroundMusic();
    }, 1000);

    // Transition to main app after 6 seconds
    setTimeout(() => {
        transitionToMainApp();
    }, 6000);

    // Setup event listeners
    setupEventListeners();
    
    // Initialize features
    initializeVoiceCommands();
    initializeAIMoodDetection();
    initializeMoodChart();
    loadUserData();
}

function playBackgroundMusic() {
    if (!musicMuted) {
        // Create audio context for background music
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(440, audioContext.currentTime);
        oscillator.type = 'sine';
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 2);
    }
}

function transitionToMainApp() {
    // Transition screens
    introScreen.style.opacity = '0';
    setTimeout(() => {
        introScreen.classList.add('hidden');
        mainApp.classList.remove('hidden');
        document.body.classList.remove('overflow-hidden');
        mainApp.style.opacity = '0';
        setTimeout(() => {
            mainApp.style.opacity = '1';
        }, 100);
    }, 1000);
}

function setupEventListeners() {
    // Music toggle buttons
    musicToggle.addEventListener('click', toggleMusic);
    mainMusicToggle.addEventListener('click', toggleMusic);

    // Mood buttons
    moodButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            const mood = e.currentTarget.dataset.mood;
            selectMood(mood);
            playMoodSound();
        });
    });

    // Voice command button
    document.getElementById('voiceBtn').addEventListener('click', startVoiceCommand);

    // AI mood detection button
    document.getElementById('aiMoodBtn').addEventListener('click', toggleAIMoodDetection);

    // Playlist creation
    document.getElementById('createPlaylistBtn').addEventListener('click', createNewPlaylist);

    // Music player controls
    document.getElementById('playPauseBtn').addEventListener('click', togglePlayPause);
    document.getElementById('prevBtn').addEventListener('click', previousTrack);
    document.getElementById('nextBtn').addEventListener('click', nextTrack);
}

function toggleMusic() {
    musicMuted = !musicMuted;
    const icons = [musicIcon, mainMusicIcon];
    
    if (musicMuted) {
        icons.forEach(icon => {
            icon.className = 'fas fa-volume-mute text-xl';
        });
    } else {
        icons.forEach(icon => {
            icon.className = 'fas fa-volume-up text-xl';
        });
    }
}

function selectMood(mood) {
    currentMood = mood;
    
    // Update background
    document.body.className = `bg-${mood}`;
    document.body.style.backgroundSize = '400% 400%';
    document.body.style.animation = 'gradientShift 15s ease infinite';
    
    // Add mood to history
    const now = new Date();
    moodHistory.push({
        mood: mood,
        timestamp: now.toISOString(),
        date: now.toDateString()
    });
    localStorage.setItem('moodHistory', JSON.stringify(moodHistory));
    
    // Create particles
    createMoodParticles(mood);
    
    // Show music player
    showMusicPlayer(mood);
    
    // Update mood chart
    updateMoodChart();
    
    // Check for badges
    checkBadges();
    
    // Update mascot
    updateMoodMascot(mood);
}

function playMoodSound() {
    // Create audio context for mood sound
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    const frequencies = {
        happy: 523.25,    // C5
        sad: 293.66,      // D4
        energetic: 659.25, // E5
        relaxed: 349.23,   // F4
        romantic: 440,     // A4
        angry: 220        // A3
    };
    
    oscillator.frequency.setValueAtTime(frequencies[currentMood] || 440, audioContext.currentTime);
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
}

function createMoodParticles(mood) {
    const particles = {
        happy: ['✨', '🌟', '⭐', '💫'],
        sad: ['💧', '🌧️', '☔', '💙'],
        energetic: ['⚡', '🔥', '💥', '🚀'],
        relaxed: ['🍃', '🌿', '🌱', '💚'],
        romantic: ['❤️', '💖', '💕', '🌹'],
        angry: ['🔥', '💥', '⚡', '🌋']
    };

    const moodParticles = particles[mood] || particles.happy;
    
    for (let i = 0; i < 20; i++) {
        setTimeout(() => {
            createParticle(moodParticles[Math.floor(Math.random() * moodParticles.length)]);
        }, i * 100);
    }
}

function createParticle(emoji) {
    const particle = document.createElement('div');
    particle.className = 'particle text-2xl';
    particle.textContent = emoji;
    particle.style.left = Math.random() * window.innerWidth + 'px';
    particle.style.top = Math.random() * window.innerHeight + 'px';
    
    particleContainer.appendChild(particle);
    
    setTimeout(() => {
        particle.remove();
    }, 3000);
}

function showMusicPlayer(mood) {
    const musicPlayer = document.getElementById('musicPlayer');
    musicPlayer.classList.remove('hidden');
    
    // Load mood-based playlists
    loadSpotifyPlaylists(mood);
    loadYouTubeMusic(mood);
}

function loadSpotifyPlaylists(mood) {
    const spotifyPlaylists = document.getElementById('spotifyPlaylists');
    const mockPlaylists = {
        happy: ['Happy Hits', 'Feel Good Pop', 'Upbeat Vibes'],
        sad: ['Sad Songs', 'Melancholy Mix', 'Emotional Ballads'],
        energetic: ['Workout Hits', 'High Energy', 'Pump Up'],
        relaxed: ['Chill Vibes', 'Ambient Sounds', 'Peaceful Piano'],
        romantic: ['Love Songs', 'Romantic Hits', 'Date Night'],
        angry: ['Heavy Metal', 'Aggressive Rock', 'Intense Beats']
    };
    
    spotifyPlaylists.innerHTML = '';
    mockPlaylists[mood].forEach(playlist => {
        const playlistElement = document.createElement('div');
        playlistElement.className = 'glassmorphism p-3 rounded-lg hover:bg-white/20 cursor-pointer transition-all duration-300 text-white';
        playlistElement.innerHTML = `
            <div class="flex items-center space-x-3">
                <i class="fab fa-spotify text-green-400"></i>
                <span>${playlist}</span>
            </div>
        `;
        playlistElement.addEventListener('click', () => playSpotifyPlaylist(playlist));
        spotifyPlaylists.appendChild(playlistElement);
    });
}

function loadYouTubeMusic(mood) {
    const youtubePlayer = document.getElementById('youtubePlayer');
    const mockVideos = {
        happy: 'dQw4w9WgXcQ',
        sad: 'ScMzIvxBSi4',
        energetic: 'ZbZSe6N_BXs',
        relaxed: 'jfKfPfyJRdk',
        romantic: 'kJQP7kiw5Fk',
        angry: 'fJ9rUzIMcZQ'
    };
    
    youtubePlayer.innerHTML = `
        <iframe width="100%" height="200" 
                src="https://www.youtube.com/embed/${mockVideos[mood]}?autoplay=0" 
                frameborder="0" allowfullscreen class="rounded-lg">
        </iframe>
    `;
}

function initializeVoiceCommands() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onresult = function(event) {
            const command = event.results[0][0].transcript.toLowerCase();
            processVoiceCommand(command);
        };

        recognition.onerror = function(event) {
            console.log('Speech recognition error:', event.error);
        };
    }
}

function startVoiceCommand() {
    if (recognition) {
        recognition.start();
        document.getElementById('voiceBtn').innerHTML = '<i class="fas fa-microphone-slash text-white"></i>';
        
        setTimeout(() => {
            document.getElementById('voiceBtn').innerHTML = '<i class="fas fa-microphone text-white"></i>';
        }, 3000);
    }
}

function processVoiceCommand(command) {
    if (command.includes('happy') || command.includes('joy')) {
        selectMood('happy');
    } else if (command.includes('sad') || command.includes('melancholy')) {
        selectMood('sad');
    } else if (command.includes('energetic') || command.includes('energy')) {
        selectMood('energetic');
    } else if (command.includes('relaxed') || command.includes('calm')) {
        selectMood('relaxed');
    } else if (command.includes('romantic') || command.includes('love')) {
        selectMood('romantic');
    } else if (command.includes('angry') || command.includes('mad')) {
        selectMood('angry');
    }
}

function initializeAIMoodDetection() {
    // Placeholder for AI mood detection
    console.log('AI Mood Detection initialized');
}

function toggleAIMoodDetection() {
    const aiMoodSection = document.getElementById('aiMoodSection');
    const webcam = document.getElementById('webcam');
    
    if (aiMoodSection.classList.contains('hidden')) {
        aiMoodSection.classList.remove('hidden');
        
        // Request camera access
        navigator.mediaDevices.getUserMedia({ video: true })
            .then(stream => {
                webcam.srcObject = stream;
                startMoodDetection();
            })
            .catch(err => {
                console.error('Camera access denied:', err);
                document.getElementById('moodResult').textContent = 'Camera access required for AI mood detection';
            });
    } else {
        aiMoodSection.classList.add('hidden');
        if (webcam.srcObject) {
            webcam.srcObject.getTracks().forEach(track => track.stop());
        }
    }
}

function startMoodDetection() {
    // Mock AI mood detection
    const moods = ['happy', 'sad', 'energetic', 'relaxed', 'romantic', 'angry'];
    const detectedMood = moods[Math.floor(Math.random() * moods.length)];
    
    setTimeout(() => {
        document.getElementById('moodResult').innerHTML = `
            <p class="mb-4">Detected Mood: <span class="font-bold text-yellow-300">${detectedMood.charAt(0).toUpperCase() + detectedMood.slice(1)}</span></p>
            <button onclick="selectMood('${detectedMood}')" class="glassmorphism px-4 py-2 rounded-lg hover:bg-white/20 transition-all duration-300">
                Apply This Mood
            </button>
        `;
    }, 2000);
}

function initializeMoodChart() {
    const ctx = document.getElementById('moodChart');
    if (!ctx) return;
    
    const moodCounts = {};
    moodHistory.forEach(entry => {
        moodCounts[entry.mood] = (moodCounts[entry.mood] || 0) + 1;
    });
    
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(moodCounts),
            datasets: [{
                data: Object.values(moodCounts),
                backgroundColor: [
                    '#FFD700', '#4A90E2', '#FF4757', 
                    '#2ECC71', '#E91E63', '#FF5722'
                ]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    labels: {
                        color: 'white'
                    }
                }
            }
        }
    });
}

function updateMoodChart() {
    // Reinitialize chart with updated data
    initializeMoodChart();
}

function checkBadges() {
    const moodCounts = {};
    moodHistory.forEach(entry => {
        moodCounts[entry.mood] = (moodCounts[entry.mood] || 0) + 1;
    });
    
    // Check for new badges
    Object.keys(moodCounts).forEach(mood => {
        const count = moodCounts[mood];
        if (count >= 5 && !badges.includes(`${mood}_listener`)) {
            badges.push(`${mood}_listener`);
            showBadgeUnlock(`${mood.charAt(0).toUpperCase() + mood.slice(1)} Vibes Listener`);
        }
    });
    
    localStorage.setItem('badges', JSON.stringify(badges));
    displayBadges();
}

function showBadgeUnlock(badgeName) {
    // Create badge unlock animation
    const badgeNotification = document.createElement('div');
    badgeNotification.className = 'fixed top-4 right-4 z-50 glassmorphism p-4 rounded-lg text-white transform translate-x-full transition-transform duration-500';
    badgeNotification.innerHTML = `
        <div class="flex items-center space-x-3">
            <i class="fas fa-trophy text-yellow-400 text-2xl"></i>
            <div>
                <p class="font-bold">Badge Unlocked!</p>
                <p class="text-sm">${badgeName}</p>
            </div>
        </div>
    `;
    
    document.body.appendChild(badgeNotification);
    
    setTimeout(() => {
        badgeNotification.classList.remove('translate-x-full');
    }, 100);
    
    setTimeout(() => {
        badgeNotification.classList.add('translate-x-full');
        setTimeout(() => {
            badgeNotification.remove();
        }, 500);
    }, 3000);
}

function displayBadges() {
    const badgeContainer = document.getElementById('badgeContainer');
    badgeContainer.innerHTML = '';
    
    badges.forEach(badge => {
        const badgeElement = document.createElement('div');
        badgeElement.className = 'glassmorphism p-3 rounded-lg text-center text-white';
        badgeElement.innerHTML = `
            <i class="fas fa-trophy text-yellow-400 text-xl mb-2"></i>
            <p class="text-xs">${badge.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
        `;
        badgeContainer.appendChild(badgeElement);
    });
}

function createNewPlaylist() {
    const playlistName = prompt('Enter playlist name:');
    if (playlistName) {
        const newPlaylist = {
            id: Date.now(),
            name: playlistName,
            songs: [],
            mood: currentMood || 'mixed'
        };
        
        userPlaylists.push(newPlaylist);
        localStorage.setItem('userPlaylists', JSON.stringify(userPlaylists));
        displayUserPlaylists();
    }
}

function displayUserPlaylists() {
    const playlistContainer = document.getElementById('userPlaylists');
    playlistContainer.innerHTML = '';
    
    userPlaylists.forEach(playlist => {
        const playlistElement = document.createElement('div');
        playlistElement.className = 'glassmorphism p-4 rounded-lg text-white hover:bg-white/20 transition-all duration-300 cursor-pointer';
        playlistElement.innerHTML = `
            <div class="flex items-center justify-between mb-2">
                <h4 class="font-semibold">${playlist.name}</h4>
                <span class="text-xs opacity-70">${playlist.songs.length} songs</span>
            </div>
            <p class="text-sm opacity-80">Mood: ${playlist.mood}</p>
        `;
        playlistContainer.appendChild(playlistElement);
    });
}

function loadUserData() {
    displayUserPlaylists();
    displayBadges();
    if (moodHistory.length > 0) {
        initializeMoodChart();
    }
}

function updateMoodMascot(mood) {
    const mascot = document.getElementById('moodMascot');
    // Update mascot animation based on mood
    const animations = {
        happy: 'bounce',
        sad: 'pulse',
        energetic: 'spin',
        relaxed: 'float',
        romantic: 'heartbeat',
        angry: 'shake'
    };
    
    if (animations[mood]) {
        mascot.style.animation = `${animations[mood]} 2s ease-in-out infinite`;
    }
}

function playSpotifyPlaylist(playlistName) {
    console.log(`Playing Spotify playlist: ${playlistName}`);
    // Placeholder for Spotify API integration
}

function togglePlayPause() {
    isPlaying = !isPlaying;
    const playPauseBtn = document.getElementById('playPauseBtn');
    const icon = playPauseBtn.querySelector('i');
    
    if (isPlaying) {
        icon.className = 'fas fa-pause text-white text-xl';
    } else {
        icon.className = 'fas fa-play text-white text-xl';
    }
}

function previousTrack() {
    console.log('Previous track');
    // Placeholder for previous track functionality
}

function nextTrack() {
    console.log('Next track');
    // Placeholder for next track functionality
}

// Add fade-in animation to elements
document.addEventListener('DOMContentLoaded', function() {
    const elements = document.querySelectorAll('section');
    elements.forEach((el, index) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        setTimeout(() => {
            el.style.transition = 'all 1s ease';
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
        }, index * 200);
    });
});
