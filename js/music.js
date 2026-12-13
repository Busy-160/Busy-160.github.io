/* =========================================================
   音乐播放器（独立模块）
   - 本地音频存 IndexedDB，播放列表/封面/歌词存 localStorage
   - 支持 LRC 文件导入、粘贴歌词自动识别时间轴
   - 支持缩小为可拖动的悬浮小窗
   ========================================================= */
window.SinkPlayer = (function () {
    'use strict';

    const DB_NAME = 'SinkChatAudioDB';
    const STORE_NAME = 'audioFiles';
    const LS_KEY = 'sinkChat_player_v2';
    const POS_KEY = 'sinkChat_player_pos';

    let db = null;
    const audio = new Audio();
    audio.preload = 'metadata';

    let playlist = [];
    let currentIndex = 0;
    let playing = false;
    let visible = false;
    let mini = false;
    let lyrics = [];          // 当前歌曲解析后的歌词 [{t,text}]
    let lyricIndex = -1;
    let hooks = {
        notify: function () {},
        addSystem: function () {},
        getSinkName: function () { return '梦角'; }
    };
    let el = {};
    let lyricsEditorSongId = null;

    /* ---------------- IndexedDB ---------------- */
    function openDB() {
        return new Promise(function (resolve, reject) {
            if (db) return resolve(db);
            const req = indexedDB.open(DB_NAME, 1);
            req.onupgradeneeded = function (e) {
                const d = e.target.result;
                if (!d.objectStoreNames.contains(STORE_NAME)) d.createObjectStore(STORE_NAME, { keyPath: 'id' });
            };
            req.onsuccess = function (e) { db = e.target.result; resolve(db); };
            req.onerror = function () { reject(req.error); };
        });
    }
    async function idbPut(id, buffer, type) {
        const d = await openDB();
        return new Promise(function (resolve, reject) {
            const tx = d.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put({ id: id, data: buffer, type: type });
            tx.oncomplete = resolve;
            tx.onerror = function () { reject(tx.error); };
        });
    }
    function idbGet(id) {
        return openDB().then(function (d) {
            return new Promise(function (resolve, reject) {
                const tx = d.transaction(STORE_NAME, 'readonly');
                const r = tx.objectStore(STORE_NAME).get(id);
                r.onsuccess = function () { resolve(r.result); };
                r.onerror = function () { reject(r.error); };
            });
        });
    }
    function idbDel(id) {
        return openDB().then(function (d) {
            return new Promise(function (resolve) {
                const tx = d.transaction(STORE_NAME, 'readwrite');
                tx.objectStore(STORE_NAME).delete(id);
                tx.oncomplete = resolve;
                tx.onerror = resolve;
            });
        });
    }
    function idbClear() {
        return openDB().then(function (d) {
            return new Promise(function (resolve) {
                const tx = d.transaction(STORE_NAME, 'readwrite');
                tx.objectStore(STORE_NAME).clear();
                tx.oncomplete = resolve;
                tx.onerror = resolve;
            });
        });
    }

    /* ---------------- 工具 ---------------- */
    function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
    function fmt(sec) {
        if (!sec || isNaN(sec) || sec === Infinity) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return m + ':' + (s < 10 ? '0' : '') + s;
    }
    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, function (c) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
        });
    }
    function compressImage(file, max) {
        return new Promise(function (resolve, reject) {
            const img = new Image();
            const url = URL.createObjectURL(file);
            img.onload = function () {
                const scale = Math.min(1, (max || 600) / Math.max(img.width, img.height));
                const c = document.createElement('canvas');
                c.width = Math.round(img.width * scale);
                c.height = Math.round(img.height * scale);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                URL.revokeObjectURL(url);
                resolve(c.toDataURL('image/jpeg', 0.82));
            };
            img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
            img.src = url;
        });
    }

    /* ---------------- 存储 ---------------- */
    function saveState() {
        try {
            localStorage.setItem(LS_KEY, JSON.stringify({
                playlist: playlist,
                currentIndex: currentIndex
            }));
        } catch (e) { console.warn('播放列表保存失败', e); }
    }
    function loadState() {
        try {
            const raw = localStorage.getItem(LS_KEY);
            if (raw) {
                const data = JSON.parse(raw);
                playlist = Array.isArray(data.playlist) ? data.playlist : [];
                currentIndex = data.currentIndex || 0;
            } else {
                // 兼容旧版列表
                const old = localStorage.getItem('sinkChat_playlist');
                if (old) {
                    playlist = JSON.parse(old).map(function (it) {
                        return { id: uid(), name: it.name, artist: '', src: it.src || '', dbId: it.dbId, cover: it.cover || '', lrc: '' };
                    });
                    const idx = parseInt(localStorage.getItem('sinkChat_currentIndex')) || 0;
                    currentIndex = playlist.length ? idx % playlist.length : 0;
                }
            }
        } catch (e) { playlist = []; }
        if (currentIndex >= playlist.length) currentIndex = 0;
    }

    /* ---------------- LRC ---------------- */
    function parseLrc(text) {
        if (!text) return [];
        const out = [];
        let offset = 0;
        const om = /\[offset:\s*(-?\d+)\s*\]/i.exec(text);
        if (om) offset = parseInt(om[1], 10) / 1000;
        const tagRe = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
        text.split(/\r?\n/).forEach(function (line) {
            const times = [];
            let m;
            tagRe.lastIndex = 0;
            while ((m = tagRe.exec(line)) !== null) {
                const min = parseInt(m[1], 10);
                const sec = parseInt(m[2], 10);
                let ms = 0;
                if (m[3]) ms = parseInt((m[3] + '00').slice(0, 3), 10) / 1000;
                times.push(min * 60 + sec + ms);
            }
            const content = line.replace(tagRe, '').replace(/\[[^\]]*\]/g, '').trim();
            if (content && times.length) {
                times.forEach(function (t) { out.push({ t: Math.max(0, t + offset), text: content }); });
            }
        });
        out.sort(function (a, b) { return a.t - b.t; });
        // 没有时间轴（直接粘贴的纯歌词）：按 4 秒一行依次铺开，也能滚动显示
        if (!out.length) {
            const plain = text.split(/\r?\n/)
                .map(function (l) { return l.replace(/\[[^\]]*\]/g, '').trim(); })
                .filter(Boolean);
            return plain.map(function (line, i) { return { t: i * 4, text: line }; });
        }
        return out;
    }
    function countLrcLines(text) { return text ? parseLrc(text).length : 0; }

    /* ---------------- 播放 ---------------- */
    async function resolveSrc(song) {
        if (!song) return '';
        if (song.dbId) {
            try {
                const rec = await idbGet(song.dbId);
                if (rec) {
                    const blob = new Blob([rec.data], { type: rec.type || 'audio/mpeg' });
                    return URL.createObjectURL(blob);
                }
            } catch (e) { console.warn('读取音频失败', e); }
        }
        return song.src || '';
    }

    async function playIndex(index, autoplay) {
        if (!playlist.length) return;
        if (index < 0) index = playlist.length - 1;
        if (index >= playlist.length) index = 0;
        currentIndex = index;
        const song = playlist[currentIndex];
        const src = await resolveSrc(song);
        if (!src) { render(); return; }
        audio.src = src;
        audio.load();
        loadLyricsFor(song);
        if (autoplay !== false) {
            try {
                await audio.play();
                playing = true;
            } catch (e) {
                playing = false;
            }
        }
        saveState();
        render();
    }

    function togglePlay() {
        if (!playlist.length) { open(); return; }
        if (!audio.src) { playIndex(currentIndex); return; }
        if (playing) {
            audio.pause();
            playing = false;
        } else {
            audio.play().then(function () { playing = true; render(); })
                .catch(function () { playIndex(currentIndex); });
        }
        render();
    }
    function nextSong() {
        if (!playlist.length) return;
        playIndex((currentIndex + 1) % playlist.length);
    }
    function prevSong() {
        if (!playlist.length) return;
        playIndex((currentIndex - 1 + playlist.length) % playlist.length);
    }

    /* ---------------- 歌曲增删 ---------------- */
    async function addFromFile(file) {
        const base = file.name.replace(/\.[^.]+$/, '');
        const id = uid();
        const buf = await file.arrayBuffer();
        try {
            await idbPut(id, buf, file.type || 'audio/mpeg');
        } catch (e) {
            alert('音频保存失败，可能空间不足');
            return;
        }
        playlist.push({ id: id, name: base || '未命名', artist: '', src: '', dbId: id, cover: '', lrc: '' });
        saveState();
        if (playlist.length === 1) {
            await playIndex(0);
        } else {
            render();
            renderPlaylist();
        }
    }

    function addFromLink(url, name) {
        const guess = name || decodeURIComponent((url.split('/').pop() || '网络音乐').replace(/\?.*$/, ''));
        playlist.push({
            id: uid(), name: guess.replace(/\.[^.]+$/, ''), artist: '', src: url, dbId: '',
            cover: '', lrc: ''
        });
        saveState();
        if (playlist.length === 1) playIndex(0);
        else { render(); renderPlaylist(); }
    }

    async function removeSong(index) {
        const song = playlist[index];
        if (!song) return;
        if (song.dbId) await idbDel(song.dbId);
        playlist.splice(index, 1);
        if (!playlist.length) {
            audio.pause();
            audio.removeAttribute('src');
            playing = false;
            currentIndex = 0;
            lyrics = [];
            lyricIndex = -1;
        } else if (index < currentIndex) {
            currentIndex--;
        } else if (index === currentIndex) {
            if (currentIndex >= playlist.length) currentIndex = playlist.length - 1;
            playIndex(currentIndex, playing);
        }
        saveState();
        render();
        renderPlaylist();
    }

    /* ---------------- 歌词 ---------------- */
    function loadLyricsFor(song) {
        lyrics = parseLrc(song && song.lrc ? song.lrc : '');
        lyricIndex = -1;
        renderLyrics();
    }
    function renderLyrics() {
        if (!el.lyricsBox) return;
        el.lyricsBox.classList.toggle('is-empty', !lyrics.length);
        if (!lyrics.length) {
            el.lyricsInner.innerHTML = '<div class="lyrics-empty">' +
                (playlist.length ? '还没有歌词<br>点下方「词 · 歌词」导入 LRC 或粘贴歌词' : '还没有歌曲，先导入一首吧') +
                '</div>';
            el.lyricsInner.style.transform = 'translateY(0px)';
            return;
        }
        el.lyricsInner.innerHTML = lyrics.map(function (l, i) {
            return '<div class="lyric-line" data-i="' + i + '" data-t="' + l.t + '">' + escapeHtml(l.text) + '</div>';
        }).join('');
        el.lyricsInner.style.transform = 'translateY(0px)';
    }
    function syncLyrics(cur) {
        if (!lyrics.length || !el.lyricsInner) return;
        let idx = -1;
        for (let i = 0; i < lyrics.length; i++) {
            if (cur + 0.15 >= lyrics[i].t) idx = i; else break;
        }
        if (idx === lyricIndex) return;
        lyricIndex = idx;
        const nodes = el.lyricsInner.children;
        for (let i = 0; i < nodes.length; i++) nodes[i].classList.toggle('active', i === idx);
        const lineH = 34;
        const shift = -(Math.max(0, idx) * lineH);
        el.lyricsInner.style.transform = 'translateY(' + shift + 'px)';
        // 自动滚动列表时跟着走
        if (idx >= 0 && el.lyricsBox) el.lyricsBox.scrollTop = Math.max(0, idx * lineH - 40);
    }

    function openLyricsEditor() {
        if (!playlist.length) { alert('先导入一首歌，再编辑歌词吧'); return; }
        const song = playlist[currentIndex];
        lyricsEditorSongId = song.id;
        el.lrcTitle.textContent = '《' + song.name + '》歌词';
        el.lrcText.value = song.lrc || '';
        updateLrcCount();
        el.lyricsEditor.classList.add('active');
    }
    function closeLyricsEditor() { el.lyricsEditor.classList.remove('active'); }
    function updateLrcCount() {
        const raw = el.lrcText.value;
        const timedCount = (raw.match(/\[\d{1,3}:\d{1,2}/g) || []).length;
        const n = countLrcLines(raw);
        if (timedCount > 0) {
            el.lrcCount.textContent = '识别到 ' + timedCount + ' 行带时间的歌词';
            el.lrcCount.classList.remove('warn');
        } else if (n > 0) {
            el.lrcCount.textContent = '没有时间轴，将按 ' + n + ' 行顺序显示';
            el.lrcCount.classList.remove('warn');
        } else {
            el.lrcCount.textContent = '还没有歌词，粘贴歌词或导入 .lrc 文件';
            el.lrcCount.classList.add('warn');
        }
    }
    function saveLyrics(text) {
        const song = playlist.find(function (s) { return s.id === lyricsEditorSongId; });
        if (!song) return;
        song.lrc = text || '';
        saveState();
        if (song.id === playlist[currentIndex].id) {
            loadLyricsFor(song);
            if (playing) syncLyrics(audio.currentTime);
        }
        closeLyricsEditor();
    }

    /* ---------------- 渲染 ---------------- */
    function render() {
        const song = playlist[currentIndex];
        if (el.lyricsBox) {
            if (!lyrics.length) renderLyrics();
            el.lyricsBox.classList.toggle('is-empty', !lyrics.length);
        }
        // 窗口
        if (el.coverImg) {
            if (song && song.cover) {
                el.coverImg.src = song.cover;
                el.coverImg.style.display = 'block';
                el.coverPh.style.display = 'none';
            } else {
                el.coverImg.style.display = 'none';
                el.coverPh.style.display = 'flex';
            }
        }
        if (el.title) el.title.textContent = song ? song.name : '未播放';
        if (el.artist) el.artist.textContent = song ? (song.artist || (hooks.getSinkName() + ' · 传讯')) : '梦角 · 传讯';
        if (el.playBtn) el.playBtn.classList.toggle('playing', playing);
        if (el.playBtn) el.playBtn.setAttribute('aria-label', playing ? '暂停' : '播放');
        el.window.classList.toggle('is-playing', playing);
        el.window.classList.toggle('empty', !song);
        // mini
        if (el.mini) {
            el.mini.classList.toggle('is-playing', playing);
            if (song && song.cover) {
                el.miniCover.src = song.cover;
                el.miniCover.style.display = 'block';
                el.miniCoverPh.style.display = 'none';
            } else {
                el.miniCover.style.display = 'none';
                el.miniCoverPh.style.display = 'flex';
            }
            el.miniTitle.textContent = song ? song.name : '未播放';
            el.miniPlay.classList.toggle('playing', playing);
        }
        // 进度
        if (el.duration) el.duration.textContent = fmt(audio.duration || (song && song.duration) || 0);
        if (el.currentTime) el.currentTime.textContent = fmt(audio.currentTime || 0);
        if (el.progress && audio.duration) el.progress.value = (audio.currentTime / audio.duration) * 1000;
        // 桌面角标
        if (el.badge) {
            if (playlist.length && playing) {
                el.badge.textContent = '♪';
                el.badge.style.display = 'flex';
            } else {
                el.badge.style.display = 'none';
            }
        }
        renderPlaylist();
    }

    function renderPlaylist() {
        if (!el.playlist) return;
        if (!playlist.length) {
            el.playlist.innerHTML = '<div class="pl-empty">歌单空空的，点「＋」导入一首吧</div>';
            return;
        }
        el.playlist.innerHTML = playlist.map(function (s, i) {
            return '<div class="pl-item' + (i === currentIndex ? ' active' : '') + '" data-i="' + i + '">' +
                '<span class="pl-index">' + (i === currentIndex && playing ? '♪' : (i + 1)) + '</span>' +
                '<span class="pl-cover">' + (s.cover ? '<img src="' + s.cover + '" alt="">' : '<i>♪</i>') + '</span>' +
                '<span class="pl-info"><b>' + escapeHtml(s.name) + '</b><em>' + (s.lrc ? '有歌词' : '无歌词') + '</em></span>' +
                '<button class="pl-del" data-del="' + i + '" aria-label="移除">✕</button>' +
                '</div>';
        }).join('');
    }

    /* ---------------- 显示控制 ---------------- */
    function open() {
        visible = true;
        el.window.classList.add('visible');
        el.window.classList.remove('mini');
        el.mini.classList.remove('visible');
        mini = false;
        applySavedPos();
        render();
    }
    function close() {
        visible = false;
        el.window.classList.remove('visible');
        el.mini.classList.remove('visible');
        mini = false;
        el.window.classList.remove('mini');
    }
    function toggleMini() {
        mini = !mini;
        el.window.classList.toggle('mini', mini);
        if (mini) {
            el.window.classList.add('visible');
            el.window.classList.remove('mini-full');
        }
        render();
    }

    /* ---------------- 拖动 ---------------- */
    let dragState = null;
    function makeDraggable(handle, target, onTap) {
        let moved = false;
        let start = null;
        handle.addEventListener('pointerdown', function (e) {
            if (e.target.closest('button, input, textarea, .pl-item')) return;
            const rect = target.getBoundingClientRect();
            start = { x: e.clientX, y: e.clientY, left: rect.left, top: rect.top };
            moved = false;
            target.classList.add('dragging');
            handle.setPointerCapture && handle.setPointerCapture(e.pointerId);
        });
        handle.addEventListener('pointermove', function (e) {
            if (!start) return;
            const dx = e.clientX - start.x;
            const dy = e.clientY - start.y;
            if (!moved && Math.abs(dx) + Math.abs(dy) > 4) moved = true;
            if (!moved) return;
            const w = target.offsetWidth;
            const h = target.offsetHeight;
            let left = Math.min(Math.max(6, start.left + dx), window.innerWidth - w - 6);
            let top = Math.min(Math.max(6, start.top + dy), window.innerHeight - h - 6);
            target.style.left = left + 'px';
            target.style.top = top + 'px';
            target.style.right = 'auto';
            target.style.bottom = 'auto';
            if (target.classList.contains('music-window')) target.style.transform = 'none';
            else target.style.transform = 'none';
        });
        function end(e) {
            if (!start) return;
            const wasMoved = moved;
            start = null;
            target.classList.remove('dragging');
            savePos(target);
            if (!wasMoved && onTap) onTap();
        }
        handle.addEventListener('pointerup', end);
        handle.addEventListener('pointercancel', end);
    }
    function savePos(target) {
        try {
            localStorage.setItem(POS_KEY + (target.id || ''), JSON.stringify({
                left: target.style.left, top: target.style.top
            }));
        } catch (e) {}
    }
    function applySavedPos() {
        try {
            const raw = localStorage.getItem(POS_KEY + el.window.id);
            if (raw) {
                const p = JSON.parse(raw);
                if (p.left && p.top) {
                    el.window.style.left = p.left;
                    el.window.style.top = p.top;
                    el.window.style.transform = 'none';
                    el.window.style.right = 'auto';
                    el.window.style.bottom = 'auto';
                }
            }
        } catch (e) {}
    }

    /* ---------------- 事件绑定 ---------------- */
    function bind() {
        // 主窗口控制
        el.openBtn && el.openBtn.addEventListener('click', function () { open(); });
        el.closeBtn.addEventListener('click', close);
        el.miniBtn.addEventListener('click', function () {
            // 收起到悬浮小窗
            el.window.classList.remove('visible');
            el.window.classList.remove('mini');
            visible = false;
            if (!el.mini.style.left) {
                el.mini.style.right = '16px';
                el.mini.style.bottom = '96px';
            }
            el.mini.classList.add('visible');
            render();
        });
        el.playBtn.addEventListener('click', togglePlay);
        el.prevBtn.addEventListener('click', prevSong);
        el.nextBtn.addEventListener('click', nextSong);

        // 进度
        audio.addEventListener('timeupdate', function () {
            if (el.currentTime) el.currentTime.textContent = fmt(audio.currentTime);
            if (el.progress && audio.duration) el.progress.value = (audio.currentTime / audio.duration) * 1000;
            syncLyrics(audio.currentTime);
            if (el.miniProg && audio.duration) el.miniProg.style.width = (audio.currentTime / audio.duration * 100) + '%';
        });
        audio.addEventListener('loadedmetadata', function () {
            if (el.duration) el.duration.textContent = fmt(audio.duration);
            if (audio.duration) {
                const song = playlist[currentIndex];
                if (song && !song.duration) { song.duration = audio.duration; saveState(); }
            }
        });
        audio.addEventListener('ended', nextSong);
        audio.addEventListener('play', function () { playing = true; render(); });
        audio.addEventListener('pause', function () { playing = false; render(); });

        el.progress.addEventListener('input', function () {
            if (audio.duration) audio.currentTime = (parseFloat(el.progress.value) / 1000) * audio.duration;
        });

        // 播放列表
        el.listBtn.addEventListener('click', function () {
            el.window.classList.toggle('show-list');
            renderPlaylist();
        });
        el.playlist.addEventListener('click', function (e) {
            const del = e.target.closest('[data-del]');
            if (del) {
                e.stopPropagation();
                removeSong(parseInt(del.dataset.del, 10));
                return;
            }
            const item = e.target.closest('.pl-item');
            if (item) playIndex(parseInt(item.dataset.i, 10));
        });

        // 导入
        el.importBtn.addEventListener('click', function () { el.importPopup.classList.add('active'); });
        el.importClose.addEventListener('click', function () { el.importPopup.classList.remove('active'); });
        el.importPopup.addEventListener('click', function (e) {
            if (e.target === el.importPopup) el.importPopup.classList.remove('active');
        });
        el.importFile.addEventListener('click', function () {
            el.importPopup.classList.remove('active');
            el.fileInput.click();
        });
        el.importLink.addEventListener('click', function () {
            el.importPopup.classList.remove('active');
            const url = prompt('粘贴音频直链（mp3 / m4a / wav）：');
            if (!url || !url.trim()) return;
            const name = prompt('给这首歌起个名字：', '');
            addFromLink(url.trim(), (name || '').trim());
        });
        el.fileInput.addEventListener('change', async function (e) {
            const files = Array.from(e.target.files || []);
            for (const f of files) await addFromFile(f);
            el.fileInput.value = '';
        });

        // 封面
        el.coverWrap.addEventListener('click', function () {
            if (!playlist.length) { open(); el.fileInput.click(); return; }
            el.coverInput.click();
        });
        el.coverInput.addEventListener('change', async function (e) {
            const file = e.target.files[0];
            if (!file) return;
            try {
                const data = await compressImage(file, 640);
                if (playlist[currentIndex]) {
                    playlist[currentIndex].cover = data;
                    saveState();
                    render();
                }
            } catch (err) { alert('封面导入失败'); }
            el.coverInput.value = '';
        });

        // 歌词
        el.lyricsBtn.addEventListener('click', openLyricsEditor);
        el.lrcClose.addEventListener('click', closeLyricsEditor);
        el.lyricsEditor.addEventListener('click', function (e) {
            if (e.target === el.lyricsEditor) closeLyricsEditor();
        });
        el.lrcText.addEventListener('input', updateLrcCount);
        el.lrcSave.addEventListener('click', function () { saveLyrics(el.lrcText.value); });
        el.lrcClear.addEventListener('click', function () {
            el.lrcText.value = '';
            updateLrcCount();
        });
        el.lrcSample.addEventListener('click', function () {
            el.lrcText.value = '[00:00.00] 前奏\n[00:12.50]第一句歌词\n[00:18.20]第二句歌词\n[00:24.80]第三句歌词\n[00:31.40]最后一句歌词';
            updateLrcCount();
        });
        el.lrcImport.addEventListener('click', function () { el.lrcFile.click(); });
        el.lrcFile.addEventListener('change', function (e) {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function (ev) {
                el.lrcText.value = ev.target.result;
                updateLrcCount();
            };
            reader.readAsText(file, 'utf-8');
            el.lrcFile.value = '';
        });
        el.lyricsBox.addEventListener('click', function (e) {
            const line = e.target.closest('.lyric-line');
            if (!line || !audio.duration) return;
            audio.currentTime = parseFloat(line.dataset.t) + 0.01;
            lyricIndex = -1;
            syncLyrics(audio.currentTime);
        });

        // 拖动
        makeDraggable(el.dragHandle, el.window);
        makeDraggable(el.mini, el.mini, function () {
            // 单击小窗：还原成完整播放器
            el.mini.classList.remove('visible');
            open();
        });
        el.miniPlay.addEventListener('click', function (e) { e.stopPropagation(); togglePlay(); });
        el.miniClose.addEventListener('click', function (e) {
            e.stopPropagation();
            el.mini.classList.remove('visible');
        });
    }

    /* ---------------- 对外接口 ---------------- */
    async function init(userHooks) {
        if (userHooks) Object.assign(hooks, userHooks);
        el = {
            openBtn: document.getElementById('musicHeaderBtn'),
            badge: document.getElementById('headerMusicBadge'),
            window: document.getElementById('musicWindow'),
            dragHandle: document.getElementById('playerDrag'),
            closeBtn: document.getElementById('playerClose'),
            miniBtn: document.getElementById('playerMini'),
            coverWrap: document.getElementById('playerCover'),
            coverImg: document.getElementById('playerCoverImg'),
            coverPh: document.getElementById('playerCoverPh'),
            title: document.getElementById('playerTitle'),
            artist: document.getElementById('playerArtist'),
            lyricsBox: document.getElementById('lyricsBox'),
            lyricsInner: document.getElementById('lyricsInner'),
            currentTime: document.getElementById('playerCurrent'),
            duration: document.getElementById('playerDuration'),
            progress: document.getElementById('playerProgress'),
            playBtn: document.getElementById('playerPlay'),
            prevBtn: document.getElementById('playerPrev'),
            nextBtn: document.getElementById('playerNext'),
            listBtn: document.getElementById('playerList'),
            importBtn: document.getElementById('playerImport'),
            playlist: document.getElementById('playlistBody'),
            fileInput: document.getElementById('playerFileInput'),
            coverInput: document.getElementById('playerCoverInput'),
            importPopup: document.getElementById('importPopup'),
            importClose: document.getElementById('importPopupClose'),
            importFile: document.getElementById('importFileOption'),
            importLink: document.getElementById('importLinkOption'),
            lyricsBtn: document.getElementById('playerLyricsBtn'),
            lyricsEditor: document.getElementById('lyricsEditor'),
            lrcClose: document.getElementById('lrcClose'),
            lrcTitle: document.getElementById('lrcSongName'),
            lrcText: document.getElementById('lrcText'),
            lrcCount: document.getElementById('lrcCount'),
            lrcSave: document.getElementById('lrcSave'),
            lrcClear: document.getElementById('lrcClear'),
            lrcSample: document.getElementById('lrcSample'),
            lrcImport: document.getElementById('lrcImport'),
            lrcFile: document.getElementById('lrcFileInput'),
            mini: document.getElementById('musicMini'),
            miniCover: document.getElementById('miniCoverImg'),
            miniCoverPh: document.getElementById('miniCoverPh'),
            miniTitle: document.getElementById('miniTitle'),
            miniPlay: document.getElementById('miniPlay'),
            miniClose: document.getElementById('miniClose'),
            miniProg: document.getElementById('miniProgress')
        };
        loadState();
        bind();
        render();
        if (playlist.length) {
            await playIndex(currentIndex, false);
        }
    }

    function refresh() { render(); }

    function reset() {
        playlist = [];
        currentIndex = 0;
        playing = false;
        audio.pause();
        audio.removeAttribute('src');
        lyrics = [];
        lyricIndex = -1;
        localStorage.removeItem(LS_KEY);
        localStorage.removeItem('sinkChat_playlist');
        localStorage.removeItem('sinkChat_currentIndex');
        idbClear();
        render();
    }

    function snapshot() {
        return { playlist: playlist.map(function (s) {
            return { id: s.id, name: s.name, artist: s.artist, src: s.src, dbId: s.dbId, cover: s.cover, lrc: s.lrc };
        }), currentIndex: currentIndex };
    }

    function restore(data) {
        if (!data) return;
        playlist = (data.playlist || []).map(function (s) {
            return { id: s.id || uid(), name: s.name || '未命名', artist: s.artist || '', src: s.src || '', dbId: s.dbId || '', cover: s.cover || '', lrc: s.lrc || '' };
        });
        currentIndex = data.currentIndex || 0;
        saveState();
        if (playlist.length) playIndex(currentIndex, false);
        else render();
    }

    return {
        init: init,
        open: open,
        close: close,
        refresh: refresh,
        reset: reset,
        snapshot: snapshot,
        restore: restore,
        toggle: togglePlay
    };
})();