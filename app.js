/* =========================================================
   私密传讯 · 主逻辑
   （聊天 / 朋友圈 / 设置 / 日历 / 字卡 / 通话）
   音乐播放器见 music.js，信箱见 mail.js
   ========================================================= */
(function() {
'use strict';


// =========================================================
// DOM 引用（主要）
// =========================================================
const desktopPage = document.getElementById('desktopPage');
const chatPage = document.getElementById('chatPage');
const momentsPage = document.getElementById('momentsPage');
const visitorPage = document.getElementById('visitorPage');
const profilePage = document.getElementById('profilePage');
const mailPage = document.getElementById('mailPage');
const desktopTime = document.getElementById('desktopTime');
const desktopDate = document.getElementById('desktopDate');
const desktopText = document.getElementById('desktopText');
const desktopBgInput = document.getElementById('desktopBgInput');
const navChat = document.getElementById('navChat');
const navMail = document.getElementById('navMail');
const navMoments = document.getElementById('navMoments');
const navSettings = document.getElementById('navSettings');
const navChatBadge = document.getElementById('navChatBadge');
const chatBackBtn = document.getElementById('chatBackBtn');
const desktopNotif = document.getElementById('desktopNotif');
const notifAvatar = document.getElementById('notifAvatar');
const notifSender = document.getElementById('notifSender');
const notifText = document.getElementById('notifText');
const notifClose = document.getElementById('notifClose');

const momentsBackBtn = document.getElementById('momentsBackBtn');
const momentsPublishBtn = document.getElementById('momentsPublishBtn');
const momentsSettingsBtn = document.getElementById('momentsSettingsBtn');
const momentsVisitorBtn = document.getElementById('momentsVisitorBtn');
const momentsFeed = document.getElementById('momentsFeed');
const momentsList = document.getElementById('momentsList');
const momentsEmpty = document.getElementById('momentsEmpty');
const momentsHeader = document.getElementById('momentsHeader');
const momentsAvatarImg = document.getElementById('momentsAvatarImg');
const momentsUserName = document.getElementById('momentsUserName');
const momentsMotto = document.getElementById('momentsMotto');

const publishOverlay = document.getElementById('publishOverlay');
const publishInput = document.getElementById('publishInput');
const publishClose = document.getElementById('publishClose');
const publishCancel = document.getElementById('publishCancel');
const publishSubmit = document.getElementById('publishSubmit');
const pubPrivacy = document.getElementById('pubPrivacy');
const pubAt = document.getElementById('pubAt');
const pubImages = document.getElementById('pubImages');
const pubImageInput = document.getElementById('pubImageInput');

const forwardOverlay = document.getElementById('forwardOverlay');
const forwardClose = document.getElementById('forwardClose');
const forwardCancel = document.getElementById('forwardCancel');
const forwardSubmit = document.getElementById('forwardSubmit');
const forwardOriginal = document.getElementById('forwardOriginal');
const forwardComment = document.getElementById('forwardComment');

const momentsSettingsOverlay = document.getElementById('momentsSettingsOverlay');
const momentsSettingsClose = document.getElementById('momentsSettingsClose');
const momentsBgPreview = document.getElementById('momentsBgPreview');
const momentsBgBtn = document.getElementById('momentsBgBtn');
const momentsBgInput = document.getElementById('momentsBgInput');
const momentsBgClear = document.getElementById('momentsBgClear');
const momentsMottoInput = document.getElementById('momentsMottoInput');
const sinkMomentsToggle = document.getElementById('sinkMomentsToggle');
const sinkMomentsLabel = document.getElementById('sinkMomentsLabel');
const sinkMomentsInterval = document.getElementById('sinkMomentsInterval');
const visitorRecordToggle = document.getElementById('visitorRecordToggle');
const visitorRecordLabel = document.getElementById('visitorRecordLabel');

const visitorBackBtn = document.getElementById('visitorBackBtn');
const visitorList = document.getElementById('visitorList');
const visitorItems = document.getElementById('visitorItems');
const visitorEmpty = document.getElementById('visitorEmpty');

const profileBackBtn = document.getElementById('profileBackBtn');
const profileHeader = document.getElementById('profileHeader');
const profileName = document.getElementById('profileName');
const profileCount = document.getElementById('profileCount');
const profileAvatarImg = document.getElementById('profileAvatarImg');
const profileList = document.getElementById('profileList');
const profileEmpty = document.getElementById('profileEmpty');

// 信箱弹窗

// =========================================================
// 数据
// =========================================================
let moments = [];
let momentsSettings = {};
let visitors = [];
let forwardTarget = null;
let publishImages = [];

const DEFAULT_MOMENTS_SETTINGS = {
    bg: '',
    motto: '记录生活的点滴',
    sinkMomentsEnabled: true,
    sinkMomentsInterval: 15,
    visitorRecord: true
};

function generateId() { return Date.now().toString(36) + Math.random().toString(36).substr(2, 6); }

function formatTimeAgo(timestamp) {
    const diff = Date.now() - timestamp;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return '刚刚';
    if (mins < 60) return mins + '分钟前';
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours + '小时前';
    const days = Math.floor(hours / 24);
    if (days < 30) return days + '天前';
    const months = Math.floor(days / 30);
    if (months < 12) return months + '个月前';
    return Math.floor(months / 12) + '年前';
}

function randomFrom(arr) { return arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : null; }

function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

// =========================================================
// 朋友圈存储
// =========================================================
function loadMomentsData() {
    try {
        const saved = localStorage.getItem('sinkChat_moments');
        if (saved) {
            const parsed = JSON.parse(saved);
            moments = parsed.moments || [];
            momentsSettings = parsed.settings || {};
            visitors = parsed.visitors || [];
        } else {
            moments = [];
            momentsSettings = { ...DEFAULT_MOMENTS_SETTINGS };
            visitors = [];
            addSampleMoments();
        }
    } catch (e) {
        moments = [];
        momentsSettings = { ...DEFAULT_MOMENTS_SETTINGS };
        visitors = [];
        addSampleMoments();
    }
    for (const key in DEFAULT_MOMENTS_SETTINGS) {
        if (!(key in momentsSettings)) momentsSettings[key] = DEFAULT_MOMENTS_SETTINGS[key];
    }
    saveMomentsData();
}

function saveMomentsData() {
    try {
        localStorage.setItem('sinkChat_moments', JSON.stringify({ moments, settings: momentsSettings,
            visitors }));
    } catch (e) {}
}

function addSampleMoments() {
    const now = Date.now();
    const sinkAvatar = settings && settings.sinkAvatar ? settings.sinkAvatar : '';
    const myAvatar = settings && settings.myAvatar ? settings.myAvatar : '';
    moments = [{
        id: generateId(),
        userId: 'sink',
        userName: '梦角',
        userAvatar: sinkAvatar,
        content: '今天天气真好，适合出门走走 🌞',
        time: now - 3600000 * 2,
        likes: [{ userId: 'user', userName: '我' }],
        comments: [
            { id: generateId(), userId: 'user', userName: '我', content: '确实不错！',
                time: now - 3600000 * 1.5 },
            { id: generateId(), userId: 'sink', userName: '梦角', content: '要不要一起？ 😊',
                time: now - 3600000 * 1.2, replyTo: { userId: 'user', userName: '我' } }
        ],
        forwards: [],
        forwardFrom: null,
        isForward: false,
        forwardComment: '',
        privacy: 'public',
        at: [],
        images: []
    }, {
        id: generateId(),
        userId: 'user',
        userName: '我',
        userAvatar: myAvatar,
        content: '昨晚做了一个很美的梦 🌙',
        time: now - 3600000 * 5,
        likes: [{ userId: 'sink', userName: '梦角' }],
        comments: [
            { id: generateId(), userId: 'sink', userName: '梦角', content: '梦到什么了？',
                time: now - 3600000 * 4.5 }
        ],
        forwards: [],
        forwardFrom: null,
        isForward: false,
        forwardComment: '',
        privacy: 'public',
        at: [],
        images: []
    }];
    moments.push({
        id: generateId(),
        userId: 'sink',
        userName: '梦角',
        userAvatar: sinkAvatar,
        content: '转发一下～ 🌟',
        time: now - 3600000 * 1,
        likes: [],
        comments: [],
        forwards: [],
        forwardFrom: { id: moments[1].id, userId: 'user', userName: '我', content: '昨晚做了一个很美的梦 🌙' },
        isForward: true,
        forwardComment: '我也梦到了 ✨',
        privacy: 'public',
        at: [],
        images: []
    });
    saveMomentsData();
}

// =========================================================
// 朋友圈渲染（精简保留）
// =========================================================
function renderMoments() {
    momentsList.innerHTML = '';
    if (moments.length === 0) {
        momentsEmpty.classList.remove('hidden');
        return;
    }
    momentsEmpty.classList.add('hidden');
    const sorted = [...moments].sort((a, b) => b.time - a.time);
    sorted.forEach(moment => {
        const card = createMomentCard(moment);
        momentsList.appendChild(card);
    });
}

function createMomentCard(moment) {
    const div = document.createElement('div');
    div.className = 'moment-card';
    div.dataset.id = moment.id;

    const isMine = moment.userId === 'user';
    const avatarSrc = moment.userAvatar || (isMine ? (settings.myAvatar || '') : (settings.sinkAvatar ||
    ''));

    const delBtn = document.createElement('button');
    delBtn.className = 'moment-delete';
    delBtn.innerHTML = '🗑️';
    delBtn.title = '删除';
    delBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (confirm('确定删除这条朋友圈吗？')) {
            const idx = moments.findIndex(m => m.id === moment.id);
            if (idx > -1) {
                moments.splice(idx, 1);
                saveMomentsData();
                renderMoments();
            }
        }
    });
    div.appendChild(delBtn);

    const header = document.createElement('div');
    header.className = 'moment-header';
    header.innerHTML = `
        <div class="m-user">
            <div class="m-name" data-userid="${moment.userId}">${moment.userName}</div>
            <div class="m-time">${formatTimeAgo(moment.time)}</div>
        </div>
        <div class="m-avatar" data-userid="${moment.userId}">
            <img src="${avatarSrc || ''}" alt="${moment.userName}" onerror="this.style.display='none'">
        </div>
    `;
    const nameEl = header.querySelector('.m-name');
    const avatarEl = header.querySelector('.m-avatar');
    const enterProfile = () => {
        if (moment.userId === 'sink') showProfile('sink', '梦角', settings.sinkAvatar || '');
        else if (moment.userId === 'user') showProfile('user', '我', settings.myAvatar || '');
    };
    nameEl.addEventListener('click', enterProfile);
    avatarEl.addEventListener('click', enterProfile);

    const privacyDiv = document.createElement('div');
    privacyDiv.className = 'moment-privacy';
    const privacyMap = { public: '🌍 公开', private: '🔒 私密', friends: '👥 好友可见' };
    privacyDiv.innerHTML = `<span class="tag">${privacyMap[moment.privacy] || '🌍 公开'}</span>`;
    if (moment.at && moment.at.length > 0) {
        privacyDiv.innerHTML += ` <span>@${moment.at.join('、')}</span>`;
    }

    const body = document.createElement('div');
    body.className = 'moment-body';
    if (moment.isForward) {
        const badge = document.createElement('div');
        badge.className = 'forward-badge';
        badge.textContent = '🔄 转发';
        body.appendChild(badge);
        if (moment.forwardComment) {
            const fc = document.createElement('div');
            fc.className = 'forward-comment';
            fc.textContent = '💬 ' + moment.forwardComment;
            body.appendChild(fc);
        }
        if (moment.forwardFrom) {
            const orig = document.createElement('div');
            orig.className = 'forward-original';
            orig.innerHTML =
                `<span class="f-sender">${moment.forwardFrom.userName}</span>：${moment.forwardFrom.content}`;
            body.appendChild(orig);
        }
    }
    const contentP = document.createElement('div');
    contentP.textContent = moment.content;
    body.appendChild(contentP);

    if (moment.images && moment.images.length > 0) {
        const imgDiv = document.createElement('div');
        imgDiv.className = 'moment-images';
        const count = moment.images.length;
        moment.images.forEach((img, idx) => {
            const item = document.createElement('div');
            item.className = 'img-item';
            if (count === 1) item.classList.add('single');
            const imgEl = document.createElement('img');
            imgEl.src = img;
            imgEl.alt = '图片';
            imgEl.addEventListener('click', () => { window.open(img, '_blank'); });
            item.appendChild(imgEl);
            imgDiv.appendChild(item);
        });
        body.appendChild(imgDiv);
    }

    const likesDiv = document.createElement('div');
    likesDiv.className = 'moment-likes';
    if (moment.likes && moment.likes.length > 0) {
        const likeAvatars = moment.likes.slice(0, 8).map(l => {
            const src = l.userId === 'sink' ? (settings.sinkAvatar || '') : (settings
            .myAvatar || '');
            return `<div class="like-avatar"><img src="${src}" onerror="this.style.display='none'" alt="${l.userName}"></div>`;
        }).join('');
        const more = moment.likes.length > 8 ? `<span class="like-count">+${moment.likes.length-8}</span>` :
            '';
        likesDiv.innerHTML = `❤️ ${likeAvatars} ${more}`;
    }

    const commentsDiv = document.createElement('div');
    commentsDiv.className = 'moment-comments';
    if (moment.comments && moment.comments.length > 0) {
        moment.comments.forEach(cmt => {
            const item = document.createElement('div');
            item.className = 'comment-item';
            let replyHtml = '';
            if (cmt.replyTo) {
                replyHtml =
                    ` <span class="c-reply">回复</span> <span class="c-sender" data-userid="${cmt.replyTo.userId}">${cmt.replyTo.userName}</span>`;
            }
            item.innerHTML = `
                <span class="c-sender" data-userid="${cmt.userId}">${cmt.userName}</span>${replyHtml}
                <span class="c-text">：${cmt.content}</span>
                <button class="c-del" data-cmtid="${cmt.id}">✕</button>
            `;
            item.querySelectorAll('.c-sender').forEach(el => {
                el.addEventListener('click', function() {
                    const uid = this.dataset.userid;
                    if (uid === 'sink') showProfile('sink', '梦角', settings
                        .sinkAvatar || '');
                    else if (uid === 'user') showProfile('user', '我', settings
                        .myAvatar || '');
                });
            });
            const delBtn2 = item.querySelector('.c-del');
            delBtn2.addEventListener('click', function(e) {
                e.stopPropagation();
                const cmtId = this.dataset.cmtid;
                const m = moments.find(mm => mm.id === moment.id);
                if (m) {
                    const idx = m.comments.findIndex(c => c.id === cmtId);
                    if (idx > -1) m.comments.splice(idx, 1);
                    saveMomentsData();
                    renderMoments();
                }
            });
            commentsDiv.appendChild(item);
        });
    }

    const actions = document.createElement('div');
    actions.className = 'moment-actions';

    const isLiked = moment.likes && moment.likes.some(l => l.userId === 'user');
    const likeCount = moment.likes ? moment.likes.length : 0;
    const likeBtn = document.createElement('button');
    likeBtn.className = 'act-btn' + (isLiked ? ' liked' : '');
    likeBtn.innerHTML = `<span class="icon icon-like"></span> <span class="count">${likeCount > 0 ? likeCount : ''}</span>`;
    likeBtn.addEventListener('click', function() { toggleLike(moment.id); });

    const commentBtn = document.createElement('button');
    commentBtn.className = 'act-btn';
    commentBtn.innerHTML =
        `<span class="icon icon-comment"></span> <span class="count">${moment.comments ? moment.comments.length : 0}</span>`;
    commentBtn.addEventListener('click', function() {
        const input = card.querySelector('.comment-input-row input');
        if (input) { input.focus();
            input.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    });

    const forwardBtn = document.createElement('button');
    forwardBtn.className = 'act-btn';
    forwardBtn.innerHTML = `<span class="icon icon-forward"></span>`;
    forwardBtn.addEventListener('click', function() { openForwardModal(moment.id); });

    actions.appendChild(likeBtn);
    actions.appendChild(commentBtn);
    actions.appendChild(forwardBtn);

    const commentRow = document.createElement('div');
    commentRow.className = 'comment-input-row';
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = '写评论…';
    input.maxLength = 200;
    const sendBtn = document.createElement('button');
    sendBtn.className = 'cmt-send';
    sendBtn.textContent = '➤';
    sendBtn.addEventListener('click', function() {
        const text = input.value.trim();
        if (text) { addComment(moment.id, text);
            input.value = ''; }
    });
    input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            const text = this.value.trim();
            if (text) { addComment(moment.id, text);
                this.value = ''; }
        }
    });
    commentRow.appendChild(input);
    commentRow.appendChild(sendBtn);

    div.appendChild(header);
    div.appendChild(privacyDiv);
    div.appendChild(body);
    if (moment.likes && moment.likes.length > 0) div.appendChild(likesDiv);
    if (moment.comments && moment.comments.length > 0) div.appendChild(commentsDiv);
    div.appendChild(actions);
    div.appendChild(commentRow);

    return div;
}

