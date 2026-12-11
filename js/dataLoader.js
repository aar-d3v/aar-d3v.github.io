// js/dataLoader.js
// Asynchronous JSON Hydration, Division Filtering, & Pro Display Monitor Launcher

let projectDatabase = null;

async function fetchProjectData() {
    if (projectDatabase) return projectDatabase;
    try {
        const response = await fetch('data/database.json');
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        projectDatabase = await response.json();
        return projectDatabase;
    } catch (err) {
        console.error("SYS.ERR // FAILED TO FETCH DATABANK:", err);
        const statusEl = document.querySelector('[data-project-status]');
        if (statusEl) statusEl.textContent = 'SYS.ERR // DATABANK OFFLINE';
        return null;
    }
}

function createProjectNode(project) {
    const article = document.createElement('article');
    article.className = 'project-node';
    article.setAttribute('data-id', project.id);
    article.setAttribute('data-category', project.category_filter);

    const tagsHtml = project.tags
        .map(tag => `<span class="skill-tag">${tag}</span>`)
        .join('');

    const isGameDev = project.category_filter === 'gamedev' || project.category_filter === 'ue5';

    let highlightsHtml = '';
    if (project.technical_breakdown) {
        const entries = Object.entries(project.technical_breakdown).slice(0, 3);
        highlightsHtml = `
            <div class="node-highlights">
                ${entries.map(([key, val]) => `
                    <div class="node-highlight-row">
                        <span class="node-highlight-key">// ${key.replace(/_/g, ' ')}</span>
                        <span>${val}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    article.innerHTML = `
        <div class="node-header">
            <span class="node-databank-id">${project.databank_id}</span>
            <span class="node-category" style="color: ${isGameDev ? 'var(--accent)' : 'var(--accent-secondary)'}; font-weight: 700;">
                ${isGameDev ? 'GAME DEV' : 'WEB DEV'}
            </span>
        </div>

        <div class="node-media-container">
            ${project.live_url && project.id !== 'sinhra' ? `<iframe class="live-thumb-iframe" data-src="${project.live_url}" title="${project.title} Live Preview" loading="lazy" tabindex="-1"></iframe>` : ''}
            <img 
                src="${project.media}" 
                alt="${project.media_alt}" 
                class="node-media-img"
                loading="lazy"
                onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
            >
            <div class="node-media-fallback" style="display: none;">
                <div class="reticle">⌖</div>
                <div>[ REAL-TIME VIEWPORT // ${project.engine} ]</div>
                <div style="font-size: 0.65rem; color: var(--accent); margin-top: 0.35rem;">
                    READY FOR RENDER INJECTION
                </div>
            </div>
        </div>

        <div class="node-specs">
            <span>ROLE: <span class="val">${project.role}</span></span>
            <span>SCOPE: <span class="val">${project.team_size || project.engine}</span></span>
        </div>

        <h3 class="project-title">${project.title}</h3>
        <p class="project-summary">${project.summary}</p>

        ${highlightsHtml}

        <div class="skill-matrix" style="margin-bottom: 1rem;">
            ${tagsHtml}
        </div>

        <button class="btn-brutalist preview-in-monitor-btn" style="font-size: 0.68rem; padding: 0.55rem 0.9rem; width: 100%; justify-content: center;">
            [ 🖥️ PREVIEW IN WORKSTATION MONITOR ]
        </button>
    `;

    const launchMonitor = (e) => {
        e.stopPropagation();
        if (typeof window.openProjectMonitor === 'function') {
            window.openProjectMonitor(project.id);
        }
    };

    const monitorBtn = article.querySelector('.preview-in-monitor-btn');
    if (monitorBtn) monitorBtn.addEventListener('click', launchMonitor);
    article.addEventListener('click', launchMonitor);

    if (project.live_url) {
        const mediaBox = article.querySelector('.node-media-container');
        if (mediaBox) {
            const updateScale = () => {
                if (mediaBox.clientWidth > 0) {
                    mediaBox.style.setProperty('--thumb-scale', (mediaBox.clientWidth / 1440).toFixed(4));
                }
            };
            if (typeof ResizeObserver !== 'undefined') {
                new ResizeObserver(updateScale).observe(mediaBox);
            }
            requestAnimationFrame(updateScale);
        }
    }

    return article;
}

function renderProjects(projects, filter = 'all') {
    const gridGameDev = document.getElementById('grid-gamedev');
    const gridWebDev = document.getElementById('grid-webdev');
    const divisionGameDev = document.getElementById('division-gamedev');
    const divisionWebDev = document.getElementById('division-webdev');
    const status = document.querySelector('[data-project-status]');

    if (!gridGameDev || !gridWebDev) return;

    gridGameDev.innerHTML = '';
    gridWebDev.innerHTML = '';

    const gameDevProjects = projects.filter(p => p.category_filter === 'gamedev' || p.category_filter === 'ue5');
    const webDevProjects = projects.filter(p => p.category_filter === 'web');

    gameDevProjects.forEach(p => gridGameDev.appendChild(createProjectNode(p)));
    webDevProjects.forEach(p => gridWebDev.appendChild(createProjectNode(p)));

    if (filter === 'all') {
        if (divisionGameDev) divisionGameDev.style.display = 'block';
        if (divisionWebDev) divisionWebDev.style.display = 'block';
        if (status) status.textContent = `${projects.length} SYSTEMS ONLINE // 2 DIVISIONS ACTIVE`;
    } else if (filter === 'gamedev' || filter === 'ue5') {
        if (divisionGameDev) divisionGameDev.style.display = 'block';
        if (divisionWebDev) divisionWebDev.style.display = 'none';
        if (status) status.textContent = `${gameDevProjects.length} GAME DEV SYSTEMS ONLINE`;
    } else if (filter === 'web') {
        if (divisionGameDev) divisionGameDev.style.display = 'none';
        if (divisionWebDev) divisionWebDev.style.display = 'block';
        if (status) status.textContent = `${webDevProjects.length} WEB ARCHITECTURES ONLINE`;
    }

    if (typeof gsap !== 'undefined') {
        gsap.from(".project-node", {
            y: 25,
            opacity: 0,
            duration: 0.45,
            stagger: 0.08,
            ease: "power2.out"
        });
    }

    const gridSection = document.getElementById('grid-view-section');
    const isGridVisible = !gridSection || gridSection.style.display !== 'none';
    syncGridIframes(isGridVisible);
}

function syncGridIframes(shouldLoad) {
    const gridSection = document.getElementById('grid-view-section');
    const visible = shouldLoad && (!gridSection || gridSection.style.display !== 'none');
    document.querySelectorAll('.project-grid iframe.live-thumb-iframe[data-src]').forEach(iframe => {
        if (visible) {
            if (!iframe.getAttribute('src')) {
                iframe.setAttribute('src', iframe.getAttribute('data-src'));
            }
        } else {
            iframe.removeAttribute('src');
        }
    });
}
window.syncGridIframes = syncGridIframes;

async function initProjectDataLoader() {
    const grid = document.querySelector('.project-grid');
    if (!grid) return;

    const data = await fetchProjectData();
    if (!data || !data.projects) return;

    renderProjects(data.projects, 'all');

    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const targetFilter = btn.getAttribute('data-filter') || 'all';
            renderProjects(data.projects, targetFilter);
        });
    });
}

document.addEventListener("DOMContentLoaded", initProjectDataLoader);
