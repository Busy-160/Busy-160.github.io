/* =========================================================
   信箱（独立模块）
   - 写信 / 已发 / 收信
   - 回信时间：2.5～4 小时，极少数 6 小时
   - 回信内容：多半从字卡随机抽取；稍低概率把字卡拼成连贯的话
   ========================================================= */
window.SinkMail = (function () {
    'use strict';

    const LS_KEY = 'sinkChat_letters';
    const KEEP_DAYS = 7;

    let letters = [];
    let hooks = {
        notify: function () {},
        desktopNotify: function () {},
        getWordCards: function () { return {}; },
        getSettings: function () { return {}; }
    };
    let el = {};
    let draftColor = '#fdf7ef';
    let draftBg = null;
    let tickTimer = null;
    let currentTab = 'write';

    /* ---------------- 工具 ---------------- */
    function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
    function esc(str) {
        return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
        });
    }
    function timeAgo(ts) {
        const diff = Date.now() - ts;
        const min = Math.floor(diff / 60000);
        if (min < 1) return '刚刚';
        if (min < 60) return min + ' 分钟前';
        const h = Math.floor(min / 60);
        if (h < 24) return h + ' 小时前';
        const d = Math.floor(h / 24);
        return d + ' 天前';
    }
    function fmtDateTime(ts) {
        const d = new Date(ts);
        const pad = function (n) { return n < 10 ? '0' + n : '' + n; };
        return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }
    function fmtRemain(ms) {
        if (ms <= 0) return '马上就到';
        const h = Math.floor(ms / 3600000);
        const m = Math.floor((ms % 3600000) / 60000);
        if (h > 0) return h + ' 小时' + (m > 0 ? ' ' + m + ' 分' : '');
        return m + ' 分钟';
    }
    function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

    /* ---------------- 数据 ---------------- */
    function save() {
        try {
            localStorage.setItem(LS_KEY, JSON.stringify(letters));
        } catch (e) { console.warn('信件保存失败', e); }
        refreshBadge();
    }
    function load() {
        try {
            const raw = localStorage.getItem(LS_KEY);
            letters = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(letters)) letters = [];
        } catch (e) { letters = []; }
        // 清理超期信件
        const now = Date.now();
        letters = letters.filter(function (l) { return now - l.timestamp < KEEP_DAYS * 86400000; });
        letters.forEach(function (l) {
            if (l.status === 'waiting' && !l.replyAt) l.replyAt = l.timestamp + 3 * 3600000;
        });
        save();
    }

    /* ---------------- 字卡 -> 回信 ---------------- */
    function allCards() {
        const groups = hooks.getWordCards() || {};
        const out = [];
        Object.keys(groups).forEach(function (g) {
            (groups[g] || []).forEach(function (t) {
                if (typeof t !== 'string') return;
                const s = t.trim();
                if (!s) return;
                // 纯 emoji / 颜文字不适合写进信里
                if (/^[\p{Emoji}\p{Emoji_Presentation}\u200d\ufe0f\s]+$/u.test(s)) return;
                if (/^[(\uff08][^\u4e00-\u9fa5A-Za-z]{0,4}/.test(s) && s.length < 14) return;
                out.push(s);
            });
        });
        return out;
    }

    const RE_QUESTION = /[？?]|吗|呢|什么|怎么|哪|几|是不是|好不好|行不行|要不要|对不对|有没有/;
    const RE_CARE = /睡|吃|穿|冷|暖|累|身体|早点|注意|喝|休息|药|回家|到|路上|安全|别熬|照顾/;
    const RE_AFFECTION = /喜欢|爱|想你|想抱|抱抱|亲|我的|你的|陪|乖|宝|心动|永远|一直在/;

    function pick(pool, predicate) {
        const list = pool.filter(predicate);
        return list.length ? randomFrom(list) : '';
    }
    function stripEnd(s) {
        return s.replace(/[。！!～~…，,、\s]+$/, '');
    }

    // 随机抽字卡，拼成一句（顺序打乱）
    function replyRandom(pool) {
        const n = Math.min(pool.length, 2 + Math.floor(Math.random() * 3));
        const picked = [];
        const copy = pool.slice();
        for (let i = 0; i < n && copy.length; i++) {
            picked.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
        }
        return picked.map(stripEnd).join('，') + '。';
    }

    // 按语气挑字卡，拼成读起来更连贯的句子
    function replyCoherent(pool) {
        const question = pick(pool, function (s) { return RE_QUESTION.test(s) && s.length <= 14; });
        const care = pick(pool, function (s) { return RE_CARE.test(s) && s.length <= 12; });
        const care2 = pick(pool, function (s) { return RE_CARE.test(s) && s.length <= 12 && s !== care; });
        const love = pick(pool, function (s) { return RE_AFFECTION.test(s) && s.length <= 12; });
        const love2 = pick(pool, function (s) { return RE_AFFECTION.test(s) && s.length <= 12 && s !== love; });
        const soft = pick(pool, function (s) { return s.length <= 4; });

        const templates = [
            [love, care],
            [care, question],
            [love, question],
            [soft, love],
            [love, love2],
            [care, care2],
            [soft, care, question],
            [question],
            [love, care, question],
            [soft, question]
        ].filter(function (t) { return t[0]; });

        if (!templates.length) return replyRandom(pool);
        const parts = randomFrom(templates).filter(Boolean);
        // 问句放最后更自然
        parts.sort(function (a, b) {
            const qa = RE_QUESTION.test(a) ? 1 : 0;
            const qb = RE_QUESTION.test(b) ? 1 : 0;
            return qa - qb;
        });
        const body = parts.map(stripEnd).join('，');
        const tail = RE_QUESTION.test(body) ? '' : randomFrom(['。', '。', '～', '…']);
        return body + tail;
    }

    function generateReply() {
        const pool = allCards();
        if (!pool.length) {
            return randomFrom([
                '我在。',
                '信我收到了，慢慢说，我都听着。',
                '别急，先把日子过好，剩下的交给我。'
            ]);
        }
        // 一半多一点：纯随机抽字卡；稍低概率：拼成连贯的话
        const coherent = Math.random() < 0.42;
        let text = coherent ? replyCoherent(pool) : replyRandom(pool);
        if (!text || !text.trim()) text = replyRandom(pool);
        // 偶尔再补一句，像真的写了两行
        if (Math.random() < 0.3) {
            const extra = coherent ? replyCoherent(pool) : replyRandom(pool);
            if (extra && extra !== text) text = text + '\n' + extra;
        }
        return text;
    }

    /* ---------------- 回信时间 ---------------- */
    function replyDelay() {
        if (Math.random() < 0.08) return 6 * 3600000;                    // 极少数：6 小时
        return (2.5 + Math.random() * 1.5) * 3600000;                    // 2.5 ~ 4 小时
    }

    function scheduleReply(letter) {
        letter.replyAt = Date.now() + replyDelay();
        letter.status = 'waiting';
        save();
        if (el.listSent) render();
        hooks.notify('📮 信已经寄出', '预计 ' + fmtRemain(letter.replyAt - Date.now()) + ' 后收到回信');
    }

    function checkReplies() {
        const now = Date.now();
        let changed = false;
        letters.forEach(function (l) {
            if (l.status === 'waiting' && l.replyAt && now >= l.replyAt) {
                l.status = 'replied';
                l.reply = generateReply();
                l.replyTime = now;
                l.read = false;
                changed = true;
                hooks.notify('📬 梦角回信了', String(l.reply).replace(/\n/g, ' ').slice(0, 24));
                hooks.desktopNotify('梦角回信', String(l.reply).replace(/\n/g, ' ').slice(0, 40), (hooks.getSettings().sinkAvatar || ''));
            }
        });
        if (changed) {
            save();
            render();
        }
    }

    /* ---------------- 渲染 ---------------- */
    function updateBadge(unread) {
        if (el.badge) {
            if (unread > 0) {
                el.badge.textContent = unread > 99 ? '99+' : unread;
                el.badge.style.display = 'flex';
            } else {
                el.badge.style.display = 'none';
            }
        }
        if (el.badgeIndicator) {
            el.badgeIndicator.textContent = unread > 0 ? unread : '';
            el.badgeIndicator.classList.toggle('visible', unread > 0);
        }
    }
    function refreshBadge() {
        const unread = letters.filter(function (l) { return l.status === 'replied' && !l.read; }).length;
        updateBadge(unread);
    }

    function letterCard(l, isInbox) {
        const waiting = l.status === 'waiting';
        const remain = l.replyAt ? l.replyAt - Date.now() : 0;
        const paperStyle = l.bgImage
            ? 'background-image:url(' + l.bgImage + ');background-size:cover;background-position:center;'
            : 'background:' + (l.color || '#fdf7ef') + ';';
        return '<div class="letter-card' + (waiting ? ' waiting' : '') + (isInbox && !l.read ? ' unread' : '') + '" data-id="' + l.id + '">' +
            '<div class="letter-head">' +
                '<span class="letter-time">' + timeAgo(l.timestamp) + '</span>' +
                '<span class="letter-status ' + (waiting ? 'wait' : 'done') + '">' +
                    (waiting ? '✈ 在路上' : '✿ 已回信') +
                '</span>' +
            '</div>' +
            '<div class="letter-paper" style="' + paperStyle + '">' +
                '<div class="letter-text">' + esc(l.content) + '</div>' +
            '</div>' +
            (waiting
                ? '<div class="letter-wait"><span class="dot"></span>梦角正在读你的信，预计 ' + fmtRemain(remain) + ' 后回信</div>'
                : '<div class="letter-reply">' +
                    '<div class="reply-top"><span class="reply-name">✉ 梦角的回信</span><span class="reply-time">' + fmtDateTime(l.replyTime || Date.now()) + '</span></div>' +
                    '<div class="reply-body">' + esc(l.reply).replace(/\n/g, '<br>') + '</div>' +
                  '</div>') +
        '</div>';
    }

    function render() {
        if (!el.listSent) return;
        const sent = letters.slice().sort(function (a, b) { return b.timestamp - a.timestamp; });
        const inbox = letters.filter(function (l) { return l.status === 'replied'; })
            .sort(function (a, b) { return (b.replyTime || 0) - (a.replyTime || 0); });

        el.listSent.innerHTML = sent.length
            ? sent.map(function (l) { return letterCard(l, false); }).join('')
            : '<div class="mail-empty"><div class="empty-art">✉</div><p>还没有寄出的信</p><span>点上面的信纸，写点什么吧</span></div>';

        el.listInbox.innerHTML = inbox.length
            ? inbox.map(function (l) { return letterCard(l, true); }).join('')
            : '<div class="mail-empty"><div class="empty-art">📮</div><p>还没有回信</p><span>信寄出后，慢慢等一场回音</span></div>';

        // 已读交互
        el.listInbox.querySelectorAll('.letter-card').forEach(function (card) {
            card.addEventListener('click', function () {
                const l = letters.find(function (x) { return x.id === card.dataset.id; });
                if (l && !l.read) {
                    l.read = true;
                    save();
                    card.classList.remove('unread');
                    refreshBadge();
                }
            });
        });
        refreshBadge();
    }

    /* ---------------- 写信 ---------------- */
    function openWrite() {
        el.overlay.classList.add('active');
        el.count.textContent = String(el.input.value.length);
        updatePaper();
        setTimeout(function () { el.input.focus(); }, 200);
    }
    function closeWrite() { el.overlay.classList.remove('active'); }

    function updatePaper() {
        if (draftBg) {
            el.paper.style.backgroundImage = 'url(' + draftBg + ')';
            el.paper.style.backgroundColor = 'transparent';
            el.clearBg.style.display = 'inline-flex';
        } else {
            el.paper.style.backgroundImage = 'none';
            el.paper.style.backgroundColor = draftColor;
            el.clearBg.style.display = 'none';
        }
        el.colorDots.forEach(function (dot) {
            dot.classList.toggle('active', !draftBg && dot.dataset.color === draftColor);
        });
    }

    function send() {
        const content = el.input.value.trim();
        if (!content) { el.input.focus(); return; }
        const letter = {
            id: uid(),
            content: content,
            color: draftColor,
            bgImage: draftBg,
            timestamp: Date.now(),
            status: 'waiting',
            replyAt: null,
            reply: '',
            replyTime: null,
            read: false
        };
        letters.push(letter);
        scheduleReply(letter);
        el.input.value = '';
        el.count.textContent = '0';
        closeWrite();
        switchTab('sent');
        render();
    }

    /* ---------------- 页签 ---------------- */
    function switchTab(tab) {
        currentTab = tab;
        el.tabs.forEach(function (b) { b.classList.toggle('active', b.dataset.tab === tab); });
        el.writeArea.classList.toggle('hidden', tab !== 'write');
        el.listSent.classList.toggle('hidden', tab !== 'sent');
        el.listInbox.classList.toggle('hidden', tab !== 'inbox');
        if (tab === 'inbox') {
            let changed = false;
            letters.forEach(function (l) {
                if (l.status === 'replied' && !l.read) { l.read = true; changed = true; }
            });
            if (changed) save();
        }
        render();
    }

    /* ---------------- 对外 ---------------- */
    function init(userHooks) {
        if (userHooks) Object.assign(hooks, userHooks);
        el = {
            page: document.getElementById('mailPage'),
            badge: document.getElementById('mailBadge'),
            badgeIndicator: document.getElementById('mailBadgeIndicator'),
            tabs: Array.prototype.slice.call(document.querySelectorAll('.mail-tabs .tab-btn')),
            writeArea: document.getElementById('mailWriteArea'),
            listSent: document.getElementById('mailSentList'),
            listInbox: document.getElementById('mailInboxList'),
            compose: document.getElementById('mailOpenWriteBtn'),
            overlay: document.getElementById('mailWriteOverlay'),
            close: document.getElementById('mwClose'),
            cancel: document.getElementById('mwCancel'),
            send: document.getElementById('mwSend'),
            input: document.getElementById('mwInput'),
            count: document.getElementById('mwCount'),
            paper: document.getElementById('mwPaper'),
            bgUpload: document.getElementById('mwBgUpload'),
            clearBg: document.getElementById('mwClearBg'),
            estText: document.getElementById('mwEstimate'),
            colorDots: Array.prototype.slice.call(document.querySelectorAll('.mw-color-opt'))
        };

        load();
        render();

        el.tabs.forEach(function (b) {
            b.addEventListener('click', function () { switchTab(b.dataset.tab); });
        });
        if (el.compose) el.compose.addEventListener('click', openWrite);
        el.close.addEventListener('click', closeWrite);
        el.cancel.addEventListener('click', closeWrite);
        el.overlay.addEventListener('click', function (e) {
            if (e.target === el.overlay) closeWrite();
        });
        el.send.addEventListener('click', send);
        el.input.addEventListener('input', function () {
            el.count.textContent = String(el.input.value.length);
        });
        el.colorDots.forEach(function (dot) {
            dot.addEventListener('click', function () {
                draftColor = dot.dataset.color || '#fdf7ef';
                draftBg = null;
                updatePaper();
            });
        });
        el.bgUpload.addEventListener('change', function (e) {
            const f = e.target.files[0];
            if (!f) return;
            const reader = new FileReader();
            reader.onload = function (ev) {
                draftBg = ev.target.result;
                updatePaper();
            };
            reader.readAsDataURL(f);
            el.bgUpload.value = '';
        });
        el.clearBg.addEventListener('click', function () {
            draftBg = null;
            updatePaper();
        });

        if (tickTimer) clearInterval(tickTimer);
        tickTimer = setInterval(function () {
            checkReplies();
            // 只在已发/收信页刷新倒计时，避免打断写信输入
            if (!el.page.classList.contains('hidden') && (currentTab === 'sent' || currentTab === 'inbox')) {
                render();
            }
        }, 30000);
        checkReplies();
    }

    function open() {
        checkReplies();
        render();
        switchTab('write');
    }
    function getLetters() { return letters.slice(); }
    function setLetters(arr) {
        letters = Array.isArray(arr) ? arr : [];
        save();
        render();
    }

    return {
        init: init,
        open: open,
        render: render,
        save: save,
        refreshBadge: refreshBadge,
        getLetters: getLetters,
        setLetters: setLetters
    };
})();