// =========================================================
// 朋友圈操作
// =========================================================
function toggleLike(momentId) {
    const moment = moments.find(m => m.id === momentId);
    if (!moment) return;
    if (!moment.likes) moment.likes = [];
    const idx = moment.likes.findIndex(l => l.userId === 'user');
    if (idx > -1) {
        moment.likes.splice(idx, 1);
    } else {
        moment.likes.push({ userId: 'user', userName: '我' });
        if (momentsSettings.sinkMomentsEnabled && Math.random() < 0.3) {
            if (!moment.likes.find(l => l.userId === 'sink')) {
                moment.likes.push({ userId: 'sink', userName: '梦角' });
                notifyInteraction('梦角点赞了你的朋友圈', moment.content.substring(0, 20));
            }
        }
    }
    saveMomentsData();
    renderMoments();
}

function addComment(momentId, text) {
    const moment = moments.find(m => m.id === momentId);
    if (!moment) return;
    if (!moment.comments) moment.comments = [];
    const cmt = { id: generateId(), userId: 'user', userName: '我', content: text, time: Date.now() };
    moment.comments.push(cmt);
    saveMomentsData();
    renderMoments();
    if (momentsSettings.sinkMomentsEnabled && Math.random() < 0.25) {
        setTimeout(() => {
            const sinkReply = ['嗯嗯', '确实', '+1', '哈哈', '好棒', '喜欢', '支持', '❤️', '😊', '👍'];
            const reply = sinkReply[Math.floor(Math.random() * sinkReply.length)];
            const rcmt = {
                id: generateId(),
                userId: 'sink',
                userName: '梦角',
                content: reply,
                time: Date.now(),
                replyTo: { userId: 'user', userName: '我' }
            };
            moment.comments.push(rcmt);
            saveMomentsData();
            renderMoments();
            notifyInteraction('梦角评论了你的朋友圈', reply);
        }, 1000 + Math.random() * 1500);
    }
}

function publishMoment(content, privacy, at, images) {
    const avatar = settings.myAvatar || '';
    const moment = {
        id: generateId(),
        userId: 'user',
        userName: '我',
        userAvatar: avatar,
        content: content.trim(),
        time: Date.now(),
        likes: [],
        comments: [],
        forwards: [],
        forwardFrom: null,
        isForward: false,
        forwardComment: '',
        privacy: privacy || 'public',
        at: at || [],
        images: images || []
    };
    moments.push(moment);
    saveMomentsData();
    renderMoments();
    if (momentsSettings.sinkMomentsEnabled && Math.random() < 0.5) {
        setTimeout(() => {
            const m = moments.find(mm => mm.id === moment.id);
            if (m) {
                if (!m.likes) m.likes = [];
                if (!m.likes.find(l => l.userId === 'sink')) {
                    m.likes.push({ userId: 'sink', userName: '梦角' });
                    saveMomentsData();
                    renderMoments();
                    notifyInteraction('梦角点赞了你的朋友圈', moment.content.substring(0, 20));
                }
            }
        }, 2000 + Math.random() * 2000);
    }
}

function publishSinkMoment() {
    if (!momentsSettings.sinkMomentsEnabled) return;
    const sinkName = settings.sinkName || '梦角';
    const avatar = settings.sinkAvatar || '';
    const wordCardsAll = window.__sinkChat ? window.__sinkChat.wordCards() : null;
    let content = '';
    if (wordCardsAll) {
        const all = [];
        for (const [g, items] of Object.entries(wordCardsAll)) { all.push(...items); }
        if (all.length > 0) {
            const count = Math.min(2 + Math.floor(Math.random() * 3), all.length);
            const shuffled = [...all].sort(() => Math.random() - 0.5);
            content = shuffled.slice(0, count).join(' ');
        }
    }
    if (!content) {
        const fallback = ['今天心情不错 🌸', '想你 ❤️', '刚看到一个有趣的东西', '天气真好 ☀️', '晚安 🌙', '早安 ☀️', '在听歌 🎵',
            '今天有点累', '开心的一天 ✨'
        ];
        content = fallback[Math.floor(Math.random() * fallback.length)];
    }

    let at = [];
    if (Math.random() < 0.35) {
        at = ['我'];
        content += ' @我';
    }

    const moment = {
        id: generateId(),
        userId: 'sink',
        userName: sinkName,
        userAvatar: avatar,
        content: content,
        time: Date.now(),
        likes: [],
        comments: [],
        forwards: [],
        forwardFrom: null,
        isForward: false,
        forwardComment: '',
        privacy: 'public',
        at: at,
        images: []
    };
    moments.push(moment);
    saveMomentsData();
    renderMoments();
    if (at.length > 0) {
        notifyInteraction('梦角在朋友圈中提到了你', content.substring(0, 30));
    } else {
        notifyInteraction('梦角发布了新朋友圈', content.substring(0, 30));
    }
    if (!desktopPage.classList.contains('hidden')) {
        showDesktopNotif('梦角发布了朋友圈', content, avatar);
    }
    if (settings.notification) {
        showNotification('📷 梦角发布了朋友圈', content);
    }
}

function openForwardModal(momentId) {
    const moment = moments.find(m => m.id === momentId);
    if (!moment) return;
    forwardTarget = moment;
    forwardOriginal.innerHTML =
        `<span class="fw-sender">${moment.userName}</span>：${moment.content}`;
    forwardComment.value = '';
    forwardOverlay.classList.add('active');
}

function closeForwardModal() { forwardOverlay.classList.remove('active');
    forwardTarget = null; }

function confirmForward() {
    if (!forwardTarget) return;
    const comment = forwardComment.value.trim();
    const avatar = settings.myAvatar || '';
    const moment = {
        id: generateId(),
        userId: 'user',
        userName: '我',
        userAvatar: avatar,
        content: '转发了一条朋友圈',
        time: Date.now(),
        likes: [],
        comments: [],
        forwards: [],
        forwardFrom: {
            id: forwardTarget.id,
            userId: forwardTarget.userId,
            userName: forwardTarget.userName,
            content: forwardTarget.content
        },
        isForward: true,
        forwardComment: comment || '',
        privacy: 'public',
        at: [],
        images: []
    };
    moments.push(moment);
    saveMomentsData();
    renderMoments();
    closeForwardModal();
    if (momentsSettings.sinkMomentsEnabled && Math.random() < 0.3) {
        setTimeout(() => {
            const sinkAvatar = settings.sinkAvatar || '';
            const sinkMoment = {
                id: generateId(),
                userId: 'sink',
                userName: settings.sinkName || '梦角',
                userAvatar: sinkAvatar,
                content: '转发了一条朋友圈',
                time: Date.now(),
                likes: [],
                comments: [],
                forwards: [],
                forwardFrom: {
                    id: forwardTarget.id,
                    userId: forwardTarget.userId,
                    userName: forwardTarget.userName,
                    content: forwardTarget.content
                },
                isForward: true,
                forwardComment: '我也觉得不错 ✨',
                privacy: 'public',
                at: [],
                images: []
            };
            moments.push(sinkMoment);
            saveMomentsData();
            renderMoments();
            notifyInteraction('梦角转发了你的朋友圈', forwardTarget.content.substring(0, 20));
        }, 3000 + Math.random() * 2000);
    }
}

function showProfile(userId, userName, userAvatar) {
    const userMoments = moments.filter(m => m.userId === userId);
    profilePage.classList.remove('hidden');
    momentsPage.classList.add('hidden');
    profileName.textContent = userName;
    profileCount.textContent = `共 ${userMoments.length} 条朋友圈`;
    profileAvatarImg.src = userAvatar || '';
    if (momentsSettings.bg) {
        profileHeader.style.backgroundImage = 'url(' + momentsSettings.bg + ')';
    } else {
        profileHeader.style.backgroundImage = 'none';
        profileHeader.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    }
    profileList.innerHTML = '';
    if (userMoments.length === 0) {
        profileEmpty.classList.remove('hidden');
        return;
    }
    profileEmpty.classList.add('hidden');
    const sorted = [...userMoments].sort((a, b) => b.time - a.time);
    sorted.forEach(m => {
        const card = createMomentCard(m);
        profileList.appendChild(card);
    });
}

function hideProfile() {
    profilePage.classList.add('hidden');
    momentsPage.classList.remove('hidden');
    renderMoments();
}

function addVisitor(visitorId, visitorName, visitorAvatar) {
    if (!momentsSettings.visitorRecord) return;
    if (visitorId === 'user') return;
    const recent = visitors.filter(v => v.visitorId === visitorId && (Date.now() - v.time < 1800000));
    if (recent.length > 0) return;
    visitors.unshift({ visitorId, visitorName, visitorAvatar: visitorAvatar || '', time: Date.now() });
    if (visitors.length > 200) visitors = visitors.slice(0, 200);
    saveMomentsData();
}

function renderVisitors() {
    visitorItems.innerHTML = '';
    if (visitors.length === 0) { visitorEmpty.classList.remove('hidden'); return; }
    visitorEmpty.classList.add('hidden');
    visitors.forEach(v => {
        const item = document.createElement('div');
        item.className = 'visitor-item';
        item.innerHTML = `
            <div class="v-avatar"><img src="${v.visitorAvatar || ''}" onerror="this.style.display='none'" alt="${v.visitorName}"></div>
            <div class="v-info">
                <div class="v-name">${v.visitorName}</div>
                <div class="v-time">${formatTimeAgo(v.time)}</div>
            </div>
        `;
        visitorItems.appendChild(item);
    });
}

function showVisitors() {
    visitorPage.classList.remove('hidden');
    momentsPage.classList.add('hidden');
    renderVisitors();
}

function hideVisitors() { visitorPage.classList.add('hidden');
    momentsPage.classList.remove('hidden'); }

function openMomentsSettings() {
    momentsSettingsOverlay.classList.add('active');
    if (momentsSettings.bg) {
        momentsBgPreview.style.backgroundImage = 'url(' + momentsSettings.bg + ')';
        momentsBgPreview.style.backgroundSize = 'cover';
        momentsBgPreview.style.backgroundPosition = 'center';
    } else {
        momentsBgPreview.style.backgroundImage = 'none';
        momentsBgPreview.style.backgroundColor = '#f0f2f5';
    }
    momentsMottoInput.value = momentsSettings.motto || '';
    if (momentsSettings.sinkMomentsEnabled) {
        sinkMomentsToggle.classList.add('active');
        sinkMomentsLabel.textContent = '开启';
    } else {
        sinkMomentsToggle.classList.remove('active');
        sinkMomentsLabel.textContent = '关闭';
    }
    sinkMomentsInterval.value = momentsSettings.sinkMomentsInterval || 15;
    if (momentsSettings.visitorRecord !== false) {
        visitorRecordToggle.classList.add('active');
        visitorRecordLabel.textContent = '开启';
    } else {
        visitorRecordToggle.classList.remove('active');
        visitorRecordLabel.textContent = '关闭';
    }
}

function closeMomentsSettings() {
    momentsSettingsOverlay.classList.remove('active');
    const motto = momentsMottoInput.value.trim();
    if (motto) { momentsSettings.motto = motto;
        momentsMotto.textContent = motto;
        saveMomentsData(); }
}

let sinkMomentsTimer = null;

function startSinkMoments() {
    if (sinkMomentsTimer) clearInterval(sinkMomentsTimer);
    if (!momentsSettings.sinkMomentsEnabled) return;
    const interval = (momentsSettings.sinkMomentsInterval || 15) * 60000;
    const actualInterval = interval * (0.7 + Math.random() * 0.6);
    sinkMomentsTimer = setInterval(() => {
        if (Math.random() < 0.6) return;
        publishSinkMoment();
    }, Math.max(180000, actualInterval));
}

// =========================================================
// 通知
// =========================================================
function notifyInteraction(title, body) {
    if (!desktopPage.classList.contains('hidden')) {
        showDesktopNotif(title, body, settings.sinkAvatar || '');
    }
    if (settings.notification) {
        showNotification(title, body);
    }
}

// =========================================================
// 页面切换
// =========================================================
function showDesktop() {
    desktopPage.classList.remove('hidden');
    chatPage.classList.add('hidden');
    momentsPage.classList.add('hidden');
    visitorPage.classList.add('hidden');
    profilePage.classList.add('hidden');
    mailPage.classList.add('hidden');
    updateDesktopClock();
}

function showChat() {
    desktopPage.classList.add('hidden');
    chatPage.classList.remove('hidden');
    momentsPage.classList.add('hidden');
    visitorPage.classList.add('hidden');
    profilePage.classList.add('hidden');
    mailPage.classList.add('hidden');
    renderMessages();
}

function showMoments() {
    desktopPage.classList.add('hidden');
    chatPage.classList.add('hidden');
    momentsPage.classList.remove('hidden');
    visitorPage.classList.add('hidden');
    profilePage.classList.add('hidden');
    mailPage.classList.add('hidden');
    momentsAvatarImg.src = settings.myAvatar || '';
    momentsUserName.textContent = '我';
    momentsMotto.textContent = momentsSettings.motto || '记录生活的点滴';
    if (momentsSettings.bg) {
        momentsHeader.style.backgroundImage = 'url(' + momentsSettings.bg + ')';
    } else {
        momentsHeader.style.backgroundImage = 'none';
        momentsHeader.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    }
    renderMoments();
    if (momentsSettings.visitorRecord !== false) {
        const visitorName = settings.sinkName || '梦角';
        const visitorAvatar = settings.sinkAvatar || '';
        addVisitor('sink', visitorName, visitorAvatar);
    }
}

function showMail() {
    var _app = document.getElementById('app');
    if (_app) { _app.scrollLeft = 0; _app.scrollTop = 0; }
    desktopPage.classList.add('hidden');
    chatPage.classList.add('hidden');
    momentsPage.classList.add('hidden');
    visitorPage.classList.add('hidden');
    profilePage.classList.add('hidden');
    mailPage.classList.remove('hidden');
    SinkMail.open();
}

navChat.addEventListener('click', function() { showChat();
    hideDesktopNotif(); });
chatBackBtn.addEventListener('click', function() { showDesktop();
    updateDesktopClock(); });
navMoments.addEventListener('click', function() { showMoments(); });
navMail.addEventListener('click', function() { showMail(); });
momentsBackBtn.addEventListener('click', showDesktop);
profileBackBtn.addEventListener('click', hideProfile);
mailBackBtn.addEventListener('click', showDesktop);

// =========================================================
// 通知（桌面和系统）
// =========================================================
let notifTimer = null;

function showDesktopNotif(sender, text, avatar) {
    notifSender.textContent = sender || '梦角';
    notifText.textContent = text || '新消息';
    if (avatar) { notifAvatar.src = avatar; } else { notifAvatar.src = settings.sinkAvatar || ''; }
    desktopNotif.classList.add('visible');
    if (notifTimer) clearTimeout(notifTimer);
    notifTimer = setTimeout(() => { hideDesktopNotif(); }, 5000);
}

function hideDesktopNotif() {
    desktopNotif.classList.remove('visible');
    if (notifTimer) { clearTimeout(notifTimer);
        notifTimer = null; }
}
notifClose.addEventListener('click', function(e) { e.stopPropagation();
    hideDesktopNotif(); });
desktopNotif.addEventListener('click', function() { hideDesktopNotif();
    showChat(); });

function updateDesktopBadge() {
    const unread = messages.filter(m => m.sender === 'other' && !m.read).length;
    if (unread > 0) {
        navChatBadge.textContent = unread > 99 ? '99+' : unread;
        navChatBadge.style.display = 'flex';
    } else {
        navChatBadge.style.display = 'none';
    }
}

// =========================================================
// 聊天功能（精简保留 - 仅保留核心变量和函数）
// =========================================================
let messages = [];
let settings = {};
let statusTimeout = null;
let musicLogs = [];
let calendarEvents = [];
let currentViewDate = new Date();
let selectedDate = null;
let emojis = [];
let wordCards = {};
let currentGroup = '全部';
let wcSearchQuery = '';
let wcSelected = new Set();
let replyToMsg = null;
let longPressTimer = null;
let longPressTarget = null;
let sinkActiveTimer = null;
let callState = 'idle';
let callTimerInterval = null;
let callSeconds = 0;
let isMiniModeCall = false;
let callDragging = false;
let callDragOffsetX = 0,
    callDragOffsetY = 0;

