document.addEventListener('DOMContentLoaded', () => {
    const cleanUrlCheckbox = document.getElementById('cleanUrlMode');
    const settingShortcut = document.getElementById('settingShortcut');

    chrome.storage.local.get(['cleanUrlMode'], (res) => {
        cleanUrlCheckbox.checked = res.cleanUrlMode ?? true;
    });

    async function sendMessageToActiveTab(payload) {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true, url: ['http://*/*', 'https://*/*'] });
        if (tabs.length === 0) return;
        try {
            await chrome.tabs.sendMessage(tabs[0].id, payload);
        } catch (e) {
            console.warn('Message send failed', e);
        }
    }

    // Clean URL 토글 이벤트 (triggeredBy 추가)
    cleanUrlCheckbox.addEventListener('change', () => {
        const enabled = cleanUrlCheckbox.checked;
        chrome.storage.local.set({ cleanUrlMode: enabled });
        sendMessageToActiveTab({
            action: 'toggleCleanUrl',  // action 통일 (대소문자 주의)
            enabled: enabled,
            triggeredBy: 'popup'  // 필수: 툴팁 표시 트리거
        });
    });

    settingShortcut.addEventListener('click', () => {
        chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    });

    // aboutinfo 클릭 이벤트 (기존 로직 + 완전한 오버레이 애니메이션)
const aboutInfo = document.getElementById('aboutinfo');
if (aboutInfo) {
    aboutInfo.addEventListener('click', () => {
        const targetId = aboutInfo.getAttribute('data-target');
        if (targetId) {
            const mainContent = document.getElementById('main-content');
            const aboutDetail = document.getElementById(targetId);
            
            // about-detail을 먼저 표시하고 초기 위치 설정
            aboutDetail.style.display = 'block';
            aboutDetail.classList.add('detail-hidden'); // 초기 위치 보장
            
            // 다음 프레임에서 애니메이션 시작
            requestAnimationFrame(() => {
                // 메인 콘텐츠 뒤로 밀기
                mainContent.classList.add('behind');
                
                // about-detail 슬라이드 인
                aboutDetail.classList.remove('detail-hidden');
                aboutDetail.classList.add('detail-active');
            });
            
            // 뒤로가기 버튼 이벤트
            const backToMain = document.getElementById('back-to-main');
            if (backToMain) {
                backToMain.addEventListener('click', () => {
                    // 역방향 애니메이션
                    aboutDetail.classList.remove('detail-active');
                    aboutDetail.classList.add('detail-hidden');
                    mainContent.classList.remove('behind');
                    
                    // 애니메이션 완료 후 숨기기
                    setTimeout(() => {
                        aboutDetail.style.display = 'none';
                        aboutDetail.classList.remove('detail-hidden'); // 클래스 정리
                    }, 300);
                }, { once: true });
            }
            
            // 마우스 백 버튼 지원
            const handleMouseBack = (event) => {
                if (event.button === 3) {
                    event.preventDefault();
                    
                    aboutDetail.classList.remove('detail-active');
                    aboutDetail.classList.add('detail-hidden');
                    mainContent.classList.remove('behind');
                    
                    setTimeout(() => {
                        aboutDetail.style.display = 'none';
                        aboutDetail.classList.remove('detail-hidden'); // 클래스 정리
                    }, 300);
                    
                    document.removeEventListener('mousedown', handleMouseBack);
                }
            };
            document.addEventListener('mousedown', handleMouseBack);
        }
    });
}





});

function updatePopupTheme() {
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const root = document.body;
    root.classList.toggle('dark', isDark);
    root.classList.toggle('light', !isDark);
    // setting-arrow icon color mode switch
    document.querySelectorAll('img.setting-arrow').forEach(img => {
        img.src = isDark ? 'icons/arrow-right(dark).svg' : 'icons/arrow-right(light).svg';
    });
    // external-link icon color mode switch
    document.querySelectorAll('img.external-link-icon').forEach(img => {
        img.src = isDark ? 'icons/external-link(dark).svg' : 'icons/external-link(light).svg';
    });
    // 추가: arrow 아이콘 src 동적 업데이트 (about-detail에서도 적용)
    const arrowImg = document.querySelector('.headerArrow');
    if (arrowImg) {
        arrowImg.src = isDark ? 'icons/headerarrow-left(dark).svg' : 'icons/headerarrow-left(light).svg';
    }
}

window.matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', updatePopupTheme);
document.addEventListener('DOMContentLoaded', updatePopupTheme);


document.getElementById('contactsupport')
    .addEventListener('click', () => {
        chrome.tabs.create({ url: 'mailto:rassvetscript@gmail.com' });
    });

document.getElementById('donatepage')
    .addEventListener('click', () => {
        chrome.tabs.create({ url: 'https://www.patreon.com/c/RassvetScript/membership' });
    });

document.getElementById('officialWebsite')
    .addEventListener('click', () => {
        chrome.tabs.create({ url: 'https://github.com/rassvetscript/Rassvet-Hover-Clipper' });
    });

function localizePopup() {
    const elements = document.querySelectorAll('[data-i18n]');

    elements.forEach(element => {
        const messageKey = element.getAttribute('data-i18n');
        const localizedText = chrome.i18n.getMessage(messageKey);

        if (localizedText) {
            element.textContent = localizedText;
        }
    });

}

document.addEventListener('DOMContentLoaded', localizePopup);

// Version 숫자열 출력
document.addEventListener('DOMContentLoaded', function () {
    var version = chrome.runtime.getManifest().version;  // 버전 번호 추출
    document.getElementById('version-display').textContent = chrome.runtime.getManifest().version; // HTML 요소에 표시
});

// 우클릭(컨텍스트 메뉴) 차단
document.addEventListener('contextmenu', function(e) {
  e.preventDefault();
}, true);
