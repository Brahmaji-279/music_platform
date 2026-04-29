// Floating symbols generation
const container = document.querySelector('.background-container');
const symbols = ['♪', '♫', '♬', '♭', '♮', '𝄞'];
const numberOfSymbols = 20;

for (let i = 0; i < numberOfSymbols; i++) {
    const symbol = document.createElement('div');
    symbol.className = 'floating-symbol';
    symbol.innerText = symbols[Math.floor(Math.random() * symbols.length)];
    
    // Random styling
    symbol.style.left = `${Math.random() * 100}%`;
    const duration = Math.random() * 15 + 10; // 10 to 25 seconds
    symbol.style.animationDuration = `${duration}s`;
    symbol.style.animationDelay = `${Math.random() * 15}s`;
    symbol.style.fontSize = `${Math.random() * 8 + 2}rem`;
    
    // Add colored tint occasionally
    if (Math.random() > 0.7) {
        symbol.style.color = Math.random() > 0.5 ? 'rgba(236, 72, 153, 0.05)' : 'rgba(139, 92, 246, 0.05)';
    }

    container.appendChild(symbol);
}


// Data fetching and UI logic
let allSongs = [];
let currentTab = 'theme'; // theme, artist, film
let currentPlaylist = []; // Track the current playlist
let currentSongIndex = -1; // Track which song is playing in playlist

// DOM Elements
const categoryContainer = document.getElementById('category-container');
const songListContainer = document.getElementById('song-list-container');
const songsList = document.getElementById('songs-list');
const songListTitle = document.getElementById('song-list-title');
const backBtn = document.getElementById('back-btn');
const loadingText = document.getElementById('loading-text');
const searchInput = document.getElementById('search-input');
const shuffleBtn = document.getElementById('shuffle-btn');

// Player Elements
const playerBar = document.getElementById('audio-player-bar');
const mainAudio = document.getElementById('main-audio');
const currentTrackName = document.getElementById('current-track-name');
const currentArtistName = document.getElementById('current-artist-name');
const playerDisk = document.getElementById('player-disk');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');

allSongs = songsData.filter(s => s && s.path);
loadingText.classList.add('hidden');
categoryContainer.classList.remove('hidden');
renderCategories();

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        // Reset actives
        document.querySelectorAll('.tab-btn').forEach(b => {
            b.classList.remove('active');
            b.classList.add('text-gray-400');
        });
        e.target.classList.add('active');
        e.target.classList.remove('text-gray-400');
        
        currentTab = e.target.id.split('-')[1];
        showCategoryView();
    });
});

backBtn.addEventListener('click', showCategoryView);

function showCategoryView() {
    songListContainer.classList.add('hidden');
    categoryContainer.classList.remove('hidden');
    renderCategories();
}

function renderCategories() {
    categoryContainer.innerHTML = '';
    
    // Group songs based on currentTab
    const groups = {};
    const keyMap = {
        'theme': 'theme_genre',
        'artist': 'artist',
        'film': 'film_album'
    };

    const key = keyMap[currentTab];

    allSongs.forEach(song => {
        const val = song[key] || 'Unknown';
        if (!groups[val]) groups[val] = [];
        groups[val].push(song);
    });

    const sortedNames = Object.keys(groups).sort((a,b) => groups[b].length - groups[a].length);

    sortedNames.forEach(name => {
        const count = groups[name].length;
        const card = document.createElement('div');
        // Prevent generic unknown tags from filling if there are meaningful tags, just putting at end
        card.className = 'category-card glass-panel p-6 rounded-2xl cursor-pointer flex flex-col justify-center items-center text-center gap-2 group relative overflow-hidden z-20 pointer-events-auto';
        
        const iconName = currentTab === 'theme' ? 'disc' : (currentTab === 'artist' ? 'mic-2' : 'film');

        card.innerHTML = `
            <div class="category-bg-layer"></div>
            <div class="category-bg-overlay"></div>
            <div class="category-card-content">
                <div class="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-2 group-hover:bg-primary/20 transition-colors">
                    <i data-lucide="${iconName}" class="w-8 h-8 text-primary"></i>
                </div>
                <h3 class="font-bold text-lg text-white mb-1 leading-tight w-full truncate px-2" title="${name}">${name}</h3>
                <span class="text-xs font-semibold px-3 py-1 bg-white/10 rounded-full text-gray-300 shadow-inner">${count} ${count === 1 ? 'track' : 'tracks'}</span>
            </div>
        `;

        card.addEventListener('click', () => renderSongs(name, groups[name]));
        categoryContainer.appendChild(card);
        
        // Fetch image and set as background
        fetchImageAndSetBackground(currentTab, name, card.querySelector('.category-bg-layer'));
    });
    
    // Re-initialize lucide icons for dynamic content
    if(window.lucide) {
        window.lucide.createIcons();
    }
}