const chatMessages = document.getElementById('chatMessages');
const messageContainer = document.getElementById('messageContainer');
const emptyState = document.getElementById('emptyState');
const msgInput = document.getElementById('msgInput');
const sendBtn = document.getElementById('sendBtn');
const headerName = document.getElementById('headerName');
const headerAvatarImg = document.getElementById('headerAvatarImg');
const statusState = document.getElementById('statusState');
const statusMood = document.getElementById('statusMood');
const statusTyping = document.getElementById('statusTyping');

const settingsOverlay = document.getElementById('settingsOverlay');
const settingsPanel = document.getElementById('settingsPanel');
const settingsClose = document.getElementById('settingsClose');
const myAvatarImg = document.getElementById('myAvatarImg');
const myAvatarInput = document.getElementById('myAvatarInput');
const myAvatarPlaceholder = document.getElementById('myAvatarPlaceholder');
const sinkAvatarImg = document.getElementById('sinkAvatarImg');
const sinkAvatarInput = document.getElementById('sinkAvatarInput');
const sinkAvatarPlaceholder = document.getElementById('sinkAvatarPlaceholder');
const sinkNameInput = document.getElementById('sinkNameInput');
const bgInput = document.getElementById('bgInput');
const bgPreview = document.getElementById('bgPreview');
const bgClear = document.getElementById('bgClear');
const exportDataBtn = document.getElementById('exportDataBtn');
const importDataBtn = document.getElementById('importDataBtn');
const importFileInput = document.getElementById('importFileInput');
const clearMessagesBtn = document.getElementById('clearMessagesBtn');
const resetAllBtn = document.getElementById('resetAllBtn');
const callCoverInput = document.getElementById('callCoverInput');
const callCoverPreview = document.getElementById('callCoverPreview');
const callCoverClear = document.getElementById('callCoverClear');
const replySpeedMin = document.getElementById('replySpeedMin');
const replySpeedMax = document.getElementById('replySpeedMax');
const replyMaxCount = document.getElementById('replyMaxCount');
const sinkActiveToggle = document.getElementById('sinkActiveToggle');
const sinkActiveLabel = document.getElementById('sinkActiveLabel');
const sinkCombineToggle = document.getElementById('sinkCombineToggle');
const sinkCombineLabel = document.getElementById('sinkCombineLabel');
const notificationToggle = document.getElementById('notificationToggle');
const notificationLabel = document.getElementById('notificationLabel');
const soundToggle = document.getElementById('soundToggle');
const soundToggleLabel = document.getElementById('soundToggleLabel');
const soundStyleSelect = document.getElementById('soundStyleSelect');
const soundPreviewBtn = document.getElementById('soundPreviewBtn');

const wordcardEntry = document.getElementById('wordcardEntry');
const wordcardOverlay = document.getElementById('wordcardOverlay');
const wordcardPanel = document.getElementById('wordcardPanel');
const wordcardClose = document.getElementById('wordcardClose');
const wcTabs = document.getElementById('wcTabs');
const wcSearch = document.getElementById('wcSearch');
const wcList = document.getElementById('wcList');
const wcAddBtn = document.getElementById('wcAddBtn');
const wcBatchBtn = document.getElementById('wcBatchBtn');
const wcSelectAll = document.getElementById('wcSelectAll');
const wcDeleteSelected = document.getElementById('wcDeleteSelected');
const wcImportFileBtn = document.getElementById('wcImportFileBtn');
const wcFileInput = document.getElementById('wcFileInput');
const wcExportBtn = document.getElementById('wcExportBtn');
const wcResetDefault = document.getElementById('wcResetDefault');
const wcBatchOverlay = document.getElementById('wcBatchOverlay');
const wcBatchText = document.getElementById('wcBatchText');
const wcBatchCount = document.getElementById('wcBatchCount');
const wcBatchCancel = document.getElementById('wcBatchCancel');
const wcBatchConfirm = document.getElementById('wcBatchConfirm');
const wcBatchClose = document.getElementById('wcBatchClose');

const calendarBtn = document.getElementById('calendarBtn');
const calendarModal = document.getElementById('calendarModal');
const closeCalendar = document.getElementById('closeCalendar');
const calMonthYear = document.getElementById('calMonthYear');
const calDays = document.getElementById('calDays');
const calPrev = document.getElementById('calPrev');
const calNext = document.getElementById('calNext');
const calJumpYear = document.getElementById('calJumpYear');
const calJumpMonth = document.getElementById('calJumpMonth');
const calJumpBtn = document.getElementById('calJumpBtn');
const calEventDetail = document.getElementById('calEventDetail');
const detailDate = document.getElementById('detailDate');
const detailList = document.getElementById('detailList');
const detailEventInput = document.getElementById('detailEventInput');
const detailEventType = document.getElementById('detailEventType');
const detailAddBtn = document.getElementById('detailAddBtn');
const calAllEvents = document.getElementById('calAllEvents');
const calTabBtns = document.querySelectorAll('.cal-event-tabs .tab-btn');

const styleBtn = document.getElementById('styleBtn');
const styleModal = document.getElementById('styleModal');
const closeStyle = document.getElementById('closeStyle');
const modeOptions = document.getElementById('modeOptions');
const themeColorOptions = document.getElementById('themeColorOptions');
const bubbleStyleOptions = document.getElementById('bubbleStyleOptions');
const bubbleOpacitySlider = document.getElementById('bubbleOpacitySlider');
const bubbleOpacityValue = document.getElementById('bubbleOpacityValue');
const fontOptions = document.getElementById('fontOptions');

const emojiBtn = document.getElementById('emojiBtn');
const emojiPanel = document.getElementById('emojiPanel');
const emojiGrid = document.getElementById('emojiGrid');

const callBtn = document.getElementById('callBtn');
const callOverlay = document.getElementById('callOverlay');
const callBg = document.getElementById('callBg');
const callAvatarImg = document.getElementById('callAvatarImg');
const callName = document.getElementById('callName');
const callStatus = document.getElementById('callStatus');
const callTimer = document.getElementById('callTimer');
const callHangupBtn = document.getElementById('callHangupBtn');
const callAnswerBtn = document.getElementById('callAnswerBtn');
const callMinimizeBtn = document.getElementById('callMinimizeBtn');
const callMini = document.getElementById('callMini');
const miniAvatarImg = document.getElementById('miniAvatarImg');
const miniTimer = document.getElementById('miniTimer');
const miniStatus = document.getElementById('miniStatus');
const miniHangupBtn = document.getElementById('miniHangupBtn');

const musicHeaderBtn = document.getElementById('musicHeaderBtn');

const contextMenu = document.getElementById('contextMenu');
const menuReply = document.getElementById('menuReply');
const menuRevoke = document.getElementById('menuRevoke');
const replyPreview = document.getElementById('replyPreview');
const replySender = document.getElementById('replySender');
const replyText = document.getElementById('replyText');
const replyCancel = document.getElementById('replyCancel');

const loadingScreen = document.getElementById('loadingScreen');
const loadingProgressBar = document.getElementById('loadingProgressBar');
const loadingProgressLabel = document.getElementById('loadingProgressLabel');

// =========================================================
// 常量
// =========================================================
const { DEFAULT_SINK_NAME, MOODS, STATES, DEFAULT_WORD_CARDS, FONT_MAP } = window.SINK_DATA;

// =========================================================
// 主题模式与颜色
// =========================================================
let currentMode = 'day'; // 'day' or 'night'

// 莫奈系 + 马卡龙系 12 套主题色，具体色值写在 css/theme.css
const PALETTES = [
    'monet-water', 'monet-garden', 'monet-hay', 'monet-iris', 'monet-mist', 'monet-dusk',
    'macaron-pink', 'macaron-mint', 'macaron-cream', 'macaron-taro', 'macaron-sky', 'macaron-peach'
];
const BUBBLE_PRESETS = ['kr-cream', 'kr-milk', 'kr-oat', 'kr-mint', 'kr-film', 'kr-jelly'];

let currentThemeColor = 'monet-water';

function applyTheme() {
    // 移除旧模式与旧色板
    document.body.classList.remove('theme-day', 'theme-night');
    PALETTES.forEach(function(p) { document.body.classList.remove('palette-' + p); });
    // 应用模式
    document.body.classList.add(currentMode === 'day' ? 'theme-day' : 'theme-night');
    // 应用色板
    if (currentThemeColor && currentThemeColor !== 'default') {
        document.body.classList.add('palette-' + currentThemeColor);
    }
    // 更新UI选项
    document.querySelectorAll('#modeOptions .opt').forEach(el => {
        el.classList.toggle('active', el.dataset.value === currentMode);
    });
    document.querySelectorAll('#themeColorOptions .opt').forEach(el => {
        el.classList.toggle('active', el.dataset.value === currentThemeColor);
    });
    // 同步色板分组页签
    const group = currentThemeColor.indexOf('macaron') === 0 ? 'macaron' : 'monet';
    document.querySelectorAll('#paletteGroupTabs .pt-tab').forEach(el => {
        el.classList.toggle('active', el.dataset.group === group);
    });
    document.querySelectorAll('[data-palette-group]').forEach(el => {
        el.classList.toggle('hidden', el.dataset.paletteGroup !== group);
    });
    // 保存设置
    settings.mode = currentMode;
    settings.themeColor = currentThemeColor;
    saveData();
}

// =========================================================
// 音效
// =========================================================
let audioCtx = null;

function initAudioContext() {
    if (!audioCtx) audioCtx = new(window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
}

function playSoundEffect(style) {
    try {
        const ctx = initAudioContext();
        if (!ctx) return;
        if (style === 'soft') playSoftTyping(ctx);
        else if (style === 'crisp') playCrispTyping(ctx);
        else if (style === 'warm') playWarmTyping(ctx);
        else playSoftTyping(ctx);
    } catch (e) {}
}

function playSoftTyping(ctx) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200 + Math.random() * 400, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
    const bufferSize = ctx.sampleRate * 0.015;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) { data[i] = (Math.random() * 2 - 1) * 0.03; }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.04, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
    noise.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.02);
}

function playCrispTyping(ctx) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(800 + Math.random() * 500, now);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 3000;
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.025);
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(2000 + Math.random() * 600, now);
    gain2.gain.setValueAtTime(0.03, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now);
    osc2.stop(now + 0.02);
}

function playWarmTyping(ctx) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(500 + Math.random() * 300, now);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
    const bufferSize = ctx.sampleRate * 0.02;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) { data[i] = (Math.random() * 2 - 1) * 0.025; }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseGain = ctx.createGain();
    const nf = ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = 800;
    noiseGain.gain.setValueAtTime(0.06, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    noise.connect(nf);
    nf.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.04);
}

function previewSound() { playSoundEffect(soundStyleSelect.value); }

// =========================================================
// 通知（系统）
// =========================================================
function requestNotificationPermission() {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') { alert('桌面通知已被拒绝，请在浏览器设置中重新授权'); return false; }
    Notification.requestPermission().then(function(permission) {
        if (permission === 'granted') {
            notificationToggle.classList.add('active');
            notificationLabel.textContent = '开启';
            settings.notification = true;
            saveData();
            showNotification('🔔 通知已开启', '梦角发消息时会在这里通知你 ✨');
        } else {
            notificationToggle.classList.remove('active');
            notificationLabel.textContent = '关闭';
            settings.notification = false;
            saveData();
            alert('通知权限被拒绝，可以在浏览器设置中重新开启');
        }
    });
    return false;
}

function showNotification(title, body) {
    if (!settings.notification) return;
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') {
        if (settings.notification) requestNotificationPermission();
        return;
    }
    try {
        const options = { body: body || '', icon: settings.sinkAvatar || '', silent: true,
            tag: 'sinkChat' + Date.now(), requireInteraction: false };
        const n = new Notification(title, options);
        setTimeout(() => n.close(), 5000);
    } catch (e) {}
}

// =========================================================
// 聊天状态
// =========================================================
function updateStatus() {
    statusState.textContent = settings.statusState || '静候';
    statusMood.textContent = settings.statusMood || '🌙';
    saveData();
}

function randomStatus() {
    const state = randomFrom(STATES);
    const mood = randomFrom(MOODS);
    settings.statusState = state;
    settings.statusMood = mood;
    updateStatus();
    const duration = randomInt(15000, 5 * 3600000);
    if (statusTimeout) clearTimeout(statusTimeout);
    statusTimeout = setTimeout(() => { randomStatus(); }, duration);
}

function showTyping(show) { statusTyping.style.display = show ? 'flex' : 'none'; }

function applyBubbleOpacity(value) {
    const opacity = value / 100;
    settings.bubbleOpacity = opacity;
    document.getElementById('bubbleOpacityStyle').textContent =
        `.message-bubble { opacity: ${opacity} !important; }`;
    bubbleOpacityValue.textContent = value + '%';
    saveData();
}

function applyFont(fontKey) {
    settings.font = fontKey;
    const fontFamily = FONT_MAP[fontKey] || FONT_MAP['default'];
    document.body.style.setProperty('--sink-font', fontFamily);
    document.body.style.fontFamily = fontFamily;
    document.querySelectorAll('.font-opt').forEach(el => {
        el.classList.toggle('active', el.dataset.font === fontKey);
    });
    saveData();
}

// 更新全局备注名
function updateSinkName(newName) {
    if (!newName || newName.trim() === '') return;
    const name = newName.trim();
    settings.sinkName = name;
    // 更新所有显示梦角名字的地方
    headerName.textContent = name;
    // 更新桌面通知中的名字
    notifSender.textContent = name;
    // 更新通话相关
    callName.textContent = name;
    // 更新朋友圈中的梦角名字
    moments.forEach(m => {
        if (m.userId === 'sink') {
            m.userName = name;
        }
    });
    // 更新信箱中的梦角相关
    // 更新聊天消息中的梦角名字（未来消息会使用新名字）
    // 更新朋友圈设置中的梦角名字
    // 更新所有气泡中梦角名字
    renderMessages();
    renderMoments();
    saveData();
}

function applyStyles() {
    // 气泡风格：纯 CSS 类控制
    BUBBLE_PRESETS.forEach(function(b) { document.body.classList.remove('bubble-' + b); });
    if (settings.bubbleStyle && settings.bubbleStyle !== 'default') {
        document.body.classList.add('bubble-' + settings.bubbleStyle);
    }
    const opacity = settings.bubbleOpacity || 1.0;
    document.getElementById('bubbleOpacityStyle').textContent =
        `.message-bubble { opacity: ${opacity} !important; }`;
    bubbleOpacitySlider.value = Math.round(opacity * 100);
    bubbleOpacityValue.textContent = Math.round(opacity * 100) + '%';
    const fontKey = settings.font || 'default';
    const fontFamily = FONT_MAP[fontKey] || FONT_MAP['default'];
    document.body.style.setProperty('--sink-font', fontFamily);
    document.body.style.fontFamily = fontFamily;
    document.querySelectorAll('.font-opt').forEach(el => {
        el.classList.toggle('active', el.dataset.font === fontKey);
    });
    if (settings.sinkAvatar) {
        headerAvatarImg.src = settings.sinkAvatar;
        headerAvatarImg.style.display = 'block';
    } else {
        headerAvatarImg.style.display = 'none';
        headerAvatarImg.src = '';
        document.getElementById('headerAvatar').style.background = '#1a1a1a';
    }
    const displayName = settings.sinkName || DEFAULT_SINK_NAME;
    headerName.textContent = displayName;
    notifSender.textContent = displayName;
    callName.textContent = displayName;
    if (settings.myAvatar) {
        myAvatarImg.src = settings.myAvatar;
        myAvatarImg.style.display = 'block';
        myAvatarPlaceholder.style.display = 'none';
    } else {
        myAvatarImg.style.display = 'none';
        myAvatarPlaceholder.style.display = 'flex';
    }
    if (settings.sinkAvatar) {
        sinkAvatarImg.src = settings.sinkAvatar;
        sinkAvatarImg.style.display = 'block';
        sinkAvatarPlaceholder.style.display = 'none';
    } else {
        sinkAvatarImg.style.display = 'none';
        sinkAvatarPlaceholder.style.display = 'flex';
    }
    sinkNameInput.value = settings.sinkName || DEFAULT_SINK_NAME;
    if (settings.background && settings.background.startsWith('data:image')) {
        chatMessages.style.backgroundImage = 'url(' + settings.background + ')';
        bgPreview.style.backgroundImage = 'url(' + settings.background + ')';
        bgPreview.style.backgroundSize = 'cover';
        bgPreview.style.backgroundPosition = 'center';
    } else {
        chatMessages.style.backgroundImage = 'none';
        bgPreview.style.backgroundImage = 'none';
        bgPreview.style.backgroundColor = '#f0f2f5';
    }
    if (settings.callCover && settings.callCover.startsWith('data:image')) {
        callCoverPreview.style.backgroundImage = 'url(' + settings.callCover + ')';
        callCoverPreview.style.backgroundSize = 'cover';
        callCoverPreview.style.backgroundPosition = 'center';
        callBg.style.backgroundImage = 'url(' + settings.callCover + ')';
    } else {
        callCoverPreview.style.backgroundImage = 'none';
        callCoverPreview.style.backgroundColor = '#f0f2f5';
        callBg.style.backgroundImage = 'none';
    }
    desktopText.textContent = settings.desktopText || '今天也要开心呀';
    applyDesktopBg();
    updateStatus();
    document.querySelectorAll('#bubbleStyleOptions .opt').forEach(el => {
        el.classList.toggle('active', el.dataset.value === settings.bubbleStyle);
    });
    replySpeedMin.value = settings.replySpeedMin || 2;
    replySpeedMax.value = settings.replySpeedMax || 5;
    replyMaxCount.value = settings.replyMaxCount || 3;
    if (settings.sinkActive) {
        sinkActiveToggle.classList.add('active');
        sinkActiveLabel.textContent = '开启';
    } else {
        sinkActiveToggle.classList.remove('active');
        sinkActiveLabel.textContent = '关闭';
    }
    if (settings.sinkCombine) {
        sinkCombineToggle.classList.add('active');
        sinkCombineLabel.textContent = '开启';
    } else {
        sinkCombineToggle.classList.remove('active');
        sinkCombineLabel.textContent = '关闭';
    }
    if (settings.notification) {
        notificationToggle.classList.add('active');
        notificationLabel.textContent = '开启';
    } else {
        notificationToggle.classList.remove('active');
        notificationLabel.textContent = '关闭';
    }
    if (settings.soundEnabled) {
        soundToggle.classList.add('active');
        soundToggleLabel.textContent = '开启';
    } else {
        soundToggle.classList.remove('active');
        soundToggleLabel.textContent = '关闭';
    }
    soundStyleSelect.value = settings.soundStyle || 'soft';
    momentsAvatarImg.src = settings.myAvatar || '';
    momentsUserName.textContent = '我';
    momentsMotto.textContent = momentsSettings.motto || '记录生活的点滴';
    if (momentsSettings.bg) {
        momentsHeader.style.backgroundImage = 'url(' + momentsSettings.bg + ')';
    } else {
        momentsHeader.style.backgroundImage = 'none';
        momentsHeader.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    }
    updateDesktopBadge();
    SinkMail.refreshBadge();
    // 应用主题
    currentMode = settings.mode || 'day';
    currentThemeColor = settings.themeColor || 'monet-water';
    applyTheme();
    // 字体选项同步
    document.querySelectorAll('.font-opt').forEach(el => {
        el.classList.toggle('active', el.dataset.font === fontKey);
    });
    saveData();
}

