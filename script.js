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
   ========================================================================== */

(() => {
  'use strict';

  const LIKES_STORAGE_KEY = 'wcl_likes_state_v1';
  const COMMENTS_STORAGE_KEY = 'wcl_comments_state_v1';

  /* 預設的溫馨初始留言，讓親友與訪客初次打開就有互動感 */
  const DEFAULT_COMMENTS = {
    'gallery-1': [
      { author: '雲養貓路人', text: '小麥坐得超端莊，圓滾滾的玳瑁姊姊太有氣勢了！', time: '2026/12/12' }
    ],
    'gallery-2': [
      { author: '大學室友阿琳', text: '玉米塞在藍色袋子裡也太小一隻了吧，根本娃娃！', time: '2026/12/11' }
    ],
    'gallery-11': [
      { author: '媽媽', text: '只要摸到飼料桶兩隻馬上集合報到哈哈哈。', time: '2026/12/13' }
    ],
    'gallery-12': [
      { author: '姐姐', text: '臉貼臉靠在一起的姊妹同框太療癒了～', time: '2026/12/14' }
    ],
    'gallery-17': [
      { author: '朋友小安', text: '這個打哈欠露虎牙的瞬間抓拍得太神啦！', time: '2026/12/10' }
    ],
    'gallery-28': [
      { author: '姨丈', text: '小麥在紗門外站起來看裡面太可愛了吧！快幫大姊開門！', time: '2026/12/14' }
    ],
    'gallery-29': [
      { author: 'Tsen', text: '這張翻肚小玉米是私心最愛的高清萌照之一 🐾', time: '2026/12/15' }
    ],
    'daily-video-1': [
      { author: '雲養貓路人', text: '小麥舔手手的模樣也太專心了吧，好溫柔～', time: '2026/12/12' }
    ],
    'daily-video-2': [
      { author: '大學室友阿琳', text: '跟後背包打架打一打突然裝沒事舔手手笑死我哈哈！', time: '2026/12/13' }
    ],
    'daily-video-3': [
      { author: '朋友小安', text: '在那麼剛好的層架縫裡洗臉，玉米真的超會找秘密基地！', time: '2026/12/13' }
    ],
    'daily-video-4': [
      { author: '姐姐', text: '那隻單獨穿橘色襪子的後腳太可愛了啦！', time: '2026/12/14' }
    ],
    'daily-video-5': [
      { author: '橘貓控', text: '從小圓洞探頭出來再直接走上大腿坐好，這誰受得了！', time: '2026/12/15' }
    ],
    'daily-video-6': [
      { author: 'Tsen', text: '姊妹搶行李箱打完一回合就各忙各的，超真實的雙貓日常哈哈！', time: '2026/12/15' }
    ],
    'daily-video-7': [
      { author: '動漫同好', text: '玉米看進擊的巨人看得比人還認真哈哈哈，眼神完全沒移開！', time: '2026/12/16' }
    ],
    'daily-video-8': [
      { author: '隔壁鄰居', text: '小麥塞在別人家機車籃子裡完全不覺得哪裡怪哈哈哈，超淡定！', time: '2026/12/16' }
    ],
    'daily-video-9': [
      { author: '橘貓控', text: '一早醒來旁邊有玉米在超近距離洗臉理毛，也太幸福了吧～', time: '2026/12/16' }
    ],
    'daily-video-10': [
      { author: '朋友小安', text: '吃飯吃到一半還要先狂蹭鏡頭討摸，玉米真的超黏人！', time: '2026/12/16' }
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

  document.addEventListener('DOMContentLoaded', () => {
    initMobileNav();
    initGalleryFilters();
    initLightbox();
    initMediaInteractions();
    initVideoFallbacks();
  });
})();