async function fetchImageAndSetBackground(type, name, bgElement) {
    if (!name || name.toLowerCase().includes('unknown')) return;

    try {
        let term = name;
        let entity = 'album';
        
        if (type === 'artist') {
            entity = 'musicTrack'; 
        }

        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=${entity}&limit=1`;
        const res = await fetch(url);
        const data = await res.json();
        
        if (data.results && data.results.length > 0) {
            let artworkUrl = data.results[0].artworkUrl100;
            if (artworkUrl) {
                // Get high-res version for crisp display
                artworkUrl = artworkUrl.replace('100x100bb', '600x600bb');
                const img = new Image();
                img.onload = () => {
                    bgElement.style.backgroundImage = `url('${artworkUrl}')`;
                    bgElement.style.opacity = '1';
                };
                img.src = artworkUrl;
            }
        }
    } catch (e) {
        console.log('Failed to fetch image for: ' + name);
    }
}

function renderSongs(categoryName, songs) {
    categoryContainer.classList.add('hidden');
    songListContainer.classList.remove('hidden');
    songListTitle.innerText = `${categoryName} (${songs.length} Tracks)`;
    
    songsList.innerHTML = '';
    
    // Sort songs alphabetically
    songs.sort((a,b) => a.title.localeCompare(b.title));
    
    // Store the playlist
    currentPlaylist = songs;
    currentSongIndex = -1;

    songs.forEach((song, index) => {
        const songItem = document.createElement('div');
        songItem.className = 'song-item flex items-center p-3 rounded-lg cursor-pointer border border-transparent pointer-events-auto z-20';
        songItem.dataset.id = song.id;
        songItem.dataset.index = index;
        
        songItem.innerHTML = `
            <div class="w-10 h-10 rounded bg-white/10 flex items-center justify-center mr-4 flex-shrink-0">
                <i data-lucide="play" class="w-4 h-4 text-gray-300 pl-1"></i>
            </div>
            <div class="flex-grow min-w-0">
                <h4 class="text-white font-semibold truncate text-sm md:text-base">${song.title}</h4>
                <p class="text-gray-400 text-xs truncate mt-0.5">${song.artist} • ${song.film_album}</p>
            </div>
        `;

        songItem.addEventListener('click', () => {
            currentSongIndex = index;
            playSong(song, songItem);
        });
        songsList.appendChild(songItem);
    });

    if(window.lucide) {
        window.lucide.createIcons();
    }
}

function playSong(song, elements) {
    // Show player if hidden
    playerBar.classList.remove('translate-y-full');
    
    // Update active UI
    document.querySelectorAll('.song-item').forEach(el => el.classList.remove('playing'));
    if(elements) elements.classList.add('playing');

    // Update Player Details
    currentTrackName.innerText = song.title;
    currentArtistName.innerText = song.artist;
    
    // Set to auto play
    // Prepend path or use directly (it is a relative path to output json, meaning '../filepath')
    mainAudio.src = song.path;
    mainAudio.play().catch(e => console.log('Autoplay prevented or path issue', e));
}

// Media events to spin disc
mainAudio.addEventListener('play', () => {
    playerDisk.classList.add('playing');
});

mainAudio.addEventListener('pause', () => {
    playerDisk.classList.remove('playing');
});

mainAudio.addEventListener('ended', () => {
    playerDisk.classList.remove('playing');
    // Auto play next song
    playNext();
});

// Previous and Next button functionality
prevBtn.addEventListener('click', () => {
    if (currentPlaylist.length === 0) return;
    
    if (currentSongIndex > 0) {
        currentSongIndex--;
        const song = currentPlaylist[currentSongIndex];
        const songItem = songsList.querySelector(`[data-index="${currentSongIndex}"]`);
        playSong(song, songItem);
    }
});

nextBtn.addEventListener('click', playNext);

function playNext() {
    if (currentPlaylist.length === 0) return;
    
    if (currentSongIndex < currentPlaylist.length - 1) {
        currentSongIndex++;
        const song = currentPlaylist[currentSongIndex];
        const songItem = songsList.querySelector(`[data-index="${currentSongIndex}"]`);
        playSong(song, songItem);
    }
}

// Search functionality
searchInput.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase().trim();
    
    if (searchTerm === '') {
        // Clear search and show categories
        showCategoryView();
        return;
    }
    
    // Filter all songs based on search
    const filteredSongs = allSongs.filter(song => 
        song.title.toLowerCase().includes(searchTerm) ||
        song.artist.toLowerCase().includes(searchTerm) ||
        song.film_album.toLowerCase().includes(searchTerm)
    );
    
    if (filteredSongs.length > 0) {
        renderSongs(`Search Results: "${searchTerm}"`, filteredSongs);
    } else {
        songListContainer.classList.add('hidden');
        categoryContainer.classList.add('hidden');
        loadingText.innerText = 'No songs found matching your search.';
        loadingText.classList.remove('hidden');
    }
});

// Shuffle functionality
shuffleBtn.addEventListener('click', () => {
    if (currentPlaylist.length === 0) return;
    
    // Shuffle the current playlist
    const shuffled = [...currentPlaylist].sort(() => Math.random() - 0.5);
    currentPlaylist = shuffled;
    currentSongIndex = 0;
    
    // Re-render the songs list with shuffled order
    songsList.innerHTML = '';
    
    shuffled.forEach((song, index) => {
        const songItem = document.createElement('div');
        songItem.className = 'song-item flex items-center p-3 rounded-lg cursor-pointer border border-transparent pointer-events-auto z-20';
        songItem.dataset.id = song.id;
        songItem.dataset.index = index;
        
        songItem.innerHTML = `
            <div class="w-10 h-10 rounded bg-white/10 flex items-center justify-center mr-4 flex-shrink-0">
                <i data-lucide="play" class="w-4 h-4 text-gray-300 pl-1"></i>
            </div>
            <div class="flex-grow min-w-0">
                <h4 class="text-white font-semibold truncate text-sm md:text-base">${song.title}</h4>
                <p class="text-gray-400 text-xs truncate mt-0.5">${song.artist} • ${song.film_album}</p>
            </div>
        `;

        songItem.addEventListener('click', () => {
            currentSongIndex = index;
            playSong(song, songItem);
        });
        songsList.appendChild(songItem);
    });

    if(window.lucide) {
        window.lucide.createIcons();
    }
    
    // Play first song
    playSong(shuffled[0], songsList.querySelector('[data-index="0"]'));
});

// Clear search on back button
const originalBackHandler = backBtn.addEventListener('click', function() {
    searchInput.value = '';
});