function applyDesktopBg() {
    if (settings.desktopBg && settings.desktopBg.startsWith('data:image')) {
        desktopPage.style.backgroundImage = 'url(' + settings.desktopBg + ')';
    } else {
        desktopPage.style.backgroundImage = 'none';
    }
}

function updateDesktopClock() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    desktopTime.textContent = h + ':' + m;
    const days = ['日', '一', '二', '三', '四', '五', '六'];
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const week = days[now.getDay()];
    desktopDate.textContent = year + '年 ' + month + '月 ' + day + '日 星期' + week;
}

// =========================================================
// 桌面文案编辑
// =========================================================
let textEditTimer = null;
desktopText.addEventListener('mousedown', function(e) {
    textEditTimer = setTimeout(() => {
        this.contentEditable = 'true';
        this.focus();
        const range = document.createRange();
        range.selectNodeContents(this);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
    }, 500);
});
desktopText.addEventListener('mouseup', function() {
    if (textEditTimer) { clearTimeout(textEditTimer);
        textEditTimer = null; }
});
desktopText.addEventListener('mouseleave', function() {
    if (textEditTimer) { clearTimeout(textEditTimer);
        textEditTimer = null; }
});
desktopText.addEventListener('touchstart', function(e) {
    textEditTimer = setTimeout(() => {
        this.contentEditable = 'true';
        this.focus();
        const range = document.createRange();
        range.selectNodeContents(this);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
    }, 500);
}, { passive: true });
desktopText.addEventListener('touchend', function() {
    if (textEditTimer) { clearTimeout(textEditTimer);
        textEditTimer = null; }
}, { passive: true });
desktopText.addEventListener('blur', function() {
    this.contentEditable = 'false';
    const text = this.textContent.trim();
    if (text) {
        settings.desktopText = text;
        saveData();
    } else {
        this.textContent = settings.desktopText || '今天也要开心呀';
    }
});
desktopText.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') { e.preventDefault();
        this.blur(); }
});

// =========================================================
// 设置面板
// =========================================================
function openSettings() {
    settingsOverlay.classList.add('active');
    settingsPanel.classList.add('open');
}

function closeSettings() {
    settingsOverlay.classList.remove('active');
    settingsPanel.classList.remove('open');
}

// =========================================================
// 字卡管理（保留核心）
// =========================================================
function getGroupNames() { return Object.keys(wordCards); }

function getGroupItems(group) {
    if (group === '全部') {
        const all = [];
        for (const [g, items] of Object.entries(wordCards)) { all.push(...items); }
        return all;
    }
    return wordCards[group] || [];
}

function getGroupCount(group) { return getGroupItems(group).length; }

function getTargetGroup() {
    if (currentGroup !== '全部') return currentGroup;
    const groups = getGroupNames();
    if (groups.length > 0) return groups[0];
    return '日常';
}

function renderWordCardTabs() {
    const groups = getGroupNames();
    wcTabs.innerHTML = '';
    const allBtn = document.createElement('button');
    allBtn.className = 'tab-btn' + (currentGroup === '全部' ? ' active' : '');
    allBtn.textContent = `全部 (${getGroupCount('全部')})`;
    allBtn.dataset.group = '全部';
    allBtn.addEventListener('click', () => { currentGroup = '全部';
        wcSelected.clear();
        renderWordCards(); });
    wcTabs.appendChild(allBtn);
    groups.forEach(g => {
        if (g === '全部') return;
        const wrapper = document.createElement('span');
        wrapper.style.display = 'inline-flex';
        wrapper.style.alignItems = 'center';
        wrapper.style.gap = '2px';
        const btn = document.createElement('button');
        btn.className = 'tab-btn' + (currentGroup === g ? ' active' : '');
        btn.textContent = `${g} (${getGroupCount(g)})`;
        btn.dataset.group = g;
        btn.addEventListener('click', () => { currentGroup = g;
            wcSelected.clear();
            renderWordCards(); });
        wrapper.appendChild(btn);
        const delBtn = document.createElement('button');
        delBtn.textContent = '✕';
        delBtn.style.cssText =
            'background:transparent;border:none;color:#d08080;font-size:12px;cursor:pointer;padding:0 2px;';
        delBtn.title = '删除此分组及所有字卡';
        delBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            if (confirm(`确定要删除分组「${g}」及其所有字卡吗？`)) {
                delete wordCards[g];
                saveData();
                if (currentGroup === g) currentGroup = '全部';
                wcSelected.clear();
                renderWordCardTabs();
                renderWordCards();
            }
        });
        wrapper.appendChild(delBtn);
        wcTabs.appendChild(wrapper);
    });
    const addBtn = document.createElement('button');
    addBtn.className = 'tab-btn add-group';
    addBtn.textContent = '+ 新建';
    addBtn.addEventListener('click', () => {
        const name = prompt('请输入新分组名称：');
        if (name && name.trim()) {
            const g = name.trim();
            if (wordCards[g]) { alert('分组已存在'); return; }
            wordCards[g] = [];
            saveData();
            currentGroup = g;
            wcSelected.clear();
            renderWordCardTabs();
            renderWordCards();
        }
    });
    wcTabs.appendChild(addBtn);
}

function renderWordCards() {
    const query = wcSearchQuery.toLowerCase();
    let items = getGroupItems(currentGroup);
    if (query) { items = items.filter(item => item.toLowerCase().includes(query)); }
    wcList.innerHTML = '';
    if (items.length === 0) {
        wcList.innerHTML = '<div class="wc-empty">当前分组没有字卡，添加一些吧 ✨</div>';
        return;
    }
    items.forEach((text) => {
        const div = document.createElement('div');
        div.className = 'wc-item';
        const globalIdx = currentGroup + '|||' + text;
        const isChecked = wcSelected.has(globalIdx);
        const check = document.createElement('div');
        check.className = 'wc-check' + (isChecked ? ' checked' : '');
        check.textContent = isChecked ? '✓' : '';
        check.addEventListener('click', () => {
            if (wcSelected.has(globalIdx)) wcSelected.delete(globalIdx);
            else wcSelected.add(globalIdx);
            renderWordCards();
        });
        const textSpan = document.createElement('span');
        textSpan.className = 'wc-text';
        textSpan.textContent = text;
        const delBtn = document.createElement('button');
        delBtn.className = 'wc-del';
        delBtn.textContent = '✕';
        delBtn.addEventListener('click', () => {
            if (confirm(`删除「${text}」？`)) {
                const group = currentGroup === '全部' ? findGroupForItem(text) : currentGroup;
                if (group && wordCards[group]) {
                    const idx = wordCards[group].indexOf(text);
                    if (idx > -1) wordCards[group].splice(idx, 1);
                    saveData();
                    wcSelected.clear();
                    renderWordCardTabs();
                    renderWordCards();
                }
            }
        });
        div.appendChild(check);
        div.appendChild(textSpan);
        div.appendChild(delBtn);
        wcList.appendChild(div);
    });
}

function findGroupForItem(text) {
    for (const [g, items] of Object.entries(wordCards)) {
        if (items.includes(text)) return g;
    }
    return null;
}

function addWordCardsToGroup(group, texts) {
    if (!wordCards[group]) wordCards[group] = [];
    const set = new Set(wordCards[group]);
    let added = 0;
    texts.forEach(t => {
        const trimmed = t.trim();
        if (trimmed && !set.has(trimmed)) {
            wordCards[group].push(trimmed);
            set.add(trimmed);
            added++;
        }
    });
    if (added > 0) {
        saveData();
        renderWordCardTabs();
        renderWordCards();
    }
    return added;
}

function deleteSelected() {
    const toDelete = [];
    wcSelected.forEach(key => {
        const parts = key.split('|||');
        const group = parts[0];
        const text = parts.slice(1).join('|||');
        if (wordCards[group]) {
            const idx = wordCards[group].indexOf(text);
            if (idx > -1) toDelete.push({ group, text, idx });
        }
    });
    if (toDelete.length === 0) { alert('请先选中要删除的字卡'); return; }
    if (!confirm(`确定删除选中的 ${toDelete.length} 条字卡吗？`)) return;
    toDelete.forEach(({ group, idx }) => { wordCards[group].splice(idx, 1); });
    wcSelected.clear();
    saveData();
    renderWordCardTabs();
    renderWordCards();
}

function selectAll() {
    const items = getGroupItems(currentGroup);
    items.forEach(text => { wcSelected.add(currentGroup + '|||' + text); });
    renderWordCards();
}

function openBatchModal() {
    wcBatchText.value = '';
    wcBatchCount.textContent = '0';
    wcBatchOverlay.classList.add('active');
}

function closeBatchModal() { wcBatchOverlay.classList.remove('active'); }

function updateBatchCount() {
    const text = wcBatchText.value;
    const lines = text.split('\n').filter(s => s.trim());
    wcBatchCount.textContent = lines.length;
}

function confirmBatch() {
    const text = wcBatchText.value;
    const lines = text.split('\n').filter(s => s.trim());
    if (lines.length === 0) { alert('请至少输入一条字卡'); return; }
    const target = getTargetGroup();
    const added = addWordCardsToGroup(target, lines);
    alert(`成功添加 ${added} 条字卡到「${target}」分组（自动去重）`);
    closeBatchModal();
}

function importWordCardFile(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const content = e.target.result;
            const ext = file.name.split('.').pop().toLowerCase();
            if (ext === 'json') {
                const data = JSON.parse(content);
                if (data.customReplies && Array.isArray(data.customReplies)) {
                    const target = getTargetGroup();
                    const added = addWordCardsToGroup(target, data.customReplies);
                    alert(`成功从JSON导入 ${added} 条字卡到「${target}」分组（自动去重）`);
                } else if (typeof data === 'object' && !Array.isArray(data)) {
                    let total = 0;
                    for (const [group, items] of Object.entries(data)) {
                        if (Array.isArray(items)) { total += addWordCardsToGroup(group, items); }
                    }
                    alert(`成功从JSON导入 ${total} 条字卡（自动去重）`);
                } else { alert('不支持的JSON格式'); }
            } else if (ext === 'txt') {
                const lines = content.split('\n').filter(s => s.trim());
                const target = getTargetGroup();
                const added = addWordCardsToGroup(target, lines);
                alert(`成功从TXT导入 ${added} 条字卡到「${target}」分组（自动去重）`);
            } else { alert('仅支持 .txt 或 .json 文件'); }
            wcFileInput.value = '';
        } catch (err) { alert('导入失败：' + err.message);
            wcFileInput.value = ''; }
    };
    reader.readAsText(file);
}

function exportWordCards() {
    try {
        const data = JSON.stringify(wordCards, null, 2);
        const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'wordcards_' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (e) { alert('导出失败：' + e.message); }
}

function resetDefaultWordCards() {
    if (!confirm('将覆盖当前所有字卡，恢复为默认字卡库，确定吗？')) return;
    wordCards = JSON.parse(JSON.stringify(DEFAULT_WORD_CARDS));
    saveData();
    currentGroup = '全部';
    wcSelected.clear();
    renderWordCardTabs();
    renderWordCards();
    alert('已恢复默认字卡库');
}

function getRandomReplyFromWordCards() {
    const allItems = getGroupItems('全部');
    if (allItems.length === 0) return null;
    return randomFrom(allItems);
}

function getCombinedReplyFromWordCards() {
    const allItems = getGroupItems('全部');
    if (allItems.length === 0) return null;
    if (allItems.length < 2) return randomFrom(allItems);
    const count = Math.min(randomInt(2, 5), allItems.length);
    const shuffled = [...allItems];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const selected = shuffled.slice(0, count);
    return selected.join(' ');
}

// =========================================================
// 日历（保留）
// =========================================================
function renderCalendar() {
    const year = currentViewDate.getFullYear();
    const month = currentViewDate.getMonth();
    calMonthYear.textContent = year + '年 ' + (month + 1) + '月';
    calJumpYear.value = year;
    calJumpMonth.value = month;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    calDays.innerHTML = '';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        const d = document.createElement('div');
        d.className = 'cal-day other-month';
        d.textContent = day;
        const dateObj = new Date(year, month - 1, day);
        const dateStr = dateToStr(dateObj);
        if (getEventsForDate(dateStr).length > 0) {
            const dot = document.createElement('span');
            dot.className = 'day-event-dot';
            d.appendChild(dot);
        }
        d.addEventListener('click', () => selectDate(dateObj));
        calDays.appendChild(d);
    }
    for (let day = 1; day <= daysInMonth; day++) {
        const d = document.createElement('div');
        d.className = 'cal-day';
        const dateObj = new Date(year, month, day);
        const dateStr = dateToStr(dateObj);
        if (dateStr === dateToStr(today)) d.classList.add('today');
        d.textContent = day;
        if (getEventsForDate(dateStr).length > 0) {
            const dot = document.createElement('span');
            dot.className = 'day-event-dot';
            d.appendChild(dot);
        }
        d.addEventListener('click', () => selectDate(dateObj));
        calDays.appendChild(d);
    }
    const totalCells = firstDay + daysInMonth;
    const remaining = (7 - totalCells % 7) % 7;
    for (let day = 1; day <= remaining; day++) {
        const d = document.createElement('div');
        d.className = 'cal-day other-month';
        d.textContent = day;
        const dateObj = new Date(year, month + 1, day);
        const dateStr = dateToStr(dateObj);
        if (getEventsForDate(dateStr).length > 0) {
            const dot = document.createElement('span');
            dot.className = 'day-event-dot';
            d.appendChild(dot);
        }
        d.addEventListener('click', () => selectDate(dateObj));
        calDays.appendChild(d);
    }
    if (!selectedDate) { selectDate(today); } else {
        const selMonth = selectedDate.getMonth();
        if (selMonth !== month || selectedDate.getFullYear() !== year) { selectDate(today); }
    }
    renderAllEvents();
}

