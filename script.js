/* ==========================================================================
   wheat_corn_life｜小麥與玉米的生活
   全站唯一共用原生腳本（Vanilla JS）
   功能包含：
   1. 手機版導覽列開關
   2. 照片牆即時分類篩選（cats.html）
   3. 照片放大燈箱檢視（cats.html）
   4. 照片／影片愛心計數器與 localStorage 持久化（cats.html, daily.html）
   5. 照片／影片訪客即時留言板與 localStorage 持久化（cats.html, daily.html）
   6. 本地影片尚未放置時的友善提示（daily.html）
   7. 一鍵複製 Email 與回饋提示（contact.html）
   ========================================================================== */

(() => {
  'use strict';

  const LIKES_STORAGE_KEY = 'wcl_likes_state_v1';
  const COMMENTS_STORAGE_KEY = 'wcl_comments_state_v1';

  /* 預設的溫馨初始留言，讓親友與訪客初次打開就有互動感 */
  const DEFAULT_COMMENTS = {
    'photo-1': [
      { author: '姨丈', text: '小麥開紗門的手勢越來越熟練了哈哈哈！', time: '2026/12/10' },
      { author: '雲養貓路人', text: '圓滾滾的玳瑁姊姊太聰明了吧，還會自己出門放風！', time: '2026/12/12' }
    ],
    'photo-2': [
      { author: '大學室友阿琳', text: '玉米這個仰頭喵喵叫根本犯規，馬上幫她開門！', time: '2026/12/11' }
    ],
    'photo-3': [
      { author: '媽媽', text: '每天下午兩隻自己散步回來曬太陽最可愛了。', time: '2026/12/13' }
    ],
    'photo-4': [
      { author: 'Tsen', text: '11/25 到家紀念日快樂，小麥永遠是家裡的圓潤小霸王～', time: '2026/11/25' }
    ],
    'photo-5': [
      { author: '朋友小安', text: '完全看不出來是橘貓，真的超迷你一隻！', time: '2026/12/08' }
    ],
    'photo-6': [
      { author: '姐姐', text: '放風完就黏在一起睡覺，反差萌滿分。', time: '2026/12/14' }
    ],
    'video-1': [
      { author: '隔壁鄰居', text: '每次看到小麥自己推紗門出門都覺得好厲害！', time: '2026/12/12' }
    ],
    'video-2': [
      { author: '橘貓控', text: '那個小奶音叫開門誰受得了啦～', time: '2026/12/13' }
    ],
    'video-3': [
      { author: 'Tsen', text: '不在家時家人傳來的影片，看到她們平安回家就安心了！', time: '2026/12/14' }
    ]
  };

  /* 安全讀取與寫入 localStorage */
  function loadJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* 若無痕模式或檔案協定停用 storage，維持當次分頁互動即可 */
    }
  }

  function formatNow() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${y}/${m}/${d} ${hh}:${mm}`;
  }

  /* 1. 手機版導覽列開關 */
  function initMobileNav() {
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.querySelector('.site-nav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* 2. 照片牆即時分類篩選（cats.html） */
  function initGalleryFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('.photo-gallery .media-card');
    const statusEl = document.getElementById('filter-status');
    if (!filterButtons.length || !cards.length) return;

    const filterLabels = {
      all: '全部照片',
      wheat: '小麥專屬',
      corn: '玉米專屬',
      both: '雙貓同框'
    };

    function applyFilter(category) {
      let visibleCount = 0;
      cards.forEach((card) => {
        const cardCat = card.dataset.category || 'all';
        const match = category === 'all' || cardCat === category;
        card.classList.toggle('is-hidden', !match);
        if (match) visibleCount += 1;
      });

      if (statusEl) {
        const label = filterLabels[category] || '全部照片';
        statusEl.textContent = `目前顯示「${label}」，共 ${visibleCount} 張日常紀錄`;
      }
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterButtons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        applyFilter(btn.dataset.filter || 'all');
      });
    });

    applyFilter('all');
  }

  /* 3. 照片放大燈箱（cats.html） */
  function initLightbox() {
    const lightbox = document.getElementById('photo-lightbox');
    const triggers = document.querySelectorAll('.photo-trigger');
    if (!lightbox || !triggers.length) return;

    const imgEl = lightbox.querySelector('.lightbox-img');
    const titleEl = lightbox.querySelector('.lightbox-title');
    const captionEl = lightbox.querySelector('.lightbox-caption');
    const closeBtn = lightbox.querySelector('.lightbox-close');

    function openLightbox(trigger) {
      const img = trigger.querySelector('img');
      const card = trigger.closest('.media-card');
      const title = card?.querySelector('.media-title')?.textContent || img?.alt || '';
      const caption = card?.querySelector('.media-caption')?.textContent || '';

      if (imgEl && img) {
        imgEl.src = img.src;
        imgEl.alt = img.alt;
      }
      if (titleEl) titleEl.textContent = title;
      if (captionEl) captionEl.textContent = caption;

      lightbox.classList.add('open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      closeBtn?.focus();
    }

    function closeLightbox() {
      lightbox.classList.remove('open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    triggers.forEach((trigger) => {
      trigger.addEventListener('click', () => openLightbox(trigger));
    });

    closeBtn?.addEventListener('click', closeLightbox);

    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && lightbox.classList.contains('open')) {
        closeLightbox();
      }
    });
  }

  /* 4 & 5. 共用愛心計數器與訪客即時留言板（cats.html & daily.html） */
  function initMediaInteractions() {
    const panels = document.querySelectorAll('.interaction-panel[data-item-id]');
    if (!panels.length) return;

    const likesState = loadJSON(LIKES_STORAGE_KEY, {});
    const commentsState = loadJSON(COMMENTS_STORAGE_KEY, {});

    panels.forEach((panel) => {
      const itemId = panel.dataset.itemId;
      if (!itemId) return;

      /* --- 愛心互動 --- */
      const likeBtn = panel.querySelector('.like-btn');
      const countEl = panel.querySelector('.like-count');
      const baseLikes = Number(likeBtn?.dataset.baseLikes || 0);

      function renderLike() {
        if (!likeBtn || !countEl) return;
        const liked = Boolean(likesState[itemId]);
        likeBtn.classList.toggle('liked', liked);
        likeBtn.setAttribute('aria-pressed', String(liked));
        countEl.textContent = String(baseLikes + (liked ? 1 : 0));
      }

      if (likeBtn) {
        likeBtn.addEventListener('click', () => {
          likesState[itemId] = !likesState[itemId];
          saveJSON(LIKES_STORAGE_KEY, likesState);
          renderLike();
        });
        renderLike();
      }

      /* --- 留言板互動 --- */
      const commentList = panel.querySelector('.comment-list');
      const commentCountEl = panel.querySelector('.comment-count');
      const form = panel.querySelector('.comment-form');
      const authorInput = form?.querySelector('input[name="author"]');
      const messageInput = form?.querySelector('input[name="message"]');
      const feedbackEl = form?.querySelector('.comment-feedback');

      if (!Array.isArray(commentsState[itemId])) {
        commentsState[itemId] = (DEFAULT_COMMENTS[itemId] || []).map((c) => ({ ...c }));
      }

      function renderComments() {
        if (!commentList) return;
        const items = commentsState[itemId] || [];
        commentList.innerHTML = '';

        if (commentCountEl) {
          commentCountEl.textContent = `${items.length} 則訪客留言`;
        }

        if (!items.length) {
          const emptyLi = document.createElement('li');
          emptyLi.className = 'comment-empty';
          emptyLi.textContent = '還沒有留言，快來留下一句給小麥或玉米的悄悄話吧！';
          commentList.appendChild(emptyLi);
          return;
        }

        items.forEach((item) => {
          const li = document.createElement('li');
          li.className = 'comment-item';

          const header = document.createElement('div');
          header.className = 'comment-header';

          const author = document.createElement('span');
          author.className = 'comment-author';
          author.textContent = item.author;

          const time = document.createElement('span');
          time.className = 'comment-time';
          time.textContent = item.time;

          const text = document.createElement('p');
          text.className = 'comment-text';
          text.textContent = item.text;

          header.append(author, time);
          li.append(header, text);
          commentList.appendChild(li);
        });
      }

      if (form && authorInput && messageInput) {
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const author = authorInput.value.trim() || '路過的愛貓人';
          const text = messageInput.value.trim();

          if (!text) {
            if (feedbackEl) feedbackEl.textContent = '請輸入想說的留言內容喔！';
            messageInput.focus();
            return;
          }

          commentsState[itemId].unshift({
            author,
            text,
            time: formatNow()
          });

          saveJSON(COMMENTS_STORAGE_KEY, commentsState);
          renderComments();

          messageInput.value = '';
          if (feedbackEl) {
            feedbackEl.textContent = '留言已送出！感謝你來看看小麥與玉米 🐾';
            window.setTimeout(() => {
              feedbackEl.textContent = '';
            }, 3000);
          }
        });
      }

      renderComments();
    });
  }

  /* 6. 影片待上傳友善提示（daily.html） */
  function initVideoFallbacks() {
    const videos = document.querySelectorAll('.video-wrapper video');
    if (!videos.length) return;

    videos.forEach((video) => {
      const wrapper = video.closest('.video-wrapper');
      const note = wrapper?.querySelector('.video-placeholder-note');
      const source = video.querySelector('source');
      if (!note || !source) return;

      const showNote = () => note.classList.add('visible');
      const hideNote = () => note.classList.remove('visible');

      source.addEventListener('error', showNote);
      video.addEventListener('error', showNote);
      video.addEventListener('loadedmetadata', hideNote);
    });
  }

  /* 7. 一鍵複製 Email（contact.html） */
  function initCopyEmail() {
    const copyBtn = document.getElementById('copy-email-btn');
    const toast = document.getElementById('copy-email-toast');
    if (!copyBtn) return;

    const email = copyBtn.dataset.email || '';

    async function copyText(value) {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
        return true;
      }
      const helper = document.createElement('textarea');
      helper.value = value;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(helper);
      return ok;
    }

    copyBtn.addEventListener('click', async () => {
      try {
        await copyText(email);
        const originalText = copyBtn.dataset.originalLabel || copyBtn.textContent;
        copyBtn.dataset.originalLabel = originalText;
        copyBtn.textContent = '已複製！';
        if (toast) toast.textContent = `已複製信箱：${email}`;

        window.setTimeout(() => {
          copyBtn.textContent = originalText;
          if (toast) toast.textContent = '';
        }, 2600);
      } catch {
        if (toast) toast.textContent = '瀏覽器未允許自動複製，請手動選取上方信箱喔！';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMobileNav();
    initGalleryFilters();
    initLightbox();
    initMediaInteractions();
    initVideoFallbacks();
    initCopyEmail();
  });
})();