function selectDate(date) {
    selectedDate = new Date(date);
    selectedDate.setHours(0, 0, 0, 0);
    const dateStr = dateToStr(selectedDate);
    const events = getEventsForDate(dateStr);
    detailDate.textContent = (selectedDate.getMonth() + 1) + '月' + selectedDate.getDate() + '日';
    detailList.innerHTML = '';
    if (events.length === 0) {
        detailList.innerHTML = '<div class="detail-empty">这一天没有事件 ✨</div>';
    } else {
        events.forEach((ev, idx) => {
            const item = document.createElement('div');
            item.className = 'detail-item';
            const typeMap = { anniversary: '❤️ 纪念日', countdown: '⏳ 倒计时', festival: '🎉 节日' };
            const typeLabel = typeMap[ev.type] || '📌';
            item.innerHTML =
                `<span>${typeLabel} ${ev.name}</span><button class="del-event" data-idx="${idx}">✕</button>`;
            item.querySelector('.del-event').addEventListener('click', function(e) {
                e.stopPropagation();
                const realIdx = calendarEvents.indexOf(ev);
                if (realIdx > -1) {
                    calendarEvents.splice(realIdx, 1);
                    saveData();
                    renderCalendar();
                    selectDate(selectedDate);
                }
            });
            detailList.appendChild(item);
        });
    }
    calEventDetail.style.display = 'block';
    document.querySelectorAll('.cal-day').forEach(el => {
        el.classList.remove('selected');
        el.style.background = '';
        if (el.textContent === String(selectedDate.getDate()) &&
            !el.classList.contains('other-month')) {
            el.classList.add('selected');
            el.style.background = 'rgba(124,155,207,0.2)';
        }
    });
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (dateToStr(today) === dateToStr(selectedDate)) {
        document.querySelectorAll('.cal-day.today').forEach(el => {
            el.style.background = '#7c9bcf';
            el.style.color = '#fff';
        });
    }
    switchCalTab('detail');
}

function renderAllEvents() {
    if (calendarEvents.length === 0) {
        calAllEvents.innerHTML = '<div class="all-empty">还没有任何事件，添加一个吧 ✨</div>';
        return;
    }
    const groups = { anniversary: [], countdown: [], festival: [] };
    calendarEvents.forEach(ev => {
        if (groups[ev.type]) groups[ev.type].push(ev);
        else groups[ev.type] = [ev];
    });
    const typeMap = { anniversary: '❤️ 纪念日', countdown: '⏳ 倒计时', festival: '🎉 节日' };
    let html = '';
    for (const [type, items] of Object.entries(groups)) {
        if (items.length === 0) continue;
        html += `<div class="all-event-group">
            <div class="group-title">${typeMap[type] || '📌'}</div>`;
        items.sort((a, b) => new Date(a.date) - new Date(b.date));
        items.forEach(ev => {
            html += `<div class="group-item">
                <span class="event-info">
                    <span class="event-name">${ev.name}</span>
                    <span class="event-date">${ev.date}</span>
                </span>
                <button class="del-event" data-id="${ev.id || ''}" data-name="${ev.name}" data-date="${ev.date}">✕</button>
            </div>`;
        });
        html += `</div>`;
    }
    calAllEvents.innerHTML = html;
    calAllEvents.querySelectorAll('.del-event').forEach(btn => {
        btn.addEventListener('click', function() {
            const name = this.dataset.name;
            const date = this.dataset.date;
            const idx = calendarEvents.findIndex(e => e.name === name && e.date === date);
            if (idx > -1) {
                calendarEvents.splice(idx, 1);
                saveData();
                renderCalendar();
                if (selectedDate) selectDate(selectedDate);
            }
        });
    });
}

function addCalendarEventToDate() {
    const name = detailEventInput.value.trim();
    const type = detailEventType.value;
    if (!name) { alert('请输入事件名称'); return; }
    const dateStr = dateToStr(selectedDate);
    calendarEvents.push({ name, date: dateStr, type, id: generateId() });
    saveData();
    renderCalendar();
    selectDate(selectedDate);
    detailEventInput.value = '';
    switchCalTab('all');
}

function switchCalTab(tab) {
    calTabBtns.forEach(btn => btn.classList.remove('active'));
    const target = tab === 'detail' ? calEventDetail : calAllEvents;
    const other = tab === 'detail' ? calAllEvents : calEventDetail;
    target.style.display = 'block';
    other.style.display = 'none';
    calTabBtns.forEach(btn => {
        if (btn.dataset.tab === tab) btn.classList.add('active');
    });
    if (tab === 'all') renderAllEvents();
}

// =========================================================
// 表情包
// =========================================================
function renderEmojis() {
    emojiGrid.innerHTML = '';
    if (emojis.length === 0) {
        emojiGrid.innerHTML = '<div class="emoji-empty">还没有表情包，点击 + 上传 ✨</div>';
        const uploadDiv = document.createElement('div');
        uploadDiv.className = 'emoji-upload';
        uploadDiv.innerHTML = '+<input type="file" accept="image/*" multiple>';
        uploadDiv.querySelector('input[type="file"]').addEventListener('change', function(e) {
            const files = e.target.files;
            if (!files || files.length === 0) return;
            for (const file of files) {
                const reader = new FileReader();
                reader.onload = function(ev) {
                    emojis.push(ev.target.result);
                    saveData();
                    renderEmojis();
                };
                reader.readAsDataURL(file);
            }
            this.value = '';
        });
        emojiGrid.appendChild(uploadDiv);
        return;
    }
    emojis.forEach((emoji, index) => {
        const div = document.createElement('div');
        div.className = 'emoji-item';
        const img = document.createElement('img');
        img.src = emoji;
        img.alt = '表情包';
        div.appendChild(img);
        div.addEventListener('click', function(e) {
            e.stopPropagation();
            const textarea = msgInput;
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const emojiTag = `[emoji:${index}]`;
            textarea.value = textarea.value.substring(0, start) + emojiTag + textarea.value
                .substring(end);
            textarea.selectionStart = textarea.selectionEnd = start + emojiTag.length;
            textarea.focus();
            textarea.style.height = 'auto';
            textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
            emojiPanel.classList.remove('open');
        });
        div.addEventListener('contextmenu', function(e) {
            e.preventDefault();
            if (confirm('删除这个表情包吗？')) {
                emojis.splice(index, 1);
                saveData();
                renderEmojis();
            }
        });
        emojiGrid.appendChild(div);
    });
    const uploadDiv = document.createElement('div');
    uploadDiv.className = 'emoji-upload';
    uploadDiv.innerHTML = '+<input type="file" accept="image/*" multiple>';
    uploadDiv.querySelector('input[type="file"]').addEventListener('change', function(e) {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        for (const file of files) {
            const reader = new FileReader();
            reader.onload = function(ev) {
                emojis.push(ev.target.result);
                saveData();
                renderEmojis();
            };
            reader.readAsDataURL(file);
        }
        this.value = '';
    });
    emojiGrid.appendChild(uploadDiv);
}

// =========================================================
// 聊天消息
// =========================================================
function addSystemMessage(content) {
    messages.push({ id: generateId(), sender: 'system', content, time: Date.now() });
    saveData();
    renderMessages();
    if (!desktopPage.classList.contains('hidden')) {
        showDesktopNotif('系统', content, '');
    }
    updateDesktopBadge();
}

let sinkPatTimer = null;

function startSinkPat() {
    if (sinkPatTimer) clearInterval(sinkPatTimer);
    sinkPatTimer = setInterval(() => {
        if (Math.random() > 0.15) return;
        const otherMsgs = messages.filter(m => m.sender === 'other');
        if (otherMsgs.length === 0) return;
        const patReplies = ['梦角拍了拍你', '梦角轻轻拍了拍你', '梦角戳了戳你', '梦角摸了摸你的头', '梦角拍了拍你的肩膀'];
        addSystemMessage(randomFrom(patReplies));
        setTimeout(() => {
            const replies = ['嗯？', '在呢', '干嘛~', '☺️', '听到啦', '我在', '？', '好~', '嗯哼', '想你了'];
            if (Math.random() > 0.5) {
                const reply = randomFrom(replies);
                const replyMsg = { id: generateId(), sender: 'other', content: reply, time: Date
                        .now(), read: false };
                messages.push(replyMsg);
                saveData();
                renderMessages();
                setTimeout(() => {
                    const m = messages.find(m => m.id === replyMsg.id);
                    if (m) { m.read = true;
                        saveData();
                        renderMessages(); }
                }, 500);
            }
        }, 500 + Math.random() * 800);
    }, randomInt(20000, 60000));
}

// =========================================================
// 长按菜单
// =========================================================
let contextMenuTarget = null;

function showContextMenu(e, targetMsg) {
    contextMenuTarget = targetMsg;
    const x = e.clientX || e.pageX || 0;
    const y = e.clientY || e.pageY || 0;
    const menuWidth = 120;
    const menuHeight = 80;
    let left = x;
    let top = y;
    if (left + menuWidth > window.innerWidth - 10) left = window.innerWidth - menuWidth - 10;
    if (top + menuHeight > window.innerHeight - 10) top = window.innerHeight - menuHeight - 10;
    if (left < 10) left = 10;
    if (top < 10) top = 10;
    contextMenu.style.left = left + 'px';
    contextMenu.style.top = top + 'px';
    contextMenu.style.display = 'block';
    const isMine = targetMsg.sender === 'me';
    menuRevoke.style.display = isMine ? 'flex' : 'none';
    menuReply.style.display = 'flex';
    if (!isMine) {
        menuReply.style.display = 'flex';
        menuRevoke.style.display = 'none';
    }
}

function hideContextMenu() {
    contextMenu.style.display = 'none';
    contextMenuTarget = null;
}

function setReplyTo(msg) {
    replyToMsg = msg;
    if (msg) {
        const sender = msg.sender === 'me' ? '我' : '梦角';
        replySender.textContent = sender;
        replyText.textContent = msg.content || '[消息]';
        replyPreview.classList.add('active');
        msgInput.focus();
    } else {
        replyPreview.classList.remove('active');
        replyToMsg = null;
    }
}

function cancelReply() { setReplyTo(null); }

function revokeMessage(msgId) {
    const idx = messages.findIndex(m => m.id === msgId);
    if (idx === -1) return;
    const msg = messages[idx];
    if (msg.sender !== 'me') {
        alert('只能撤回自己的消息');
        return;
    }
    messages.splice(idx, 1);
    addSystemMessage('我撤回了一条消息');
    saveData();
    renderMessages();
    hideContextMenu();
}

function markMessagesAsRead() {
    let hasUpdate = false;
    messages.forEach(msg => {
        if (msg.sender === 'other' && msg.read !== true) {
            msg.read = true;
            hasUpdate = true;
        }
    });
    if (hasUpdate) { saveData();
        renderMessages();
        updateDesktopBadge(); }
}

function simulateSinkRead(msgId) {
    setTimeout(() => {
        const msg = messages.find(m => m.id === msgId);
        if (msg && msg.sender === 'me' && msg.read !== true) {
            msg.read = true;
            saveData();
            renderMessages();
            updateDesktopBadge();
        }
    }, randomInt(2000, 6000));
}

function playTypingSound() {
    if (settings.soundEnabled) {
        const style = settings.soundStyle || 'soft';
        setTimeout(() => { playSoundEffect(style); }, 30);
    }
}

// =========================================================
// 渲染消息 - 修复长按菜单
// =========================================================
function renderMessages() {
    messageContainer.innerHTML = '';
    if (messages.length === 0) { emptyState.classList.remove('hidden'); return; }
    emptyState.classList.add('hidden');
    let lastDate = null;
    let fragment = document.createDocumentFragment();
    messages.forEach((msg) => {
        if (!lastDate || !isSameDay(lastDate, msg.time)) {
            const div = document.createElement('div');
            div.className = 'message-divider';
            div.innerHTML = `<span>${formatDate(msg.time)}</span>`;
            fragment.appendChild(div);
            lastDate = msg.time;
        }
        if (msg.sender === 'system') {
            const sysDiv = document.createElement('div');
            sysDiv.className = 'message-system';
            sysDiv.innerHTML = `${msg.content} <span class="sys-time">${formatTime(msg.time)}</span>`;
            fragment.appendChild(sysDiv);
            return;
        }
        const wrapper = document.createElement('div');
        wrapper.className = 'message-wrapper ' + (msg.sender === 'me' ? 'self' : 'other');
        wrapper.dataset.msgId = msg.id;
        const avatarDiv = document.createElement('div');
        avatarDiv.className = 'message-avatar';
        if (msg.sender === 'other') {
            const img = document.createElement('img');
            img.src = settings.sinkAvatar || '';
            img.alt = '梦角';
            img.onerror = function() { this.style.display = 'none';
                this.parentElement.style.background = '#1a1a1a'; };
            avatarDiv.appendChild(img);
            avatarDiv.addEventListener('dblclick', function(e) {
                e.stopPropagation();
                const patMsgs = ['你拍了拍梦角', '你轻轻拍了拍梦角', '你拍了拍梦角的肩膀', '你拍了拍梦角的头', '你戳了戳梦角',
                    '你拍了拍梦角的背'
                ];
                addSystemMessage(randomFrom(patMsgs));
                setTimeout(() => {
                    const replies = ['嗯？', '在呢', '干嘛~', '☺️', '听到啦', '我在', '？', '好~', '嗯哼'];
                    if (Math.random() > 0.4) {
                        const reply = randomFrom(replies);
                        const replyMsg = { id: generateId(), sender: 'other',
                            content: reply, time: Date.now(), read: false };
                        messages.push(replyMsg);
                        saveData();
                        renderMessages();
                        setTimeout(() => {
                            const m = messages.find(m => m.id === replyMsg.id);
                            if (m) { m.read = true;
                                saveData();
                                renderMessages(); }
                        }, 500);
                    }
                }, 600 + Math.random() * 800);
            });
        } else {
            const img = document.createElement('img');
            img.src = settings.myAvatar || '';
            img.alt = '我';
            img.onerror = function() { this.style.display = 'none';
                this.parentElement.style.background = '#ccc'; };
            avatarDiv.appendChild(img);
        }
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        if (msg.replyTo) {
            const replyBlock = document.createElement('div');
            replyBlock.className = 'message-reply';
            const sender = msg.replyTo.sender === 'me' ? '我' : '梦角';
            replyBlock.innerHTML =
                `<div class="reply-sender">↩️ ${sender}</div><div class="reply-text">${msg.replyTo.content || '[消息]'}</div>`;
            contentDiv.appendChild(replyBlock);
        }
        const bubble = document.createElement('div');
        bubble.className = 'message-bubble';
        let contentText = msg.content;
        if (contentText && contentText.includes('[emoji:')) {
            const parts = contentText.split(/\[emoji:(\d+)\]/g);
            const frag = document.createDocumentFragment();
            for (let i = 0; i < parts.length; i++) {
                if (i % 2 === 0) {
                    if (parts[i]) {
                        const textNode = document.createTextNode(parts[i]);
                        frag.appendChild(textNode);
                    }
                } else {
                    const idx = parseInt(parts[i]);
                    if (emojis[idx]) {
                        const img = document.createElement('img');
                        img.src = emojis[idx];
                        img.className = 'msg-emoji';
                        img.alt = '表情';
                        frag.appendChild(img);
                    } else {
                        const textNode = document.createTextNode('[表情]');
                        frag.appendChild(textNode);
                    }
                }
            }
            bubble.appendChild(frag);
        } else {
            bubble.textContent = contentText;
        }
        bubble.addEventListener('contextmenu', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const wrapperEl = this.closest('.message-wrapper');
            if (wrapperEl) {
                const msgId = wrapperEl.dataset.msgId;
                const targetMsg = messages.find(m => m.id === msgId);
                if (targetMsg) {
                    showContextMenu(e, targetMsg);
                }
            }
        });
        const timeRow = document.createElement('div');
        timeRow.className = 'message-time-row';
        const timeSpan = document.createElement('span');
        timeSpan.className = 'message-time';
        timeSpan.textContent = formatTime(msg.time);
        timeRow.appendChild(timeSpan);
        const readSpan = document.createElement('span');
        readSpan.className = 'message-read-status';
        if (msg.sender === 'other') {
            readSpan.className += msg.read ? ' read' : ' unread';
            readSpan.textContent = msg.read ? '✓ 已读' : '未读';
        } else {
            readSpan.className += msg.read ? ' read' : ' unread';
            readSpan.textContent = msg.read ? '✓ 已读' : '● 未读';
        }
        timeRow.appendChild(readSpan);
        contentDiv.appendChild(bubble);
        contentDiv.appendChild(timeRow);
        wrapper.appendChild(avatarDiv);
        wrapper.appendChild(contentDiv);
        fragment.appendChild(wrapper);
    });
    messageContainer.appendChild(fragment);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    markMessagesAsRead();
    updateDesktopBadge();
}

// =========================================================
// 通话功能
// =========================================================
function updateCallTimer() {
    if (callState !== 'talking') return;
    callSeconds++;
    const mins = String(Math.floor(callSeconds / 60)).padStart(2, '0');
    const secs = String(callSeconds % 60).padStart(2, '0');
    const timeStr = mins + ':' + secs;
    callTimer.textContent = timeStr;
    miniTimer.textContent = timeStr;
}

function startCallTimer() {
    if (callTimerInterval) clearInterval(callTimerInterval);
    callSeconds = 0;
    callTimer.textContent = '00:00';
    miniTimer.textContent = '00:00';
    callTimerInterval = setInterval(updateCallTimer, 1000);
}

function stopCallTimer() {
    if (callTimerInterval) { clearInterval(callTimerInterval);
        callTimerInterval = null; }
}

function getCallDuration() {
    const mins = String(Math.floor(callSeconds / 60)).padStart(2, '0');
    const secs = String(callSeconds % 60).padStart(2, '0');
    return mins + ':' + secs;
}

function showCallOverlay() {
    callOverlay.classList.add('active');
    const avatarUrl = settings.sinkAvatar || '';
    callAvatarImg.src = avatarUrl;
    miniAvatarImg.src = avatarUrl;
    callName.textContent = settings.sinkName || DEFAULT_SINK_NAME;
    if (settings.callCover && settings.callCover.startsWith('data:image')) {
        callBg.style.backgroundImage = 'url(' + settings.callCover + ')';
    } else {
        callBg.style.backgroundImage = 'none';
    }
    callAnswerBtn.style.display = 'none';
    callHangupBtn.style.display = 'flex';
    callHangupBtn.textContent = '📞';
    callHangupBtn.style.background = '#ff3b30';
}

function hideCallOverlay() {
    callOverlay.classList.remove('active');
    callMini.classList.remove('visible');
    isMiniModeCall = false;
}

function showCallMini() {
    callMini.classList.add('visible');
    const avatarUrl = settings.sinkAvatar || '';
    miniAvatarImg.src = avatarUrl;
    if (!callMini.style.left || callMini.style.left === '') {
        callMini.style.bottom = '100px';
        callMini.style.right = '20px';
        callMini.style.left = 'auto';
        callMini.style.top = 'auto';
    }
    isMiniModeCall = true;
    callOverlay.classList.remove('active');
    if (callState === 'talking') {
        miniStatus.textContent = '通话中';
    } else if (callState === 'calling') {
        miniStatus.textContent = '呼叫中';
    } else if (callState === 'incoming') {
        miniStatus.textContent = '来电';
    } else {
        miniStatus.textContent = '通话';
    }
}

function hideCallMini() {
    callMini.classList.remove('visible');
    isMiniModeCall = false;
}

function startCall() {
    if (callState !== 'idle') return;
    callState = 'calling';
    showCallOverlay();
    callStatus.textContent = '正在呼叫…';
    callHangupBtn.textContent = '📞';
    callHangupBtn.style.background = '#ff3b30';
    callAnswerBtn.style.display = 'none';
    setTimeout(() => {
        if (callState === 'calling') {
            answerCall();
        }
    }, 2000 + Math.random() * 1500);
    addSystemMessage('📞 你呼叫了梦角');
}

function answerCall() {
    if (callState === 'idle' || callState === 'ended') return;
    callState = 'talking';
    callStatus.textContent = '通话中';
    callHangupBtn.textContent = '📞';
    callHangupBtn.style.background = '#ff3b30';
    callAnswerBtn.style.display = 'none';
    startCallTimer();
    if (isMiniModeCall) { miniStatus.textContent = '通话中'; }
    if (callState === 'incoming') {
        addSystemMessage('📞 你接听了梦角的来电');
    } else {
        addSystemMessage('📞 梦角接听了你的呼叫');
    }
    if (settings.notification) {
        showNotification('📞 通话中', '与梦角的通话正在进行');
    }
    callState = 'talking';
}

function hangupCall() {
    if (callState === 'idle' || callState === 'ended') return;
    const wasTalking = callState === 'talking';
    const duration = getCallDuration();
    stopCallTimer();
    if (wasTalking) {
        addSystemMessage('📞 通话结束 · 时长 ' + duration);
    } else if (callState === 'calling') {
        addSystemMessage('📞 已取消呼叫');
    } else if (callState === 'incoming') {
        addSystemMessage('📞 已拒接来电');
    }
    callState = 'ended';
    hideCallOverlay();
    hideCallMini();
    callState = 'idle';
    callSeconds = 0;
    callTimer.textContent = '00:00';
    miniTimer.textContent = '00:00';
    callOverlay.classList.remove('active');
    callMini.classList.remove('visible');
    isMiniModeCall = false;
    callBtn.classList.remove('active');
}

function sinkIncomingCall() {
    if (callState !== 'idle') return;
    const lastCallMsg = messages.filter(m => m.sender === 'system' && m.content.includes('通话')).pop();
    if (lastCallMsg) {
        const diff = Date.now() - lastCallMsg.time;
        if (diff < 30000) return;
    }
    callState = 'incoming';
    showCallOverlay();
    callStatus.textContent = '📞 来电…';
    callHangupBtn.textContent = '📞';
    callHangupBtn.style.background = '#ff3b30';
    callAnswerBtn.style.display = 'flex';
    callAnswerBtn.textContent = '📞';
    callAnswerBtn.style.background = '#34c759';
    addSystemMessage('📞 梦角来电…');
    if (settings.notification) {
        showNotification('📞 梦角来电', '点击接听');
    }
    if (navigator.vibrate) { navigator.vibrate([200, 100, 200]); }
    setTimeout(() => {
        if (callState === 'incoming') {
            addSystemMessage('📞 梦角的来电已超时');
            callState = 'ended';
            hideCallOverlay();
            hideCallMini();
            callState = 'idle';
        }
    }, 30000);
}

function initCallDrag() {
    callMini.addEventListener('mousedown', function(e) {
        if (e.target === miniHangupBtn) return;
        callDragging = true;
        const rect = callMini.getBoundingClientRect();
        callDragOffsetX = e.clientX - rect.left;
        callDragOffsetY = e.clientY - rect.top;
        callMini.classList.add('dragging');
        e.preventDefault();
    });
    document.addEventListener('mousemove', function(e) {
        if (!callDragging) return;
        let left = e.clientX - callDragOffsetX;
        let top = e.clientY - callDragOffsetY;
        const maxX = window.innerWidth - callMini.offsetWidth - 10;
        const maxY = window.innerHeight - callMini.offsetHeight - 10;
        left = Math.max(10, Math.min(maxX, left));
        top = Math.max(10, Math.min(maxY, top));
        callMini.style.left = left + 'px';
        callMini.style.top = top + 'px';
        callMini.style.right = 'auto';
        callMini.style.bottom = 'auto';
    });
    document.addEventListener('mouseup', function() {
        if (callDragging) { callDragging = false;
            callMini.classList.remove('dragging'); }
    });
    callMini.addEventListener('touchstart', function(e) {
        if (e.target === miniHangupBtn) return;
        const touch = e.touches[0];
        const rect = callMini.getBoundingClientRect();
        callDragOffsetX = touch.clientX - rect.left;
        callDragOffsetY = touch.clientY - rect.top;
        callDragging = true;
        callMini.classList.add('dragging');
    }, { passive: true });
    document.addEventListener('touchmove', function(e) {
        if (!callDragging) return;
        const touch = e.touches[0];
        let left = touch.clientX - callDragOffsetX;
        let top = touch.clientY - callDragOffsetY;
        const maxX = window.innerWidth - callMini.offsetWidth - 10;
        const maxY = window.innerHeight - callMini.offsetHeight - 10;
        left = Math.max(10, Math.min(maxX, left));
        top = Math.max(10, Math.min(maxY, top));
        callMini.style.left = left + 'px';
        callMini.style.top = top + 'px';
        callMini.style.right = 'auto';
        callMini.style.bottom = 'auto';
    }, { passive: true });
    document.addEventListener('touchend', function() {
        if (callDragging) { callDragging = false;
            callMini.classList.remove('dragging'); }
    }, { passive: true });
}

miniHangupBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    if (callState === 'talking' || callState === 'calling' || callState === 'incoming') { hangupCall(); }
});

callBtn.addEventListener('click', function() {
    if (callState === 'idle') {
        startCall();
        callBtn.classList.add('active');
    } else {
        if (callState === 'talking') {
            showCallOverlay();
            callStatus.textContent = '通话中';
            callHangupBtn.textContent = '📞';
            callHangupBtn.style.background = '#ff3b30';
            callAnswerBtn.style.display = 'none';
            if (isMiniModeCall) { hideCallMini(); }
        }
    }
});

callHangupBtn.addEventListener('click', function() { hangupCall();
    callBtn.classList.remove('active'); });
callAnswerBtn.addEventListener('click', function() {
    if (callState === 'incoming') { answerCall();
        callAnswerBtn.style.display = 'none';
        callBtn.classList.add('active'); }
});
callMinimizeBtn.addEventListener('click', function() {
    if (callState === 'talking' || callState === 'calling' || callState === 'incoming') {
        showCallMini();
        if (callState === 'talking') { miniStatus.textContent = '通话中'; } else if (callState ===
            'calling') { miniStatus.textContent = '呼叫中'; } else if (callState === 'incoming') {
            miniStatus.textContent = '来电'; }
        if (callState === 'talking') {
            const mins = String(Math.floor(callSeconds / 60)).padStart(2, '0');
            const secs = String(callSeconds % 60).padStart(2, '0');
            miniTimer.textContent = mins + ':' + secs;
        }
    }
});
callMini.addEventListener('click', function(e) {
    if (e.target === miniHangupBtn) return;
    if (callState === 'talking' || callState === 'calling' || callState === 'incoming') {
        showCallOverlay();
        if (callState === 'talking') {
            callStatus.textContent = '通话中';
            callHangupBtn.textContent = '📞';
            callHangupBtn.style.background = '#ff3b30';
            callAnswerBtn.style.display = 'none';
        } else if (callState === 'calling') {
            callStatus.textContent = '正在呼叫…';
            callHangupBtn.textContent = '📞';
            callHangupBtn.style.background = '#ff3b30';
            callAnswerBtn.style.display = 'none';
        } else if (callState === 'incoming') {
            callStatus.textContent = '📞 来电…';
            callHangupBtn.textContent = '📞';
            callHangupBtn.style.background = '#ff3b30';
            callAnswerBtn.style.display = 'flex';
        }
        hideCallMini();
    }
});

// =========================================================
// 发送消息
// =========================================================
function sendMessage() {
    let text = msgInput.value.trim();
    if (!text && !replyToMsg) return;
    if (!text && replyToMsg) {
        alert('请输入消息内容');
        return;
    }
    playTypingSound();
    const newMsg = {
        id: generateId(),
        sender: 'me',
        content: text,
        time: Date.now(),
        read: false,
        replyTo: replyToMsg ? {
            id: replyToMsg.id,
            sender: replyToMsg.sender,
            content: replyToMsg.content
        } : null
    };
    messages.push(newMsg);
    saveData();
    renderMessages();
    msgInput.value = '';
    msgInput.style.height = 'auto';
    msgInput.focus();
    cancelReply();
    simulateSinkRead(newMsg.id);

    const minSec = parseInt(settings.replySpeedMin) || 2;
    const maxMin = parseInt(settings.replySpeedMax) || 5;
    const delay = randomInt(minSec * 1000, maxMin * 60000);
    const maxCount = parseInt(settings.replyMaxCount) || 3;
    const count = randomInt(1, maxCount);
    const combine = settings.sinkCombine || false;

    showTyping(true);

    if (callState === 'idle' && Math.random() < 0.08) {
        setTimeout(() => { sinkIncomingCall(); }, 1500 + Math.random() * 2000);
    }

    setTimeout(() => {
        if (messages.length === 0) { showTyping(false); return; }
        const last = messages[messages.length - 1];
        if (last.sender !== 'me') { showTyping(false); return; }

        let sentCount = 0;
        const sinkActions = [];
        const ownLastIdx = messages.length - 2;
        const ownLast = ownLastIdx >= 0 && messages[ownLastIdx].sender === 'other' ? messages[
            ownLastIdx] : null;

        if (ownLast && Math.random() < 0.15) {
            sinkActions.push(() => {
                const idx = messages.indexOf(ownLast);
                if (idx > -1) {
                    messages.splice(idx, 1);
                    addSystemMessage('梦角撤回了一条消息');
                    saveData();
                    renderMessages();
                }
            });
        }

        const userLastIdx = messages.length - 2;
        const userLast = userLastIdx >= 0 && messages[userLastIdx].sender === 'me' ? messages[
            userLastIdx] : null;
        if (userLast && Math.random() < 0.25) {
            sinkActions.push(() => {
                let reply;
                if (emojis.length > 0 && Math.random() < 0.3) {
                    const idx = Math.floor(Math.random() * emojis.length);
                    reply = `[emoji:${idx}]`;
                } else {
                    reply = combine ? getCombinedReplyFromWordCards() :
                        getRandomReplyFromWordCards();
                    if (!reply) reply = '嗯。';
                }
                const replyMsg = {
                    id: generateId(),
                    sender: 'other',
                    content: reply,
                    time: Date.now(),
                    read: false,
                    replyTo: {
                        id: userLast.id,
                        sender: userLast.sender,
                        content: userLast.content
                    }
                };
                messages.push(replyMsg);
                playTypingSound();
                saveData();
                renderMessages();
                if (!desktopPage.classList.contains('hidden')) {
                    showDesktopNotif('梦角引用回复了你', reply, settings.sinkAvatar);
                }
                if (settings.notification) { showNotification('💬 梦角引用回复了你', reply); }
                setTimeout(() => {
                    const m = messages.find(m => m.id === replyMsg.id);
                    if (m) { m.read = true;
                        saveData();
                        renderMessages(); }
                }, 500);
            });
        }

        if (ownLast && Math.random() < 0.10) {
            sinkActions.push(() => {
                let reply;
                if (emojis.length > 0 && Math.random() < 0.3) {
                    const idx = Math.floor(Math.random() * emojis.length);
                    reply = `[emoji:${idx}]`;
                } else {
                    reply = combine ? getCombinedReplyFromWordCards() :
                        getRandomReplyFromWordCards();
                    if (!reply) reply = '我也这么想。';
                }
                const replyMsg = {
                    id: generateId(),
                    sender: 'other',
                    content: reply,
                    time: Date.now(),
                    read: false,
                    replyTo: {
                        id: ownLast.id,
                        sender: ownLast.sender,
                        content: ownLast.content
                    }
                };
                messages.push(replyMsg);
                playTypingSound();
                saveData();
                renderMessages();
                setTimeout(() => {
                    const m = messages.find(m => m.id === replyMsg.id);
                    if (m) { m.read = true;
                        saveData();
                        renderMessages(); }
                }, 500);
            });
        }

        if (sinkActions.length > 0) {
            const action = randomFrom(sinkActions);
            if (action) action();
            setTimeout(() => { continueSinkReply(); }, 800 + Math.random() * 600);
        } else {
            continueSinkReply();
        }

        function continueSinkReply() {
            function sendNext() {
                if (sentCount >= count) {
                    showTyping(false);
                    return;
                }
                let reply;
                if (emojis.length > 0 && Math.random() < 0.25) {
                    const idx = Math.floor(Math.random() * emojis.length);
                    reply = `[emoji:${idx}]`;
                } else {
                    if (combine) {
                        reply = getCombinedReplyFromWordCards();
                    } else {
                        reply = getRandomReplyFromWordCards();
                    }
                    if (!reply) {
                        const fallback = ['嗯。', '好的。', '我在。', '继续。', '知道了。', '好。'];
                        reply = randomFrom(fallback);
                    }
                }
                const replyMsg = {
                    id: generateId(),
                    sender: 'other',
                    content: reply,
                    time: Date.now(),
                    read: false
                };
                messages.push(replyMsg);
                playTypingSound();
                saveData();
                renderMessages();
                sentCount++;
                if (!desktopPage.classList.contains('hidden')) {
                    showDesktopNotif('梦角', reply, settings.sinkAvatar);
                }
                if (settings.notification && sentCount === 1) {
                    showNotification('💬 梦角回复了你', reply);
                }
                setTimeout(() => {
                    const m = messages.find(m => m.id === replyMsg.id);
                    if (m) { m.read = true;
                        saveData();
                        renderMessages(); }
                }, 500);
                if (sentCount < count) {
                    setTimeout(sendNext, randomInt(800, 2000));
                } else {
                    setTimeout(() => { showTyping(false); }, 600);
                }
            }
            sendNext();
        }
    }, delay);
}

// =========================================================
// 梦角主动发消息
// =========================================================
function startSinkActive() {
    if (sinkActiveTimer) clearInterval(sinkActiveTimer);
    if (!settings.sinkActive) return;
    sinkActiveTimer = setInterval(() => {
        if (Math.random() > 0.85) return;
        let msg;
        if (emojis.length > 0 && Math.random() < 0.25) {
            const idx = Math.floor(Math.random() * emojis.length);
            msg = `[emoji:${idx}]`;
        } else {
            const combine = settings.sinkCombine || false;
            if (combine) {
                msg = getCombinedReplyFromWordCards();
            } else {
                msg = getRandomReplyFromWordCards();
            }
            if (!msg) {
                const fallback = ['想你了', '你在干嘛', '今天天气真好', '我刚做了一个梦', '晚安', '早安', '…', '好无聊啊',
                    '要不要听首歌', '我有点想你', '你在做什么呢', '今天过得怎么样'
                ];
                msg = randomFrom(fallback);
            }
        }
        showTyping(true);
        const typingDelay = randomInt(400, 1500);
        setTimeout(() => {
            const replyMsg = { id: generateId(), sender: 'other', content: msg, time: Date
                    .now(), read: false };
            messages.push(replyMsg);
            playTypingSound();
            saveData();
            renderMessages();
            showTyping(false);
            if (!desktopPage.classList.contains('hidden')) {
                showDesktopNotif('梦角主动发来消息', msg, settings.sinkAvatar);
            }
            if (settings.notification) {
                showNotification('💬 梦角主动发来消息', msg);
            }
            setTimeout(() => {
                const m = messages.find(m => m.id === replyMsg.id);
                if (m) { m.read = true;
                    saveData();
                    renderMessages(); }
            }, 500);
        }, typingDelay);
    }, randomInt(8000, 20000));
}

// 日历弹窗
// =========================================================
function openCalendar() { calendarModal.classList.add('active');
    renderCalendar(); }

function closeCalendarFn() { calendarModal.classList.remove('active'); }

// =========================================================
// 个性化弹窗
// =========================================================
function openStyle() { styleModal.classList.add('active'); }

function closeStyleFn() { styleModal.classList.remove('active'); }

// =========================================================
// 数据导入导出
// =========================================================
function exportData() {
    try {
        const data = { messages, settings, musicLogs, calendarEvents, emojis, wordCards, moments,
            momentsSettings, visitors, letters: SinkMail.getLetters(), playlist: SinkPlayer.snapshot() };
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'sinkChat_backup_' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        alert('数据导出成功！');
    } catch (e) { alert('导出失败：' + e.message); }
}

function importData(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            if (!data.messages || !data.settings) { alert('无效的备份文件'); return; }
            if (confirm('导入将覆盖当前所有数据，确定继续吗？')) {
                messages = data.messages || [];
                settings = data.settings || {};
                musicLogs = data.musicLogs || [];
                calendarEvents = data.calendarEvents || [];
                emojis = data.emojis || [];
                wordCards = data.wordCards || JSON.parse(JSON.stringify(DEFAULT_WORD_CARDS));
                moments = data.moments || [];
                momentsSettings = data.momentsSettings || { ...DEFAULT_MOMENTS_SETTINGS };
                visitors = data.visitors || [];
                SinkMail.setLetters(data.letters || []);
                if (data.playlist) SinkPlayer.restore(data.playlist);
                saveData();
                saveMomentsData();
                SinkMail.save();
                applyStyles();
                renderMessages();
                renderCalendar();
                renderEmojis();
                renderWordCardTabs();
                renderWordCards();
                SinkPlayer.refresh();
                renderMoments();
                SinkMail.render();
                alert('数据导入成功！');
            }
        } catch (err) { alert('导入失败：' + err.message); }
    };
    reader.readAsText(file);
}

// =========================================================
// 加载动画
// =========================================================
function startLoadingAnimation() {
    let progress = 0;
    const duration = 3500;
    const interval = 50;
    const step = 100 / (duration / interval);
    const timer = setInterval(() => {
        progress += step;
        if (progress >= 100) {
            progress = 100;
            clearInterval(timer);
            setTimeout(() => {
                loadingScreen.classList.add('hidden');
                // 加载完成后让主容器淡入
                const app = document.getElementById('app');
                if (app) {
                    app.classList.add('loaded');
                }
            }, 400);
            showDesktop();
            updateDesktopClock();
            setInterval(updateDesktopClock, 10000);
        }
        loadingProgressBar.style.width = progress + '%';
        loadingProgressLabel.textContent = Math.round(progress) + '%';
    }, interval);
}

// =========================================================
// 工具函数
// =========================================================
function formatDuration(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
}

function dateToStr(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d
        .getDate()).padStart(2, '0'); }

function getEventsForDate(dateStr) { return calendarEvents.filter(e => e.date === dateStr); }

function formatTime(t) { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d
        .getMinutes()).padStart(2, '0'); }

function formatDate(t) {
    const d = new Date(t);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return '今天';
    if (d.toDateString() === yesterday.toDateString()) return '昨天';
    return d.getFullYear() + '年' + String(d.getMonth() + 1).padStart(2, '0') + '月' + String(d.getDate())
        .padStart(2, '0') + '日';
}

function isSameDay(t1, t2) {
    const d1 = new Date(t1),
        d2 = new Date(t2);
    return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2
        .getDate();
}

// =========================================================
// 存储（聊天）
// =========================================================
function loadData() {
    try {
        const saved = localStorage.getItem('sinkChat_data');
        if (saved) {
            const parsed = JSON.parse(saved);
            messages = parsed.messages || [];
            settings = parsed.settings || {};
            if (parsed.musicLogs) musicLogs = parsed.musicLogs;
            if (parsed.calendarEvents) calendarEvents = parsed.calendarEvents;
            if (parsed.emojis) emojis = parsed.emojis;
            if (parsed.wordCards) wordCards = parsed.wordCards;
            if (parsed.moments) moments = parsed.moments;
            if (parsed.momentsSettings) momentsSettings = parsed.momentsSettings;
            if (parsed.visitors) visitors = parsed.visitors;
        } else { messages = [];
            settings = {}; }
    } catch (e) { messages = [];
        settings = {}; }
    if (!settings.sinkName) settings.sinkName = DEFAULT_SINK_NAME;
    if (!settings.themeStyle) settings.themeStyle = 'default';
    if (!settings.bubbleStyle || settings.bubbleStyle === 'default') settings.bubbleStyle = 'kr-cream';
    // 旧版气泡名迁移到新版六款，避免老数据没有对应样式
    var _legacyBubble = { summer: 'kr-cream', zhuang: 'kr-film', winter: 'kr-milk', sea: 'kr-mint', green: 'kr-oat', dream: 'kr-jelly' };
    if (_legacyBubble[settings.bubbleStyle]) settings.bubbleStyle = _legacyBubble[settings.bubbleStyle];
    if (BUBBLE_PRESETS.indexOf(settings.bubbleStyle) === -1) settings.bubbleStyle = 'kr-cream';
    if (!settings.myAvatar) settings.myAvatar = '';
    if (!settings.sinkAvatar) settings.sinkAvatar = '';
    if (!settings.background) settings.background = '';
    if (!settings.statusState) settings.statusState = '静候';
    if (!settings.statusMood) settings.statusMood = '🌙';
    if (!settings.bubbleOpacity) settings.bubbleOpacity = 1.0;
    if (!settings.replySpeedMin) settings.replySpeedMin = 2;
    if (!settings.replySpeedMax) settings.replySpeedMax = 5;
    if (!settings.replyMaxCount) settings.replyMaxCount = 3;
    if (!settings.sinkActive) settings.sinkActive = false;
    if (!settings.sinkCombine) settings.sinkCombine = false;
    if (!settings.font) settings.font = 'default';
    if (!settings.notification) settings.notification = false;
    if (!settings.soundEnabled) settings.soundEnabled = false;
    if (!settings.soundStyle) settings.soundStyle = 'soft';
    if (!settings.callCover) settings.callCover = '';
    if (!settings.desktopText) settings.desktopText = '今天也要开心呀';
    if (!settings.desktopBg) settings.desktopBg = '';
    if (!settings.mode) settings.mode = 'day';
    if (!settings.themeColor || settings.themeColor === 'default') settings.themeColor = 'monet-water';
    // 旧版主题色迁移到新版十二套色板
    var _legacyPalette = {
        pink: 'macaron-pink', rose: 'macaron-pink', blue: 'monet-water', cyan: 'macaron-sky',
        green: 'monet-mist', purple: 'macaron-taro', orange: 'macaron-peach',
        yellow: 'macaron-cream', red: 'monet-garden', gray: 'monet-water', grey: 'monet-water',
        brown: 'monet-hay', deepblue: 'monet-water', navy: 'monet-water'
    };
    if (_legacyPalette[settings.themeColor]) settings.themeColor = _legacyPalette[settings.themeColor];
    if (PALETTES.indexOf(settings.themeColor) === -1) settings.themeColor = 'monet-water';
    if (!calendarEvents) calendarEvents = [];
    if (!emojis) emojis = [];
    if (!wordCards || Object.keys(wordCards).length === 0) {
        wordCards = JSON.parse(JSON.stringify(DEFAULT_WORD_CARDS));
    }
    for (const key in DEFAULT_MOMENTS_SETTINGS) {
        if (!(key in momentsSettings)) momentsSettings[key] = DEFAULT_MOMENTS_SETTINGS[key];
    }
    if (!moments || moments.length === 0) {
        addSampleMoments();
    }
    saveMomentsData();
    // 恢复主题
    currentMode = settings.mode || 'day';
    currentThemeColor = settings.themeColor || 'default';
}

function saveData() {
    try {
        localStorage.setItem('sinkChat_data', JSON.stringify({ messages, settings, musicLogs,
                calendarEvents, emojis, wordCards, moments, momentsSettings, visitors }));
    } catch (e) {}
}

// =========================================================
// 绑定朋友圈事件
// =========================================================
function bindMomentsEvents() {
    momentsPublishBtn.addEventListener('click', function() {
        publishOverlay.classList.add('active');
        publishInput.value = '';
        pubAt.value = '';
        pubPrivacy.value = 'public';
        publishImages = [];
        renderPublishImages();
        publishInput.focus();
    });
    publishClose.addEventListener('click', function() { publishOverlay.classList.remove('active'); });
    publishCancel.addEventListener('click', function() { publishOverlay.classList.remove('active'); });
    publishSubmit.addEventListener('click', function() {
        const text = publishInput.value.trim();
        if (!text) { alert('请输入内容'); return; }
        const privacy = pubPrivacy.value;
        const atText = pubAt.value.trim();
        const at = atText ? atText.split(',').map(s => s.trim()).filter(Boolean) : [];
        publishMoment(text, privacy, at, publishImages);
        publishOverlay.classList.remove('active');
        publishImages = [];
    });
    publishInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            const text = this.value.trim();
            if (text) {
                const privacy = pubPrivacy.value;
                const atText = pubAt.value.trim();
                const at = atText ? atText.split(',').map(s => s.trim()).filter(Boolean) : [];
                publishMoment(text, privacy, at, publishImages);
                publishOverlay.classList.remove('active');
                publishImages = [];
            }
        }
    });

    pubImageInput.addEventListener('change', function(e) {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        for (const file of files) {
            if (publishImages.length >= 6) { alert('最多上传6张图片'); break; }
            const reader = new FileReader();
            reader.onload = function(ev) {
                publishImages.push(ev.target.result);
                renderPublishImages();
            };
            reader.readAsDataURL(file);
        }
        this.value = '';
    });

    function renderPublishImages() {
        const container = document.getElementById('pubImages');
        container.innerHTML = '';
        publishImages.forEach((img, idx) => {
            const div = document.createElement('div');
            div.className = 'img-preview';
            div.innerHTML = `
                <img src="${img}" alt="图片">
                <button class="del-img" data-idx="${idx}">✕</button>
            `;
            div.querySelector('.del-img').addEventListener('click', function() {
                publishImages.splice(idx, 1);
                renderPublishImages();
            });
            container.appendChild(div);
        });
        if (publishImages.length < 6) {
            const addDiv = document.createElement('div');
            addDiv.className = 'add-img-btn';
            addDiv.innerHTML = '+<input type="file" accept="image/*" multiple id="pubImageInput2">';
            addDiv.querySelector('input[type="file"]').addEventListener('change', function(e) {
                const files = e.target.files;
                if (!files || files.length === 0) return;
                for (const file of files) {
                    if (publishImages.length >= 6) { alert('最多上传6张图片'); break; }
                    const reader = new FileReader();
                    reader.onload = function(ev) {
                        publishImages.push(ev.target.result);
                        renderPublishImages();
                    };
                    reader.readAsDataURL(file);
                }
                this.value = '';
            });
            container.appendChild(addDiv);
        }
    }

    forwardClose.addEventListener('click', closeForwardModal);
    forwardCancel.addEventListener('click', closeForwardModal);
    forwardSubmit.addEventListener('click', confirmForward);
    forwardOverlay.addEventListener('click', function(e) {
        if (e.target === this) closeForwardModal();
    });

    momentsSettingsBtn.addEventListener('click', openMomentsSettings);
    momentsSettingsClose.addEventListener('click', closeMomentsSettings);
    momentsSettingsOverlay.addEventListener('click', function(e) {
        if (e.target === this) closeMomentsSettings();
    });

    momentsBgBtn.addEventListener('click', function() { momentsBgInput.click(); });
    momentsBgInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            momentsSettings.bg = ev.target.result;
            momentsBgPreview.style.backgroundImage = 'url(' + momentsSettings.bg + ')';
            momentsBgPreview.style.backgroundSize = 'cover';
            momentsBgPreview.style.backgroundPosition = 'center';
            momentsHeader.style.backgroundImage = 'url(' + momentsSettings.bg + ')';
            saveMomentsData();
            momentsBgInput.value = '';
        };
        reader.readAsDataURL(file);
    });
    momentsBgClear.addEventListener('click', function() {
        momentsSettings.bg = '';
        momentsBgPreview.style.backgroundImage = 'none';
        momentsBgPreview.style.backgroundColor = '#f0f2f5';
        momentsHeader.style.backgroundImage = 'none';
        momentsHeader.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
        saveMomentsData();
    });

    momentsMotto.addEventListener('blur', function() {
        const text = this.textContent.trim();
        if (text) {
            momentsSettings.motto = text;
            saveMomentsData();
        } else {
            this.textContent = momentsSettings.motto || '记录生活的点滴';
        }
    });
    momentsMotto.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') { e.preventDefault();
            this.blur(); }
    });
    momentsMotto.addEventListener('touchstart', function(e) {
        if (!this.isContentEditable) {
            setTimeout(() => {
                this.contentEditable = 'true';
                this.focus();
                const range = document.createRange();
                range.selectNodeContents(this);
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(range);
            }, 300);
        }
    }, { passive: true });
    momentsMotto.addEventListener('blur', function() { this.contentEditable = 'false'; });

    sinkMomentsToggle.addEventListener('click', function() {
        momentsSettings.sinkMomentsEnabled = !momentsSettings.sinkMomentsEnabled;
        this.classList.toggle('active', momentsSettings.sinkMomentsEnabled);
        sinkMomentsLabel.textContent = momentsSettings.sinkMomentsEnabled ? '开启' : '关闭';
        saveMomentsData();
        if (momentsSettings.sinkMomentsEnabled) { startSinkMoments(); } else {
            if (sinkMomentsTimer) { clearInterval(sinkMomentsTimer);
                sinkMomentsTimer = null; }
        }
    });

    sinkMomentsInterval.addEventListener('change', function() {
        let val = parseInt(this.value) || 15;
        if (val < 3) val = 3;
        if (val > 120) val = 120;
        this.value = val;
        momentsSettings.sinkMomentsInterval = val;
        saveMomentsData();
        if (momentsSettings.sinkMomentsEnabled) { startSinkMoments(); }
    });

    visitorRecordToggle.addEventListener('click', function() {
        momentsSettings.visitorRecord = !momentsSettings.visitorRecord;
        this.classList.toggle('active', momentsSettings.visitorRecord);
        visitorRecordLabel.textContent = momentsSettings.visitorRecord ? '开启' : '关闭';
        saveMomentsData();
    });

    momentsVisitorBtn.addEventListener('click', showVisitors);
    visitorBackBtn.addEventListener('click', hideVisitors);
}

// =========================================================
// 全局暴露字卡
// =========================================================
window.__sinkChat = {
    messages: () => messages,
    settings: () => settings,
    wordCards: () => wordCards,
    send: sendMessage,
    save: saveData,
    render: renderMessages
};

// =========================================================
// 初始化
// =========================================================
async function init() {
    loadData();
    if (messages.length === 0) {
        messages.push({ id: generateId(), sender: 'other', content: '我在。', time: Date.now() - 60000,
            read: true });
        saveData();
    }
    applyStyles();
    renderMessages();
    renderEmojis();
    if (!settings.statusState || settings.statusState === '静候') {
        randomStatus();
    } else {
        if (statusTimeout) clearTimeout(statusTimeout);
        statusTimeout = setTimeout(() => { randomStatus(); }, randomInt(15000, 5 * 3600000));
    }
    startSinkPat();
    initCallDrag();
    startLoadingAnimation();
    if (settings.sinkActive) { startSinkActive(); }
    if (momentsSettings.sinkMomentsEnabled) { startSinkMoments(); }

    bindMomentsEvents();

    SinkPlayer.init({
        notify: notifyInteraction,
        addSystem: addSystemMessage,
        getSinkName: function() { return settings.sinkName || DEFAULT_SINK_NAME; }
    });
    SinkMail.init({
        notify: notifyInteraction,
        desktopNotify: showDesktopNotif,
        getWordCards: function() { return wordCards; },
        getSettings: function() { return settings; }
    });

    if (settings.notification) {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(function(permission) {
                if (permission === 'granted') {
                    notificationToggle.classList.add('active');
                    notificationLabel.textContent = '开启';
                    settings.notification = true;
                    saveData();
                } else {
                    notificationToggle.classList.remove('active');
                    notificationLabel.textContent = '关闭';
                    settings.notification = false;
                    saveData();
                }
            });
        } else if ('Notification' in window && Notification.permission === 'granted') {
            notificationToggle.classList.add('active');
            notificationLabel.textContent = '开启';
        } else if ('Notification' in window && Notification.permission === 'denied') {
            notificationToggle.classList.remove('active');
            notificationLabel.textContent = '关闭';
            settings.notification = false;
            saveData();
        }
    }

    menuReply.addEventListener('click', function() {
        if (contextMenuTarget) { setReplyTo(contextMenuTarget);
            hideContextMenu(); }
    });
    menuRevoke.addEventListener('click', function() {
        if (contextMenuTarget) { revokeMessage(contextMenuTarget.id); }
    });
    document.addEventListener('click', function(e) {
        if (!contextMenu.contains(e.target)) { hideContextMenu(); }
    });
    replyCancel.addEventListener('click', cancelReply);

    // 字卡管理
    wordcardEntry.addEventListener('click', function() {
        wordcardOverlay.classList.add('active');
        wordcardPanel.classList.add('open');
        renderWordCardTabs();
        renderWordCards();
    });
    wordcardClose.addEventListener('click', function() {
        wordcardOverlay.classList.remove('active');
        wordcardPanel.classList.remove('open');
    });
    wordcardOverlay.addEventListener('click', function(e) {
        if (e.target === this) { wordcardOverlay.classList.remove('active');
            wordcardPanel.classList.remove('open'); }
    });

    wcSearch.addEventListener('input', function() {
        wcSearchQuery = this.value;
        renderWordCards();
    });
    wcAddBtn.addEventListener('click', function() {
        const text = prompt('请输入新字卡内容：');
        if (text && text.trim()) {
            const target = getTargetGroup();
            const added = addWordCardsToGroup(target, [text.trim()]);
            if (added > 0) alert('添加成功！');
            else alert('字卡已存在，已自动去重');
        }
    });
    wcBatchBtn.addEventListener('click', openBatchModal);
    wcBatchClose.addEventListener('click', closeBatchModal);
    wcBatchCancel.addEventListener('click', closeBatchModal);
    wcBatchOverlay.addEventListener('click', function(e) { if (e.target === this) closeBatchModal(); });
    wcBatchText.addEventListener('input', updateBatchCount);
    wcBatchConfirm.addEventListener('click', confirmBatch);
    wcSelectAll.addEventListener('click', selectAll);
    wcDeleteSelected.addEventListener('click', deleteSelected);
    wcImportFileBtn.addEventListener('click', () => wcFileInput.click());
    wcFileInput.addEventListener('change', function(e) {
        if (e.target.files[0]) {
            importWordCardFile(e.target.files[0]);
            wcFileInput.value = '';
        }
    });
    wcExportBtn.addEventListener('click', exportWordCards);
    wcResetDefault.addEventListener('click', resetDefaultWordCards);

    // 音乐
    musicHeaderBtn.addEventListener('click', function() { SinkPlayer.open(); });

    // 表情包
    emojiBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        emojiPanel.classList.toggle('open');
    });
    document.addEventListener('click', function(e) {
        if (!emojiPanel.contains(e.target) && e.target !== emojiBtn) {
            emojiPanel.classList.remove('open');
        }
    });

    // 日历
    calendarBtn.addEventListener('click', openCalendar);
    closeCalendar.addEventListener('click', closeCalendarFn);
    calendarModal.addEventListener('click', function(e) { if (e.target === this) closeCalendarFn(); });
    calPrev.addEventListener('click', function() {
        currentViewDate.setMonth(currentViewDate.getMonth() - 1);
        renderCalendar();
    });
    calNext.addEventListener('click', function() {
        currentViewDate.setMonth(currentViewDate.getMonth() + 1);
        renderCalendar();
    });
    calJumpBtn.addEventListener('click', function() {
        const year = parseInt(calJumpYear.value) || 2026;
        const month = parseInt(calJumpMonth.value) || 0;
        if (year < 1900 || year > 2100) { alert('请输入1900-2100之间的年份'); return; }
        currentViewDate = new Date(year, month, 1);
        renderCalendar();
    });
    calJumpYear.addEventListener('keydown', function(e) { if (e.key === 'Enter') calJumpBtn.click(); });
    calJumpMonth.addEventListener('change', function() { calJumpBtn.click(); });
    detailAddBtn.addEventListener('click', addCalendarEventToDate);
    detailEventInput.addEventListener('keydown', function(e) { if (e.key === 'Enter')
        addCalendarEventToDate(); });
    calTabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const tab = this.dataset.tab;
            switchCalTab(tab);
        });
    });
    switchCalTab('detail');

    // 个性化
    styleBtn.addEventListener('click', openStyle);
    closeStyle.addEventListener('click', closeStyleFn);
    styleModal.addEventListener('click', function(e) { if (e.target === this) closeStyleFn(); });

    // 主题模式
    modeOptions.addEventListener('click', function(e) {
        const btn = e.target.closest('.opt');
        if (!btn) return;
        const val = btn.dataset.value;
        if (val) {
            currentMode = val;
            applyTheme();
            saveData();
        }
    });

    // 主题色
    themeColorOptions.addEventListener('click', function(e) {
        const btn = e.target.closest('.opt');
        if (!btn) return;
        const val = btn.dataset.value;
        if (val) {
            currentThemeColor = val;
            applyTheme();
            saveData();
        }
    });

    // 色板分组切换（莫奈 / 马卡龙）
    var paletteGroupTabs = document.getElementById('paletteGroupTabs');
    if (paletteGroupTabs) {
        paletteGroupTabs.addEventListener('click', function(e) {
            var btn = e.target.closest('.pt-tab');
            if (!btn) return;
            var g = btn.dataset.group;
            document.querySelectorAll('#paletteGroupTabs .pt-tab').forEach(function(el) {
                el.classList.toggle('active', el === btn);
            });
            document.querySelectorAll('[data-palette-group]').forEach(function(el) {
                el.classList.toggle('hidden', el.dataset.paletteGroup !== g);
            });
        });
    }

    // 气泡样式
    bubbleStyleOptions.addEventListener('click', function(e) {
        const btn = e.target.closest('.opt');
        if (!btn) return;
        const val = btn.dataset.value;
        if (val) {
            settings.bubbleStyle = val;
            applyStyles();
            saveData();
            document.querySelectorAll('#bubbleStyleOptions .opt').forEach(el => el.classList.remove(
                'active'));
            btn.classList.add('active');
        }
    });

    bubbleOpacitySlider.addEventListener('input', function() { applyBubbleOpacity(parseInt(this.value)); });
    document.querySelectorAll('.font-opt').forEach(el => {
        el.addEventListener('click', function() {
            const font = this.dataset.font;
            if (font) { applyFont(font); }
        });
    });

    // 设置
    navSettings.addEventListener('click', openSettings);
    settingsClose.addEventListener('click', closeSettings);
    settingsOverlay.addEventListener('click', closeSettings);
    replySpeedMin.addEventListener('change', function() {
        let val = parseInt(this.value) || 1;
        if (val < 1) val = 1;
        if (val > 60) val = 60;
        this.value = val;
        settings.replySpeedMin = val;
        saveData();
    });
    replySpeedMax.addEventListener('change', function() {
        let val = parseInt(this.value) || 1;
        if (val < 1) val = 1;
        if (val > 30) val = 30;
        this.value = val;
        settings.replySpeedMax = val;
        saveData();
    });
    replyMaxCount.addEventListener('change', function() {
        let val = parseInt(this.value) || 1;
        if (val < 1) val = 1;
        if (val > 9) val = 9;
        this.value = val;
        settings.replyMaxCount = val;
        saveData();
    });
    sinkActiveToggle.addEventListener('click', function() {
        settings.sinkActive = !settings.sinkActive;
        this.classList.toggle('active', settings.sinkActive);
        sinkActiveLabel.textContent = settings.sinkActive ? '开启' : '关闭';
        saveData();
        if (settings.sinkActive) { startSinkActive(); } else {
            if (sinkActiveTimer) { clearInterval(sinkActiveTimer);
                sinkActiveTimer = null; }
        }
    });
    sinkCombineToggle.addEventListener('click', function() {
        settings.sinkCombine = !settings.sinkCombine;
        this.classList.toggle('active', settings.sinkCombine);
        sinkCombineLabel.textContent = settings.sinkCombine ? '开启' : '关闭';
        saveData();
    });
    notificationToggle.addEventListener('click', function() {
        if (settings.notification) {
            settings.notification = false;
            this.classList.remove('active');
            notificationLabel.textContent = '关闭';
            saveData();
        } else {
            if ('Notification' in window) {
                if (Notification.permission === 'granted') {
                    settings.notification = true;
                    this.classList.add('active');
                    notificationLabel.textContent = '开启';
                    saveData();
                    showNotification('🔔 通知已开启', '梦角发消息时会在这里通知你 ✨');
                } else if (Notification.permission === 'denied') {
                    alert('通知权限已被拒绝，请在浏览器设置中重新授权');
                } else {
                    Notification.requestPermission().then(function(permission) {
                        if (permission === 'granted') {
                            settings.notification = true;
                            notificationToggle.classList.add('active');
                            notificationLabel.textContent = '开启';
                            saveData();
                            showNotification('🔔 通知已开启',
                                '梦角发消息时会在这里通知你 ✨');
                        } else {
                            notificationToggle.classList.remove('active');
                            notificationLabel.textContent = '关闭';
                            settings.notification = false;
                            saveData();
                            alert('通知权限被拒绝');
                        }
                    });
                }
            } else {
                alert('此浏览器不支持桌面通知');
            }
        }
    });
    soundToggle.addEventListener('click', function() {
        settings.soundEnabled = !settings.soundEnabled;
        this.classList.toggle('active', settings.soundEnabled);
        soundToggleLabel.textContent = settings.soundEnabled ? '开启' : '关闭';
        saveData();
        if (settings.soundEnabled) {
            setTimeout(() => { playSoundEffect(settings.soundStyle || 'soft'); }, 100);
        }
    });
    soundStyleSelect.addEventListener('change', function() {
        settings.soundStyle = this.value;
        saveData();
    });
    soundPreviewBtn.addEventListener('click', function() { previewSound(); });
    callCoverInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            settings.callCover = ev.target.result;
            applyStyles();
            saveData();
            callCoverInput.value = '';
        };
        reader.readAsDataURL(file);
    });
    callCoverClear.addEventListener('click', function() {
        settings.callCover = '';
        applyStyles();
        saveData();
        callCoverInput.value = '';
    });
    myAvatarInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            settings.myAvatar = ev.target.result;
            applyStyles();
            saveData();
            renderMessages();
            momentsAvatarImg.src = settings.myAvatar;
        };
        reader.readAsDataURL(file);
    });
    sinkAvatarInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            settings.sinkAvatar = ev.target.result;
            applyStyles();
            saveData();
            renderMessages();
        };
        reader.readAsDataURL(file);
    });

    // 备注名修改 - 实时更新全局
    sinkNameInput.addEventListener('input', function() {
        const val = this.value.trim();
        if (val) {
            updateSinkName(val);
        }
    });
    sinkNameInput.addEventListener('blur', function() {
        const val = this.value.trim();
        if (!val) {
            this.value = settings.sinkName || DEFAULT_SINK_NAME;
        } else {
            updateSinkName(val);
        }
    });

    bgInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            settings.background = ev.target.result;
            applyStyles();
            saveData();
            bgInput.value = '';
        };
        reader.onerror = function() { alert('读取失败');
            bgInput.value = ''; };
        reader.readAsDataURL(file);
    });
    bgClear.addEventListener('click', function() {
        settings.background = '';
        applyStyles();
        saveData();
        bgInput.value = '';
    });
    desktopBgInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            settings.desktopBg = ev.target.result;
            applyDesktopBg();
            saveData();
            desktopBgInput.value = '';
        };
        reader.readAsDataURL(file);
    });
    clearMessagesBtn.addEventListener('click', function() {
        if (confirm('确定要清空所有聊天记录吗？')) {
            messages = [];
            messages.push({ id: generateId(), sender: 'other', content: '我在。', time: Date
                    .now(), read: true });
            saveData();
            renderMessages();
            updateDesktopBadge();
        }
    });
    resetAllBtn.addEventListener('click', function() {
        if (confirm('确定要重置所有设置和数据吗？')) {
            messages = [];
            settings = {
                sinkName: DEFAULT_SINK_NAME,
                sinkAvatar: '',
                myAvatar: '',
                background: '',
                themeStyle: 'default',
                bubbleStyle: 'kr-cream',
                statusState: '静候',
                statusMood: '🌙',
                bubbleOpacity: 1.0,
                replySpeedMin: 2,
                replySpeedMax: 5,
                replyMaxCount: 3,
                sinkActive: false,
                sinkCombine: false,
                font: 'default',
                notification: false,
                soundEnabled: false,
                soundStyle: 'soft',
                callCover: '',
                desktopText: '今天也要开心呀',
                desktopBg: '',
                mode: 'day',
                themeColor: 'monet-water'
            };
            musicLogs = [];
            calendarEvents = [];
            emojis = [];
            wordCards = JSON.parse(JSON.stringify(DEFAULT_WORD_CARDS));
            moments = [];
            momentsSettings = { ...DEFAULT_MOMENTS_SETTINGS };
            visitors = [];
            SinkMail.setLetters([]);
            addSampleMoments();
            messages.push({ id: generateId(), sender: 'other', content: '我在。', time: Date
                    .now(), read: true });
            SinkPlayer.reset();
            callState = 'idle';
            callSeconds = 0;
            hideCallOverlay();
            hideCallMini();
            callBtn.classList.remove('active');
            if (callTimerInterval) clearInterval(callTimerInterval);
            saveData();
            saveMomentsData();
            SinkMail.save();
            applyStyles();
            renderMessages();
            renderCalendar();
            renderEmojis();
            renderWordCardTabs();
            renderWordCards();
            SinkPlayer.refresh();
            updateDesktopBadge();
            renderMoments();
            SinkMail.render();
            myAvatarInput.value = '';
            sinkAvatarInput.value = '';
            bgInput.value = '';
            callCoverInput.value = '';
            desktopBgInput.value = '';
            closeSettings();
            if (statusTimeout) clearTimeout(statusTimeout);
            randomStatus();
            if (sinkActiveTimer) { clearInterval(sinkActiveTimer);
                sinkActiveTimer = null; }
            if (sinkMomentsTimer) { clearInterval(sinkMomentsTimer);
                sinkMomentsTimer = null; }
            sinkActiveToggle.classList.remove('active');
            sinkActiveLabel.textContent = '关闭';
            sinkCombineToggle.classList.remove('active');
            sinkCombineLabel.textContent = '关闭';
            notificationToggle.classList.remove('active');
            notificationLabel.textContent = '关闭';
            soundToggle.classList.remove('active');
            soundToggleLabel.textContent = '关闭';
            desktopText.textContent = settings.desktopText;
            applyDesktopBg();
            alert('已重置所有数据');
        }
    });

    exportDataBtn.addEventListener('click', exportData);
    importDataBtn.addEventListener('click', () => importFileInput.click());
    importFileInput.addEventListener('change', function(e) {
        if (e.target.files[0]) { importData(e.target.files[0]);
            importFileInput.value = ''; }
    });

    sendBtn.addEventListener('click', sendMessage);
    msgInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault();
            sendMessage(); }
    });
    msgInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 120) + 'px';
    });

    setInterval(() => {
        if (callState === 'idle' && Math.random() < 0.05) {
            sinkIncomingCall();
        }
    }, randomInt(20000, 60000));

    renderMoments();
    SinkMail.render();
}

document.addEventListener('DOMContentLoaded', init);
})();
